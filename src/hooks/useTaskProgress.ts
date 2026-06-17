import { useState, useEffect, useRef } from 'react';
import { useTaskStore } from '../store/useTaskStore';
import type { AsyncTask } from '../types';

interface UseTaskProgressReturn {
  task: AsyncTask | null;
  isRunning: boolean;
  isCompleted: boolean;
  isFailed: boolean;
  isCancelled: boolean;
  progress: number;
  error: string | null;
  message: string | null;
}

export function useTaskProgress(taskId: string | null): UseTaskProgressReturn {
  const tasks = useTaskStore((state) => state.tasks);
  const fetchTasks = useTaskStore((state) => state.fetchTasks);

  const [localTask, setLocalTask] = useState<AsyncTask | null>(null);
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (!taskId) {
      setLocalTask(null);
      return;
    }

    const found = tasks.find((t) => t.id === taskId) || null;
    setLocalTask(found);

    if (!found && !fetchedRef.current) {
      fetchedRef.current = true;
      fetchTasks().finally(() => {
        fetchedRef.current = false;
      });
    }
  }, [taskId, tasks, fetchTasks]);

  const task = localTask;
  const isRunning = task?.status === 'running';
  const isCompleted = task?.status === 'success';
  const isFailed = task?.status === 'failed';
  const isCancelled = false;
  const progress = task?.progress ?? 0;
  const error = task?.error ?? null;
  const message = task?.name ?? null;

  return {
    task,
    isRunning,
    isCompleted,
    isFailed,
    isCancelled,
    progress,
    error,
    message,
  };
}
