import type {
  VersionSnapshot,
  SceneNode,
  ValidationResult,
  ConflictInfo,
  PlatformData,
  Annotation3D,
} from '../types';
import { getSeedData, saveSeedData } from '../mock/seed';
import { generateId } from '../mock/generators';
import { deepDiff, type DiffItem } from '../utils/diff';

function delay<T>(data: T, ms: number = 250): Promise<T> {
  return new Promise(resolve => setTimeout(() => resolve(data), ms));
}

function bumpVersion(version: string, level: 'major' | 'minor' | 'patch'): string {
  const match = version.match(/v(\d+)\.(\d+)\.(\d+)/);
  if (!match) return 'v0.1.0';
  let [, major, minor, patch] = match.map(Number);
  if (level === 'major') { major++; minor = 0; patch = 0; }
  else if (level === 'minor') { minor++; patch = 0; }
  else { patch++; }
  return `v${major}.${minor}.${patch}`;
}

function getNextVersion(snapshots: VersionSnapshot[], isManual: boolean): string {
  if (snapshots.length === 0) return 'v0.1.0';
  const sorted = [...snapshots].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  const latest = sorted[0].version;
  return bumpVersion(latest, isManual ? 'minor' : 'patch');
}

function buildSceneSnapshots(projectId: string, seed: PlatformData): Record<string, SceneNode> {
  const scenes = seed.scenes.filter(s => s.projectId === projectId);
  const result: Record<string, SceneNode> = {};
  scenes.forEach(s => { result[s.id] = { ...s }; });
  return result;
}

function buildAnnotationSnapshot(projectId: string, seed: PlatformData): Record<string, Annotation3D[]> {
  const scenes = seed.scenes.filter(s => s.projectId === projectId);
  const result: Record<string, Annotation3D[]> = {};
  scenes.forEach(s => {
    result[s.id] = seed.annotations
      .filter(a => a.sceneId === s.id)
      .map(a => ({ ...a, replies: [...a.replies] }));
  });
  return result;
}

function calculateStats(
  projectId: string,
  prevSnapshot: VersionSnapshot | undefined,
  seed: PlatformData
): VersionSnapshot['stats'] {
  const currentSceneMap = buildSceneSnapshots(projectId, seed);
  const currentAnnoMap = buildAnnotationSnapshot(projectId, seed);

  let changes = 0;
  Object.keys(currentSceneMap).forEach(sceneId => {
    const current = currentSceneMap[sceneId];
    const prev = prevSnapshot?.sceneSnapshots?.[sceneId];
    if (!prev) { changes++; return; }
    const diff = deepDiff(prev, current);
    if (diff.length > 0) changes++;
  });

  let annotationsAdded = 0;
  let annotationsResolved = 0;
  Object.keys(currentAnnoMap).forEach(sceneId => {
    const current = currentAnnoMap[sceneId] || [];
    const prev = prevSnapshot?.annotationSnapshot?.[sceneId] || [];
    const prevIds = new Set(prev.map(a => a.id));
    current.forEach(a => {
      if (!prevIds.has(a.id)) annotationsAdded++;
      const prevAnno = prev.find(p => p.id === a.id);
      if (a.resolved && prevAnno && !prevAnno.resolved) annotationsResolved++;
    });
  });

  return { changes, annotationsAdded, annotationsResolved };
}

function validateNodeFields(node: Partial<SceneNode>): string[] {
  const missing: string[] = [];
  if (!node.name?.trim()) missing.push('name');
  if (!node.type) missing.push('type');
  if (node.position === undefined) missing.push('position');
  if (node.position && (node.position.x === undefined || node.position.y === undefined)) {
    missing.push('position.x/position.y');
  }
  if (!node.properties) missing.push('properties');
  return missing;
}

function detectConflict(
  nodeId: string,
  incomingChange: Partial<SceneNode>,
  currentUserId: string,
  seed: PlatformData
): ConflictInfo | null {
  const currentNode = seed.scenes.find(s => s.id === nodeId);
  if (!currentNode) return null;

  if (!currentNode.lastEditTime || !currentNode.lastEditorId) return null;
  if (currentNode.lastEditorId === currentUserId) return null;

  const timeWindowMs = 10 * 60 * 1000;
  const editAge = Date.now() - currentNode.lastEditTime.getTime();
  if (editAge > timeWindowMs) return null;

  const conflictFields: string[] = [];
  const changeKeys = Object.keys(incomingChange);

  changeKeys.forEach(key => {
    const curVal = (currentNode as any)[key];
    const newVal = (incomingChange as any)[key];
    if (JSON.stringify(curVal) !== JSON.stringify(newVal)) {
      conflictFields.push(key);
    }
  });

  if (conflictFields.length === 0) return null;

  const editor = seed.users.find(u => u.id === currentNode.lastEditorId);

  const theirData: Partial<SceneNode> = {};
  conflictFields.forEach(f => {
    (theirData as any)[f] = (currentNode as any)[f];
  });

  return {
    sceneId: nodeId,
    yourChange: incomingChange,
    theirChange: {
      editorId: currentNode.lastEditorId,
      editorName: editor?.name || '未知用户',
      editTime: currentNode.lastEditTime,
      fields: conflictFields,
      data: theirData,
    },
    fieldsInConflict: conflictFields,
  };
}

export const versionService = {
  async listSnapshots(projectId: string): Promise<VersionSnapshot[]> {
    const data = getSeedData();
    const snapshots = data.snapshots
      .filter(s => s.projectId === projectId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return delay(snapshots);
  },

  async getSnapshot(id: string): Promise<VersionSnapshot> {
    const data = getSeedData();
    const snapshot = data.snapshots.find(s => s.id === id);
    if (!snapshot) {
      throw new Error(`Snapshot not found: ${id}`);
    }
    return delay(snapshot);
  },

  async createManualSnapshot(
    projectId: string,
    name: string,
    description: string,
    createdBy?: string
  ): Promise<VersionSnapshot> {
    const seed = getSeedData();
    const project = seed.projects.find(p => p.id === projectId);
    if (!project) {
      throw new Error(`Project not found: ${projectId}`);
    }

    const projectSnapshots = seed.snapshots.filter(s => s.projectId === projectId);
    const prevSnapshot = projectSnapshots.length > 0
      ? [...projectSnapshots].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]
      : undefined;

    const now = new Date();
    const newSnapshot: VersionSnapshot = {
      id: generateId(),
      projectId,
      version: getNextVersion(projectSnapshots, true),
      name: name || `手动快照 - ${now.toLocaleString()}`,
      description: description || '用户手动创建的版本快照',
      isAuto: false,
      createdBy: createdBy || project.ownerId,
      createdAt: now,
      sceneSnapshots: buildSceneSnapshots(projectId, seed),
      annotationSnapshot: buildAnnotationSnapshot(projectId, seed),
      stats: calculateStats(projectId, prevSnapshot, seed),
      thumbnail: project.thumbnail,
    };

    seed.snapshots.push(newSnapshot);
    project.stats.versionCount = seed.snapshots.filter(s => s.projectId === projectId).length;
    project.updatedAt = now;
    saveSeedData(seed);

    return delay(newSnapshot);
  },

  async createAutoSnapshot(projectId: string): Promise<VersionSnapshot> {
    const seed = getSeedData();
    const project = seed.projects.find(p => p.id === projectId);
    if (!project) {
      throw new Error(`Project not found: ${projectId}`);
    }

    const projectSnapshots = seed.snapshots.filter(s => s.projectId === projectId);
    const prevSnapshot = projectSnapshots.length > 0
      ? [...projectSnapshots].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]
      : undefined;

    const now = new Date();
    const adminsAndDesigners = seed.users.filter(
      u => u.role === 'admin' || u.role === 'designer'
    );
    const creator = adminsAndDesigners[0] || seed.users[0];

    const newSnapshot: VersionSnapshot = {
      id: generateId(),
      projectId,
      version: getNextVersion(projectSnapshots, false),
      name: `系统自动快照 - ${now.toLocaleDateString()} ${now.toLocaleTimeString().slice(0, 5)}`,
      description: '系统每30分钟自动创建的版本快照',
      isAuto: true,
      createdBy: creator?.id || project.ownerId,
      createdAt: now,
      sceneSnapshots: buildSceneSnapshots(projectId, seed),
      annotationSnapshot: buildAnnotationSnapshot(projectId, seed),
      stats: calculateStats(projectId, prevSnapshot, seed),
      thumbnail: project.thumbnail,
    };

    seed.snapshots.push(newSnapshot);
    project.stats.versionCount = seed.snapshots.filter(s => s.projectId === projectId).length;
    project.updatedAt = now;
    saveSeedData(seed);

    return delay(newSnapshot);
  },

  async compareVersions(fromId: string, toId: string): Promise<{ diffs: DiffItem[] }> {
    const data = getSeedData();
    const fromSnapshot = data.snapshots.find(s => s.id === fromId);
    const toSnapshot = data.snapshots.find(s => s.id === toId);

    if (!fromSnapshot || !toSnapshot) {
      throw new Error('Snapshot not found');
    }

    const fromData = {
      scenes: fromSnapshot.sceneSnapshots,
      annotations: fromSnapshot.annotationSnapshot,
    };
    const toData = {
      scenes: toSnapshot.sceneSnapshots,
      annotations: toSnapshot.annotationSnapshot,
    };

    const diffs = deepDiff(fromData, toData);

    return delay({ diffs });
  },

  async rollbackTo(snapshotId: string): Promise<void> {
    const seed = getSeedData();
    const snapshot = seed.snapshots.find(s => s.id === snapshotId);
    if (!snapshot) {
      throw new Error(`Snapshot not found: ${snapshotId}`);
    }

    const projectId = snapshot.projectId;

    const currentSceneIds = new Set(
      seed.scenes.filter(s => s.projectId === projectId).map(s => s.id)
    );
    const snapshotSceneIds = new Set(Object.keys(snapshot.sceneSnapshots) as string[]);

    snapshotSceneIds.forEach(sceneId => {
      const idx = seed.scenes.findIndex(s => s.id === sceneId);
      if (idx >= 0) {
        seed.scenes[idx] = { ...snapshot.sceneSnapshots[sceneId] };
      } else {
        seed.scenes.push({ ...snapshot.sceneSnapshots[sceneId] });
      }
    });

    currentSceneIds.forEach(sceneId => {
      if (!snapshotSceneIds.has(sceneId)) {
        seed.scenes = seed.scenes.filter(s => s.id !== sceneId);
      }
    });

    const snapshotSceneArr = Object.values(snapshot.sceneSnapshots) as SceneNode[];
    snapshotSceneArr.forEach((node: SceneNode) => {
      if (node.parentId && !snapshotSceneIds.has(node.parentId)) {
        const n = seed.scenes.find(s => s.id === node.id);
        if (n) { n.parentId = null; }
      }
      const n = seed.scenes.find(s => s.id === node.id);
      if (n) {
        n.childIds = node.childIds.filter((cid: string) => snapshotSceneIds.has(cid));
      }
    });

    const allSceneIds = seed.scenes.filter(s => s.projectId === projectId).map(s => s.id);
    seed.annotations = seed.annotations.filter(a => !allSceneIds.includes(a.sceneId));
    Object.entries(snapshot.annotationSnapshot).forEach(([sceneId, annos]) => {
      (annos as Annotation3D[]).forEach((a: Annotation3D) => {
        seed.annotations.push({ ...a, replies: [...a.replies] });
      });
    });

    const project = seed.projects.find(p => p.id === projectId);
    if (project) {
      project.updatedAt = new Date();
    }

    saveSeedData(seed);
    return delay(undefined);
  },

  async validateAndSubmit(node: SceneNode, currentUserId: string): Promise<ValidationResult> {
    const seed = getSeedData();

    const missingFields = validateNodeFields(node);
    if (missingFields.length > 0) {
      return delay({
        valid: false,
        missingFields,
        conflict: null,
      });
    }

    const conflict = detectConflict(node.id, node, currentUserId, seed);
    if (conflict) {
      return delay({
        valid: false,
        missingFields: [],
        conflict,
      });
    }

    const idx = seed.scenes.findIndex(s => s.id === node.id);
    if (idx >= 0) {
      seed.scenes[idx] = {
        ...node,
        lastEditorId: currentUserId,
        lastEditTime: new Date(),
      };
    } else {
      seed.scenes.push({
        ...node,
        lastEditorId: currentUserId,
        lastEditTime: new Date(),
      });
    }

    const projectId = node.projectId;
    const project = seed.projects.find(p => p.id === projectId);
    if (project) {
      project.updatedAt = new Date();
    }
    saveSeedData(seed);

    return delay({
      valid: true,
      missingFields: [],
      conflict: null,
    });
  },
};
