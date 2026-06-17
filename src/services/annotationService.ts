import type { Annotation3D, AnnotationPriority, AnnotationReply, AnnotationType } from '../types';
import { getSeedData, saveSeedData } from '../mock/seed';
import { generateId } from '../mock/generators';

function delay<T>(data: T, ms: number = 200): Promise<T> {
  return new Promise(resolve => setTimeout(() => resolve(data), ms));
}

function findProjectIdBySceneId(sceneId: string): string | undefined {
  const data = getSeedData();
  const scene = data.scenes.find(s => s.id === sceneId);
  return scene?.projectId;
}

function updateProjectAnnotationStats(projectId: string): void {
  const data = getSeedData();
  const project = data.projects.find(p => p.id === projectId);
  if (!project) return;

  const scenes = data.scenes.filter(s => s.projectId === projectId);
  const sceneIds = scenes.map(s => s.id);
  const annotations = data.annotations.filter(a => sceneIds.includes(a.sceneId));

  project.stats.annotationCount = annotations.length;
  saveSeedData(data);
}

export const annotationService = {
  async listByScene(
    sceneId: string,
    filter?: { resolved?: boolean; priority?: AnnotationPriority }
  ): Promise<Annotation3D[]> {
    const data = getSeedData();
    let annotations = data.annotations.filter(a => a.sceneId === sceneId);

    if (filter?.resolved !== undefined) {
      annotations = annotations.filter(a => a.resolved === filter.resolved);
    }

    if (filter?.priority) {
      annotations = annotations.filter(a => a.priority === filter.priority);
    }

    annotations.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return delay(annotations);
  },

  async listByProject(projectId: string): Promise<Annotation3D[]> {
    const data = getSeedData();
    const scenes = data.scenes.filter(s => s.projectId === projectId);
    const sceneIds = scenes.map(s => s.id);
    const annotations = data.annotations.filter(a => sceneIds.includes(a.sceneId));

    annotations.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return delay(annotations);
  },

  async getAnnotation(id: string): Promise<Annotation3D> {
    const data = getSeedData();
    const annotation = data.annotations.find(a => a.id === id);
    if (!annotation) {
      throw new Error(`Annotation not found: ${id}`);
    }
    return delay(annotation);
  },

  async create(data: Partial<Annotation3D>): Promise<Annotation3D> {
    const seedData = getSeedData();

    if (!data.sceneId) {
      throw new Error('标注必须关联场景ID');
    }
    if (!data.authorId) {
      throw new Error('必须指定标注作者');
    }
    if (!data.content?.trim()) {
      throw new Error('标注内容不能为空');
    }

    const author = seedData.users.find(u => u.id === data.authorId);

    const newAnnotation: Annotation3D = {
      id: generateId(),
      sceneId: data.sceneId,
      authorId: data.authorId,
      type: (data.type as AnnotationType) || 'comment',
      position: data.position || { x: 0, y: 0, z: 0 },
      targetPosition: data.targetPosition,
      content: data.content,
      color: data.color || author?.color || '#3b82f6',
      priority: data.priority || 'medium',
      resolved: false,
      createdAt: new Date(),
      replies: [],
    };

    seedData.annotations.push(newAnnotation);
    saveSeedData(seedData);

    const projectId = findProjectIdBySceneId(data.sceneId);
    if (projectId) {
      updateProjectAnnotationStats(projectId);
    }

    return delay(newAnnotation);
  },

  async update(id: string, patch: Partial<Annotation3D>): Promise<Annotation3D> {
    const seedData = getSeedData();
    const idx = seedData.annotations.findIndex(a => a.id === id);
    if (idx < 0) {
      throw new Error(`Annotation not found: ${id}`);
    }

    const { replies: _r, createdAt: _c, id: _id, ...safePatch } = patch;

    seedData.annotations[idx] = {
      ...seedData.annotations[idx],
      ...safePatch,
      id,
    };

    saveSeedData(seedData);
    return delay(seedData.annotations[idx]);
  },

  async resolve(id: string, userId: string): Promise<void> {
    const seedData = getSeedData();
    const annotation = seedData.annotations.find(a => a.id === id);
    if (!annotation) {
      throw new Error(`Annotation not found: ${id}`);
    }

    annotation.resolved = true;
    annotation.resolvedBy = userId;
    saveSeedData(seedData);

    const projectId = findProjectIdBySceneId(annotation.sceneId);
    if (projectId) {
      updateProjectAnnotationStats(projectId);
    }

    return delay(undefined);
  },

  async unresolve(id: string): Promise<void> {
    const seedData = getSeedData();
    const annotation = seedData.annotations.find(a => a.id === id);
    if (!annotation) {
      throw new Error(`Annotation not found: ${id}`);
    }

    annotation.resolved = false;
    annotation.resolvedBy = undefined;
    saveSeedData(seedData);

    const projectId = findProjectIdBySceneId(annotation.sceneId);
    if (projectId) {
      updateProjectAnnotationStats(projectId);
    }

    return delay(undefined);
  },

  async addReply(annotationId: string, reply: Partial<AnnotationReply>): Promise<AnnotationReply> {
    const seedData = getSeedData();
    const annotation = seedData.annotations.find(a => a.id === annotationId);
    if (!annotation) {
      throw new Error(`Annotation not found: ${annotationId}`);
    }

    if (!reply.authorId) {
      throw new Error('回复必须指定作者');
    }
    if (!reply.content?.trim()) {
      throw new Error('回复内容不能为空');
    }

    const newReply: AnnotationReply = {
      id: generateId(),
      authorId: reply.authorId,
      content: reply.content,
      mentions: reply.mentions || [],
      createdAt: new Date(),
    };

    annotation.replies.push(newReply);
    saveSeedData(seedData);

    return delay(newReply);
  },

  async deleteAnnotation(id: string): Promise<void> {
    const seedData = getSeedData();
    const annotation = seedData.annotations.find(a => a.id === id);
    if (!annotation) return delay(undefined);

    const sceneId = annotation.sceneId;
    seedData.annotations = seedData.annotations.filter(a => a.id !== id);
    saveSeedData(seedData);

    const projectId = findProjectIdBySceneId(sceneId);
    if (projectId) {
      updateProjectAnnotationStats(projectId);
    }

    return delay(undefined);
  },
};
