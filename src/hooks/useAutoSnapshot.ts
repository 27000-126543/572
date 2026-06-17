import { useState, useEffect, useCallback, useRef } from 'react';
import { useVersionStore } from '../store/useVersionStore';

interface UseAutoSnapshotOptions {
  projectId: string;
  enabled?: boolean;
}

interface UseAutoSnapshotReturn {
  nextSnapshotIn: number;
  isCountingDown: boolean;
  triggerSnapshot: () => Promise<void>;
  lastSnapshotAt: Date | null;
}

const SNAPSHOT_INTERVAL_SECONDS = 180;

export function useAutoSnapshot({
  projectId,
  enabled = true,
}: UseAutoSnapshotOptions): UseAutoSnapshotReturn {
  const createAuto = useVersionStore((state) => state.createAuto);
  const loading = useVersionStore((state) => state.loading);

  const [countdown, setCountdown] = useState(SNAPSHOT_INTERVAL_SECONDS);
  const [lastSnapshotAt, setLastSnapshotAt] = useState<Date | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const triggerSnapshot = useCallback(async () => {
    if (!projectId || loading) return;
    try {
      await createAuto(projectId);
      setLastSnapshotAt(new Date());
      setCountdown(SNAPSHOT_INTERVAL_SECONDS);
    } catch (error) {
      console.error('自动快照创建失败:', error);
    }
  }, [projectId, loading, createAuto]);

  useEffect(() => {
    if (!enabled || !projectId) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          triggerSnapshot();
          return SNAPSHOT_INTERVAL_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, projectId, triggerSnapshot]);

  return {
    nextSnapshotIn: countdown,
    isCountingDown: enabled && !!projectId,
    triggerSnapshot,
    lastSnapshotAt,
  };
}
