import { create } from 'zustand';
import type { AsyncTask, AsyncTaskType, ConflictInfo } from '../types';
import { taskService } from '../services/taskService';

interface TaskState {
  tasks: AsyncTask[];
  activeNotification: AsyncTask | null;
  conflictModal: { open: boolean; conflict: ConflictInfo | null };
  loading: boolean;
  fetchTasks: (projectId?: string) => Promise<void>;
  submitTask: (type: AsyncTaskType, payload: Record<string, any>, projectId?: string) => Promise<AsyncTask>;
  retryTask: (id: string) => Promise<AsyncTask>;
  cancelTask: (id: string) => Promise<void>;
  showConflict: (conflict: ConflictInfo) => void;
  closeConflict: () => void;
  setNotification: (task: AsyncTask) => void;
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const useTaskStore = create<TaskState>()((set, get) => ({
  tasks: [],
  activeNotification: null,
  conflictModal: {
    open: false,
    conflict: null,
  },
  loading: false,

  fetchTasks: async (projectId) => {
    set({ loading: true });
    await delay(300);
    const tasks = await taskService.listTasks(projectId);
    set({ tasks, loading: false });
  },

  submitTask: async (type, payload, projectId) => {
    set({ loading: true });
    await delay(300);
    const task = await taskService.submitTask(type, payload, projectId);
    set(state => ({
      tasks: [task, ...state.tasks],
      loading: false,
    }));
    return task;
  },

  retryTask: async (id) => {
    set({ loading: true });
    await delay(300);
    const task = await taskService.retryTask(id);
    set(state => ({
      tasks: state.tasks.map(t => t.id === id ? task : t),
      loading: false,
    }));
    return task;
  },

  cancelTask: async (id) => {
    set({ loading: true });
    await delay(300);
    await taskService.cancelTask(id);
    set(state => ({
      tasks: state.tasks.map(t =>
        t.id === id
          ? { ...t, status: 'failed', error: '用户取消了任务' }
          : t
      ),
      loading: false,
    }));
  },

  showConflict: (conflict) => {
    set({
      conflictModal: {
        open: true,
        conflict,
      },
    });
  },

  closeConflict: () => {
    set({
      conflictModal: {
        open: false,
        conflict: null,
      },
    });
  },

  setNotification: (task) => {
    set({ activeNotification: task });
  },
}));
