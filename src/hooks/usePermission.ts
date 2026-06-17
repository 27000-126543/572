import { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { canAccess, type PermissionAction } from '../utils/permission';
import type { UserRole } from '../types';

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

interface UsePermissionReturn {
  currentUser: AuthUser | null;
  role: UserRole;
  can: (action: PermissionAction) => boolean;
  requirePermission: (action: PermissionAction, redirectPath?: string) => boolean;
  hasAnyPermission: (actions: PermissionAction[]) => boolean;
  hasAllPermissions: (actions: PermissionAction[]) => boolean;
}

const ROLE_MAP: Record<string, UserRole> = {
  admin: 'admin',
  editor: 'designer',
  viewer: 'reviewer',
  designer: 'designer',
  reviewer: 'reviewer',
  guest: 'guest',
};

function normalizeRole(role: string): UserRole {
  return ROLE_MAP[role] ?? 'guest';
}

export function usePermission(): UsePermissionReturn {
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.currentUser) as AuthUser | null;

  const role = useMemo<UserRole>(() => {
    if (!currentUser) return 'guest';
    return normalizeRole(currentUser.role);
  }, [currentUser]);

  const can = useCallback(
    (action: PermissionAction): boolean => {
      return canAccess(action, role);
    },
    [role]
  );

  const requirePermission = useCallback(
    (action: PermissionAction, redirectPath = '/'): boolean => {
      const hasPermission = canAccess(action, role);
      if (!hasPermission) {
        navigate(redirectPath, { replace: true });
      }
      return hasPermission;
    },
    [role, navigate]
  );

  const hasAnyPermission = useCallback(
    (actions: PermissionAction[]): boolean => {
      return actions.some((action) => canAccess(action, role));
    },
    [role]
  );

  const hasAllPermissions = useCallback(
    (actions: PermissionAction[]): boolean => {
      return actions.every((action) => canAccess(action, role));
    },
    [role]
  );

  return {
    currentUser,
    role,
    can,
    requirePermission,
    hasAnyPermission,
    hasAllPermissions,
  };
}
