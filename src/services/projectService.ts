import type { Project, ProjectStatus, SceneNode, TopologyRelation } from '../types';
import { getSeedData, saveSeedData } from '../mock/seed';
import { generateId } from '../mock/generators';

function delay<T>(data: T, ms: number = 200): Promise<T> {
  return new Promise(resolve => setTimeout(() => resolve(data), ms));
}

function updateProjectStats(projectId: string): void {
  const data = getSeedData();
  const project = data.projects.find(p => p.id === projectId);
  if (!project) return;

  const scenes = data.scenes.filter(s => s.projectId === projectId);
  const sceneIds = scenes.map(s => s.id);
  const annotations = data.annotations.filter(a => sceneIds.includes(a.sceneId));
  const snapshots = data.snapshots.filter(s => s.projectId === projectId);

  project.stats = {
    sceneCount: scenes.length,
    annotationCount: annotations.length,
    versionCount: snapshots.length,
  };
  project.updatedAt = new Date();
  saveSeedData(data);
}

export const projectService = {
  async listProjects(filter?: { status?: ProjectStatus; keyword?: string }): Promise<Project[]> {
    const data = getSeedData();
    let projects = [...data.projects];

    if (filter?.status) {
      projects = projects.filter(p => p.status === filter.status);
    }

    if (filter?.keyword) {
      const kw = filter.keyword.toLowerCase();
      projects = projects.filter(
        p => p.name.toLowerCase().includes(kw) || p.description.toLowerCase().includes(kw)
      );
    }

    projects.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    return delay(projects);
  },

  async getProject(id: string): Promise<Project> {
    const data = getSeedData();
    const project = data.projects.find(p => p.id === id);
    if (!project) {
      throw new Error(`Project not found: ${id}`);
    }
    return delay(project);
  },

  async createProject(data: Partial<Project>): Promise<Project> {
    const seedData = getSeedData();

    if (!data.name) {
      throw new Error('项目名称不能为空');
    }
    if (!data.ownerId) {
      throw new Error('必须指定项目负责人');
    }

    const now = new Date();
    const newProject: Project = {
      id: generateId(),
      name: data.name,
      description: data.description || '',
      thumbnail: data.thumbnail || 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=400&h=300&fit=crop',
      status: data.status || 'draft',
      createdAt: now,
      updatedAt: now,
      ownerId: data.ownerId,
      memberIds: data.memberIds || [data.ownerId],
      stats: {
        sceneCount: 0,
        annotationCount: 0,
        versionCount: 0,
      },
    };

    seedData.projects.push(newProject);
    saveSeedData(seedData);

    return delay(newProject);
  },

  async updateProject(id: string, patch: Partial<Project>): Promise<Project> {
    const seedData = getSeedData();
    const idx = seedData.projects.findIndex(p => p.id === id);
    if (idx < 0) {
      throw new Error(`Project not found: ${id}`);
    }

    seedData.projects[idx] = {
      ...seedData.projects[idx],
      ...patch,
      id,
      updatedAt: new Date(),
    };

    saveSeedData(seedData);
    return delay(seedData.projects[idx]);
  },

  async deleteProject(id: string): Promise<void> {
    const seedData = getSeedData();

    seedData.projects = seedData.projects.filter(p => p.id !== id);
    seedData.scenes = seedData.scenes.filter(s => s.projectId !== id);
    seedData.relations = seedData.relations.filter(r => {
      const sceneIds = seedData.scenes.filter(s => s.projectId === id).map(s => s.id);
      return !sceneIds.includes(r.sourceId) && !sceneIds.includes(r.targetId);
    });
    const sceneIds = seedData.scenes.filter(s => s.projectId === id).map(s => s.id);
    seedData.annotations = seedData.annotations.filter(a => !sceneIds.includes(a.sceneId));
    seedData.snapshots = seedData.snapshots.filter(s => s.projectId !== id);
    seedData.tasks = seedData.tasks.filter(t => t.projectId !== id);

    saveSeedData(seedData);
    return delay(undefined);
  },

  async listScenes(projectId: string): Promise<SceneNode[]> {
    const data = getSeedData();
    const scenes = data.scenes.filter(s => s.projectId === projectId);
    return delay(scenes);
  },

  async saveScene(node: SceneNode): Promise<SceneNode> {
    const seedData = getSeedData();
    const idx = seedData.scenes.findIndex(s => s.id === node.id);

    const savedNode: SceneNode = {
      ...node,
      lastEditTime: new Date(),
    };

    if (idx >= 0) {
      seedData.scenes[idx] = savedNode;
    } else {
      seedData.scenes.push(savedNode);
    }

    if (savedNode.parentId) {
      const parent = seedData.scenes.find(s => s.id === savedNode.parentId);
      if (parent && !parent.childIds.includes(savedNode.id)) {
        parent.childIds.push(savedNode.id);
      }
    }

    saveSeedData(seedData);
    updateProjectStats(savedNode.projectId);
    return delay(savedNode);
  },

  async deleteScene(id: string): Promise<void> {
    const seedData = getSeedData();
    const node = seedData.scenes.find(s => s.id === id);
    if (!node) return delay(undefined);

    const projectId = node.projectId;

    const deleteIds: string[] = [];
    const collectChildren = (nodeId: string) => {
      deleteIds.push(nodeId);
      const children = seedData.scenes.filter(s => s.parentId === nodeId);
      children.forEach(c => collectChildren(c.id));
    };
    collectChildren(id);

    seedData.scenes = seedData.scenes.filter(s => !deleteIds.includes(s.id));
    seedData.relations = seedData.relations.filter(
      r => !deleteIds.includes(r.sourceId) && !deleteIds.includes(r.targetId)
    );
    seedData.annotations = seedData.annotations.filter(a => !deleteIds.includes(a.sceneId));

    seedData.scenes.forEach(s => {
      s.childIds = s.childIds.filter(cid => !deleteIds.includes(cid));
    });

    saveSeedData(seedData);
    updateProjectStats(projectId);
    return delay(undefined);
  },

  async listRelations(projectId: string): Promise<TopologyRelation[]> {
    const data = getSeedData();
    const sceneIds = data.scenes.filter(s => s.projectId === projectId).map(s => s.id);
    const relations = data.relations.filter(
      r => sceneIds.includes(r.sourceId) && sceneIds.includes(r.targetId)
    );
    return delay(relations);
  },

  async saveRelation(relation: TopologyRelation): Promise<TopologyRelation> {
    const seedData = getSeedData();
    const idx = seedData.relations.findIndex(r => r.id === relation.id);

    if (idx >= 0) {
      seedData.relations[idx] = relation;
    } else {
      seedData.relations.push(relation);
    }

    saveSeedData(seedData);
    return delay(relation);
  },
};
