import type { UserRole } from '../types';

export type PermissionAction =
  | 'createProject'
  | 'deleteProject'
  | 'editModel'
  | 'addAnnotation'
  | 'resolveAnnotation'
  | 'viewPublished'
  | 'managePermission'
  | 'createSnapshot'
  | 'rollbackVersion'
  | 'editTopology';

type PermissionMatrix = Record<PermissionAction, Record<UserRole, boolean>>;

const permissionMatrix: PermissionMatrix = {
  createProject: {
    admin: true,
    designer: true,
    reviewer: false,
    guest: false,
  },
  deleteProject: {
    admin: true,
    designer: false,
    reviewer: false,
    guest: false,
  },
  editModel: {
    admin: true,
    designer: true,
    reviewer: false,
    guest: false,
  },
  addAnnotation: {
    admin: true,
    designer: true,
    reviewer: true,
    guest: false,
  },
  resolveAnnotation: {
    admin: true,
    designer: true,
    reviewer: true,
    guest: false,
  },
  viewPublished: {
    admin: true,
    designer: true,
    reviewer: true,
    guest: true,
  },
  managePermission: {
    admin: true,
    designer: false,
    reviewer: false,
    guest: false,
  },
  createSnapshot: {
    admin: true,
    designer: true,
    reviewer: false,
    guest: false,
  },
  rollbackVersion: {
    admin: true,
    designer: false,
    reviewer: false,
    guest: false,
  },
  editTopology: {
    admin: true,
    designer: true,
    reviewer: false,
    guest: false,
  },
};

export function canAccess(action: PermissionAction, role: UserRole): boolean {
  if (!(action in permissionMatrix)) {
    return false;
  }
  return permissionMatrix[action][role] ?? false;
}

export function getRolePermissions(role: UserRole): PermissionAction[] {
  return (Object.keys(permissionMatrix) as PermissionAction[]).filter(
    (action) => permissionMatrix[action][role]
  );
}

export function getAllActions(): PermissionAction[] {
  return Object.keys(permissionMatrix) as PermissionAction[];
}
