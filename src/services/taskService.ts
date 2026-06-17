import type { AsyncTask, AsyncTaskType } from '../types';
import { getSeedData, saveSeedData } from '../mock/seed';
import { generateId } from '../mock/generators';

function delay<T>(data: T, ms: number = 200): Promise<T> {
  return new Promise(resolve => setTimeout(() => resolve(data), ms));
}

const TASK_NAMES: Record<AsyncTaskType, string[]> = {
  format_convert: ['STEP转GLB格式转换', 'IGES格式导出', 'OBJ轻量化处理', '3MF格式输出'],
  render: ['产品渲染图生成', '光照烘焙计算', '环境光遮蔽贴图', '全景图渲染'],
  snapshot: ['手动版本快照', '重大节点存档', '评审基准备份'],
  export: ['PDF工程图导出', 'BOM物料清单', '3D打印STL文件', 'WebGL资源包'],
};

const runningTimers: Map<string, ReturnType<typeof setInterval>> = new Map();
const progressCallbacks: Map<string, Set<(task: AsyncTask) => void>> = new Map();

function notifyCallbacks(task: AsyncTask) {
  const callbacks = progressCallbacks.get(task.id);
  if (callbacks) {
    callbacks.forEach(cb => {
      try { cb(task); } catch (_) {}
    });
  }
}

function updateTaskInStorage(task: AsyncTask) {
  const seed = getSeedData();
  const idx = seed.tasks.findIndex(t => t.id === task.id);
  if (idx >= 0) {
    seed.tasks[idx] = task;
  } else {
    seed.tasks.push(task);
  }
  saveSeedData(seed);
}

function simulateTaskProgress(taskId: string) {
  const seed = getSeedData();
  let task = seed.tasks.find(t => t.id === taskId);
  if (!task) return;

  if (runningTimers.has(taskId)) {
    clearInterval(runningTimers.get(taskId)!);
  }

  if (task.status !== 'running') {
    task = {
      ...task,
      status: 'running',
      startedAt: new Date(),
      progress: task.progress > 0 ? task.progress : 0,
    };
    updateTaskInStorage(task);
    notifyCallbacks(task);
  }

  const timer = setInterval(() => {
    const currentSeed = getSeedData();
    const currentTask = currentSeed.tasks.find(t => t.id === taskId);
    if (!currentTask) {
      clearInterval(timer);
      runningTimers.delete(taskId);
      return;
    }

    if (currentTask.status !== 'running') {
      clearInterval(timer);
      runningTimers.delete(taskId);
      return;
    }

    const increment = Math.random() * 12 + 3;
    let newProgress = Math.min(100, currentTask.progress + increment);

    let updatedTask: AsyncTask = {
      ...currentTask,
      progress: Math.round(newProgress * 10) / 10,
    };

    if (newProgress >= 100) {
      const failed = Math.random() < 0.08;
      if (failed) {
        updatedTask = {
          ...updatedTask,
          status: 'failed',
          progress: Math.round(newProgress * 10) / 10,
          finishedAt: new Date(),
          error: '处理过程中发生未知错误，请重试',
        };
      } else {
        updatedTask = {
          ...updatedTask,
          status: 'success',
          progress: 100,
          finishedAt: new Date(),
          resultUrl: `/results/${generateId()}.zip`,
        };
      }

      clearInterval(timer);
      runningTimers.delete(taskId);
    }

    updateTaskInStorage(updatedTask);
    notifyCallbacks(updatedTask);
  }, 400);

  runningTimers.set(taskId, timer);
}

export const taskService = {
  async listTasks(projectId?: string): Promise<AsyncTask[]> {
    const data = getSeedData();
    let tasks = [...data.tasks];

    if (projectId) {
      tasks = tasks.filter(t => t.projectId === projectId);
    }

    tasks.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return delay(tasks);
  },

  async getTask(id: string): Promise<AsyncTask> {
    const data = getSeedData();
    const task = data.tasks.find(t => t.id === id);
    if (!task) {
      throw new Error(`Task not found: ${id}`);
    }
    return delay(task);
  },

  async submitTask(
    type: AsyncTaskType,
    payload: Record<string, any>,
    projectId?: string
  ): Promise<AsyncTask> {
    const seed = getSeedData();
    const names = TASK_NAMES[type];
    const name = names[Math.floor(Math.random() * names.length)] || `${type} 任务`;

    const newTask: AsyncTask = {
      id: generateId(),
      projectId,
      type,
      name,
      status: 'pending',
      progress: 0,
      payload,
      createdAt: new Date(),
    };

    seed.tasks.push(newTask);
    saveSeedData(seed);

    setTimeout(() => simulateTaskProgress(newTask.id), 500);

    return delay({ ...newTask });
  },

  async retryTask(id: string): Promise<AsyncTask> {
    const seed = getSeedData();
    const task = seed.tasks.find(t => t.id === id);
    if (!task) {
      throw new Error(`Task not found: ${id}`);
    }

    const retriedTask: AsyncTask = {
      ...task,
      status: 'pending',
      progress: 0,
      startedAt: undefined,
      finishedAt: undefined,
      error: undefined,
      resultUrl: undefined,
      createdAt: new Date(),
    };

    const idx = seed.tasks.findIndex(t => t.id === id);
    if (idx >= 0) {
      seed.tasks[idx] = retriedTask;
    }
    saveSeedData(seed);

    setTimeout(() => simulateTaskProgress(retriedTask.id), 500);

    return delay({ ...retriedTask });
  },

  async cancelTask(id: string): Promise<void> {
    if (runningTimers.has(id)) {
      clearInterval(runningTimers.get(id)!);
      runningTimers.delete(id);
    }

    const seed = getSeedData();
    const task = seed.tasks.find(t => t.id === id);
    if (task) {
      const cancelledTask: AsyncTask = {
        ...task,
        status: 'failed',
        finishedAt: new Date(),
        error: '用户取消了任务',
      };
      const idx = seed.tasks.findIndex(t => t.id === id);
      if (idx >= 0) {
        seed.tasks[idx] = cancelledTask;
      }
      saveSeedData(seed);
      notifyCallbacks(cancelledTask);
    }

    return delay(undefined);
  },

  subscribeProgress(id: string, onProgress: (task: AsyncTask) => void): () => void {
    if (!progressCallbacks.has(id)) {
      progressCallbacks.set(id, new Set());
    }
    progressCallbacks.get(id)!.add(onProgress);

    const seed = getSeedData();
    const task = seed.tasks.find(t => t.id === id);
    if (task) {
      try { onProgress(task); } catch (_) {}
    }

    return () => {
      const callbacks = progressCallbacks.get(id);
      if (callbacks) {
        callbacks.delete(onProgress);
        if (callbacks.size === 0) {
          progressCallbacks.delete(id);
        }
      }
    };
  },
};
