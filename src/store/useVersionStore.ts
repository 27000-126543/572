import { create } from 'zustand';
import type { VersionSnapshot, ValidationResult, SceneNode } from '../types';
import { versionService } from '../services/versionService';

interface VersionState {
  snapshots: VersionSnapshot[];
  currentSnapshotId: string | null;
  compareResult: any;
  validationResult: ValidationResult | null;
  loading: boolean;
  fetchSnapshots: (projectId: string) => Promise<void>;
  getSnapshot: (id: string) => VersionSnapshot | undefined;
  createManual: (projectId: string, name: string, description: string) => Promise<VersionSnapshot>;
  createAuto: (projectId: string) => Promise<VersionSnapshot>;
  compareVersions: (fromId: string, toId: string) => Promise<any>;
  rollbackTo: (snapshotId: string) => Promise<void>;
  validateAndSubmit: (node: SceneNode, currentUserId: string) => Promise<ValidationResult>;
  clearValidation: () => void;
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const useVersionStore = create<VersionState>()((set, get) => ({
  snapshots: [],
  currentSnapshotId: null,
  compareResult: null,
  validationResult: null,
  loading: false,

  fetchSnapshots: async (projectId) => {
    set({ loading: true });
    await delay(300);
    const snapshots = await versionService.listSnapshots(projectId);
    set({ snapshots, loading: false });
  },

  getSnapshot: (id) => {
    return get().snapshots.find(s => s.id === id);
  },

  createManual: async (projectId, name, description) => {
    set({ loading: true });
    await delay(300);
    const snapshot = await versionService.createManualSnapshot(projectId, name, description);
    set(state => ({
      snapshots: [snapshot, ...state.snapshots],
      loading: false,
    }));
    return snapshot;
  },

  createAuto: async (projectId) => {
    set({ loading: true });
    await delay(300);
    const snapshot = await versionService.createAutoSnapshot(projectId);
    set(state => ({
      snapshots: [snapshot, ...state.snapshots],
      loading: false,
    }));
    return snapshot;
  },

  compareVersions: async (fromId, toId) => {
    set({ loading: true });
    await delay(300);
    const result = await versionService.compareVersions(fromId, toId);
    set({ compareResult: result, loading: false });
    return result;
  },

  rollbackTo: async (snapshotId) => {
    set({ loading: true });
    await delay(300);
    await versionService.rollbackTo(snapshotId);
    set({ currentSnapshotId: snapshotId, loading: false });
  },

  validateAndSubmit: async (node, currentUserId) => {
    set({ loading: true });
    await delay(300);
    const result = await versionService.validateAndSubmit(node, currentUserId);
    set({ validationResult: result, loading: false });
    return result;
  },

  clearValidation: () => {
    set({ validationResult: null });
  },
}));
