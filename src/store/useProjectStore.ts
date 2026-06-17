import { create } from 'zustand';
import type { Project, SceneNode, TopologyRelation, ProjectStatus } from '../types';
import { getSeedData, saveSeedData } from '../mock/seed';
import { generateId } from '../mock/generators';

interface ProjectFilter {
  status?: ProjectStatus;
  keyword?: string;
}

interface ProjectState {
  projects: Project[];
  currentProject: Project | null;
  scenes: SceneNode[];
  relations: TopologyRelation[];
  loading: boolean;
  fetchProjects: (filter?: ProjectFilter) => Promise<void>;
  getProject: (id: string) => Project | undefined;
  selectProject: (id: string) => void;
  fetchScenes: (projectId: string) => Promise<void>;
  fetchRelations: (projectId: string) => Promise<void>;
  createProject: (data: Partial<Project> & { name: string; ownerId: string }) => Promise<Project>;
  updateProject: (id: string, data: Partial<Project>) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;
  saveScene: (node: SceneNode) => Promise<SceneNode>;
  deleteScene: (id: string) => Promise<void>;
  saveRelation: (relation: TopologyRelation) => Promise<TopologyRelation>;
  updateNodePosition: (id: string, x: number, y: number) => void;
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const useProjectStore = create<ProjectState>()((set, get) => ({
  projects: [],
  currentProject: null,
  scenes: [],
  relations: [],
  loading: false,

  fetchProjects: async (filter) => {
    set({ loading: true });
    await delay(300);
    const seed = getSeedData();
    let result = [...seed.projects];
    if (filter) {
      if (filter.status) {
        result = result.filter(p => p.status === filter.status);
      }
      if (filter.keyword) {
        const keyword = filter.keyword.toLowerCase();
        result = result.filter(p =>
          p.name.toLowerCase().includes(keyword) ||
          p.description.toLowerCase().includes(keyword)
        );
      }
    }
    set({ projects: result, loading: false });
  },

  getProject: (id) => {
    return get().projects.find(p => p.id === id);
  },

  selectProject: (id) => {
    const project = get().projects.find(p => p.id === id) || null;
    set({ currentProject: project });
  },

  fetchScenes: async (projectId) => {
    set({ loading: true });
    await delay(300);
    const seed = getSeedData();
    const projectScenes = seed.scenes.filter(s => s.projectId === projectId);
    set({ scenes: [...projectScenes], loading: false });
  },

  fetchRelations: async (projectId) => {
    set({ loading: true });
    await delay(300);
    const seed = getSeedData();
    const sceneIds = new Set(
      seed.scenes.filter(s => s.projectId === projectId).map(s => s.id)
    );
    const projectRelations = seed.relations.filter(
      r => sceneIds.has(r.sourceId) && sceneIds.has(r.targetId)
    );
    set({ relations: [...projectRelations], loading: false });
  },

  createProject: async (data) => {
    set({ loading: true });
    await delay(300);
    const seed = getSeedData();
    const now = new Date();
    const newProject: Project = {
      id: generateId(),
      name: data.name,
      description: data.description || '',
      thumbnail: data.thumbnail || '',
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
    seed.projects.push(newProject);
    saveSeedData(seed);
    set(state => ({ projects: [...state.projects, newProject], loading: false }));
    return newProject;
  },

  updateProject: async (id, data) => {
    set({ loading: true });
    await delay(300);
    const seed = getSeedData();
    const idx = seed.projects.findIndex(p => p.id === id);
    if (idx < 0) {
      const err = new Error(`Project not found: ${id}`);
      set({ loading: false });
      throw err;
    }
    const updatedProject: Project = {
      ...seed.projects[idx],
      ...data,
      updatedAt: new Date(),
    };
    seed.projects[idx] = updatedProject;
    saveSeedData(seed);
    set(state => ({
      projects: state.projects.map(p => p.id === id ? updatedProject : p),
      currentProject: state.currentProject?.id === id ? updatedProject : state.currentProject,
      loading: false,
    }));
    return updatedProject;
  },

  deleteProject: async (id) => {
    set({ loading: true });
    await delay(300);
    const seed = getSeedData();
    seed.projects = seed.projects.filter(p => p.id !== id);
    seed.scenes = seed.scenes.filter(s => s.projectId !== id);
    const sceneIds = new Set(seed.scenes.map(s => s.id));
    seed.relations = seed.relations.filter(
      r => sceneIds.has(r.sourceId) && sceneIds.has(r.targetId)
    );
    seed.annotations = seed.annotations.filter(a => sceneIds.has(a.sceneId));
    seed.snapshots = seed.snapshots.filter(s => s.projectId !== id);
    seed.tasks = seed.tasks.filter(t => t.projectId !== id);
    saveSeedData(seed);
    set(state => ({
      projects: state.projects.filter(p => p.id !== id),
      currentProject: state.currentProject?.id === id ? null : state.currentProject,
      scenes: state.scenes.filter(s => s.projectId !== id),
      relations: state.relations.filter(r => {
        const sceneIdsInState = new Set(state.scenes.filter(s => s.projectId !== id).map(s => s.id));
        return sceneIdsInState.has(r.sourceId) && sceneIdsInState.has(r.targetId);
      }),
      loading: false,
    }));
  },

  saveScene: async (node) => {
    set({ loading: true });
    await delay(300);
    const seed = getSeedData();
    const existingIdx = seed.scenes.findIndex(s => s.id === node.id);
    let savedNode: SceneNode;
    if (existingIdx >= 0) {
      savedNode = { ...node, lastEditTime: new Date() };
      seed.scenes[existingIdx] = savedNode;
    } else {
      savedNode = {
        ...node,
        id: node.id || generateId(),
        lastEditTime: new Date(),
      };
      seed.scenes.push(savedNode);
      const project = seed.projects.find(p => p.id === node.projectId);
      if (project) {
        project.stats.sceneCount++;
        project.updatedAt = new Date();
      }
    }
    saveSeedData(seed);
    set(state => {
      const idx = state.scenes.findIndex(s => s.id === savedNode.id);
      if (idx >= 0) {
        return {
          scenes: state.scenes.map(s => s.id === savedNode.id ? savedNode : s),
          loading: false,
        };
      }
      return {
        scenes: [...state.scenes, savedNode],
        loading: false,
      };
    });
    return savedNode;
  },

  deleteScene: async (id) => {
    set({ loading: true });
    await delay(300);
    const seed = getSeedData();
    const scene = seed.scenes.find(s => s.id === id);
    const projectId = scene?.projectId;
    seed.scenes = seed.scenes.filter(s => s.id !== id);
    seed.relations = seed.relations.filter(r => r.sourceId !== id && r.targetId !== id);
    seed.annotations = seed.annotations.filter(a => a.sceneId !== id);
    if (projectId) {
      const project = seed.projects.find(p => p.id === projectId);
      if (project) {
        project.stats.sceneCount = Math.max(0, project.stats.sceneCount - 1);
        project.updatedAt = new Date();
      }
    }
    saveSeedData(seed);
    set(state => ({
      scenes: state.scenes.filter(s => s.id !== id),
      relations: state.relations.filter(r => r.sourceId !== id && r.targetId !== id),
      loading: false,
    }));
  },

  saveRelation: async (relation) => {
    set({ loading: true });
    await delay(300);
    const seed = getSeedData();
    const existingIdx = seed.relations.findIndex(r => r.id === relation.id);
    let savedRelation: TopologyRelation;
    if (existingIdx >= 0) {
      savedRelation = { ...relation };
      seed.relations[existingIdx] = savedRelation;
    } else {
      savedRelation = {
        ...relation,
        id: relation.id || generateId(),
      };
      seed.relations.push(savedRelation);
    }
    saveSeedData(seed);
    set(state => {
      const idx = state.relations.findIndex(r => r.id === savedRelation.id);
      if (idx >= 0) {
        return {
          relations: state.relations.map(r => r.id === savedRelation.id ? savedRelation : r),
          loading: false,
        };
      }
      return {
        relations: [...state.relations, savedRelation],
        loading: false,
      };
    });
    return savedRelation;
  },

  updateNodePosition: (id, x, y) => {
    set(state => ({
      scenes: state.scenes.map(s =>
        s.id === id ? { ...s, position: { ...s.position, x, y } } : s
      ),
    }));
  },
}));
