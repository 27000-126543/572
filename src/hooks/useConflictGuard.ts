import { useCallback } from 'react';
import { useTaskStore } from '../store/useTaskStore';
import { useVersionStore } from '../store/useVersionStore';
import { useAuthStore } from '../store/useAuthStore';
import type { ConflictInfo, SceneNode } from '../types';

interface UseConflictGuardReturn {
  isOpen: boolean;
  conflict: ConflictInfo | null;
  openConflict: (conflict: ConflictInfo) => void;
  closeConflict: () => void;
  confirmForceOverwrite: () => Promise<void>;
  viewDifferences: () => void;
}

export function useConflictGuard(): UseConflictGuardReturn {
  const conflictModal = useTaskStore((state) => state.conflictModal);
  const showConflict = useTaskStore((state) => state.showConflict);
  const closeConflict = useTaskStore((state) => state.closeConflict);
  const validateAndSubmit = useVersionStore((state) => state.validateAndSubmit);
  const currentUser = useAuthStore((state) => state.currentUser);

  const openConflict = useCallback(
    (conflict: ConflictInfo) => {
      showConflict(conflict);
    },
    [showConflict]
  );

  const confirmForceOverwrite = useCallback(async () => {
    closeConflict();
  }, [closeConflict]);

  const viewDifferences = useCallback(() => {
  }, []);

  return {
    isOpen: conflictModal.open,
    conflict: conflictModal.conflict,
    openConflict,
    closeConflict,
    confirmForceOverwrite,
    viewDifferences,
  };
}
