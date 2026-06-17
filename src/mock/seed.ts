import type { PlatformData } from '../types';
import {
  generateUsers,
  generateProjects,
  generateSceneNodes,
  generateTopologyRelations,
  generateAnnotations,
  generateSnapshots,
  generateTasks,
} from './generators';

export const STORAGE_KEY = 'platform_data_v3';

export function initMockData(): PlatformData {
  const users = generateUsers();
  const projects = generateProjects(users);

  let allScenes = [];
  let allRelations = [];
  let allAnnotations = [];
  let allSnapshots = [];
  let allTasks = [];

  projects.forEach(project => {
    const scenes = generateSceneNodes(project.id);
    allScenes.push(...scenes);

    const relations = generateTopologyRelations(scenes);
    allRelations.push(...relations);

    scenes.forEach(scene => {
      const annotations = generateAnnotations(scene.id, users);
      allAnnotations.push(...annotations);
    });

    const snapshots = generateSnapshots(project.id, scenes, users);
    allSnapshots.push(...snapshots);

    const tasks = generateTasks(project.id);
    allTasks.push(...tasks);
  });

  const data: PlatformData = {
    users,
    projects,
    scenes: allScenes,
    relations: allRelations,
    annotations: allAnnotations,
    snapshots: allSnapshots,
    tasks: allTasks,
    currentUserId: null,
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn('Failed to save mock data to localStorage:', e);
  }

  return data;
}

export function getSeedData(): PlatformData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return reviveDates(parsed);
    }
  } catch (e) {
    console.warn('Failed to load mock data from localStorage:', e);
  }

  return initMockData();
}

export function saveSeedData(data: PlatformData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn('Failed to save data to localStorage:', e);
  }
}

function reviveDates(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (obj instanceof Date) return obj;
  if (typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(reviveDates);

  const result: any = {};
  for (const key of Object.keys(obj)) {
    const value = obj[key];
    if (typeof value === 'string' && isIsoDateString(value)) {
      result[key] = new Date(value);
    } else {
      result[key] = reviveDates(value);
    }
  }
  return result;
}

function isIsoDateString(str: string): boolean {
  if (!/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z/.test(str)) return false;
  const d = new Date(str);
  return d instanceof Date && !isNaN(d.getTime());
}
