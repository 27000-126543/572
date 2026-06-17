export type UserRole = 'admin' | 'designer' | 'reviewer' | 'guest';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: UserRole;
  color: string;
  online: boolean;
  lastActive: Date;
}

export type ProjectStatus = 'draft' | 'active' | 'reviewing' | 'published' | 'archived';

export interface Project {
  id: string;
  name: string;
  description: string;
  thumbnail: string;
  status: ProjectStatus;
  createdAt: Date;
  updatedAt: Date;
  ownerId: string;
  memberIds: string[];
  stats: {
    sceneCount: number;
    annotationCount: number;
    versionCount: number;
  };
}

export type SceneNodeType = 'assembly' | 'part' | 'drawing' | 'reference';

export interface SceneNode {
  id: string;
  projectId: string;
  name: string;
  type: SceneNodeType;
  parentId: string | null;
  childIds: string[];
  position: { x: number; y: number };
  modelUrl?: string;
  properties: Record<string, string | number>;
  lastEditorId: string | null;
  lastEditTime: Date | null;
  isLocked: boolean;
  lockedBy: string | null;
  published: boolean;
}

export type TopologyRelationType = 'contains' | 'reference' | 'dependency' | 'variant';

export interface TopologyRelation {
  id: string;
  sourceId: string;
  targetId: string;
  type: TopologyRelationType;
  label?: string;
}

export type AnnotationType = 'arrow' | 'text' | 'area' | 'dimension' | 'comment';

export type AnnotationPriority = 'low' | 'medium' | 'high' | 'critical';

export interface Annotation3D {
  id: string;
  sceneId: string;
  authorId: string;
  type: AnnotationType;
  position: { x: number; y: number; z: number };
  targetPosition?: { x: number; y: number; z: number };
  content: string;
  color: string;
  priority: AnnotationPriority;
  resolved: boolean;
  resolvedBy?: string;
  createdAt: Date;
  replies: AnnotationReply[];
}

export interface AnnotationReply {
  id: string;
  authorId: string;
  content: string;
  mentions: string[];
  createdAt: Date;
}

export interface VersionSnapshot {
  id: string;
  projectId: string;
  version: string;
  name: string;
  description: string;
  isAuto: boolean;
  createdBy: string;
  createdAt: Date;
  sceneSnapshots: Record<string, SceneNode>;
  annotationSnapshot: Record<string, Annotation3D[]>;
  stats: {
    changes: number;
    annotationsAdded: number;
    annotationsResolved: number;
  };
  thumbnail: string;
}

export interface ConflictInfo {
  sceneId: string;
  yourChange: Partial<SceneNode>;
  theirChange: {
    editorId: string;
    editorName: string;
    editTime: Date;
    fields: string[];
    data: Partial<SceneNode>;
  };
  fieldsInConflict: string[];
}

export interface ValidationResult {
  valid: boolean;
  missingFields: string[];
  conflict: ConflictInfo | null;
}

export type AsyncTaskType = 'format_convert' | 'render' | 'snapshot' | 'export';

export type AsyncTaskStatus = 'pending' | 'running' | 'success' | 'failed';

export interface AsyncTask {
  id: string;
  projectId?: string;
  type: AsyncTaskType;
  name: string;
  status: AsyncTaskStatus;
  progress: number;
  payload: Record<string, any>;
  createdAt: Date;
  startedAt?: Date;
  finishedAt?: Date;
  error?: string;
  resultUrl?: string;
}

export interface PlatformData {
  users: User[];
  projects: Project[];
  scenes: SceneNode[];
  relations: TopologyRelation[];
  annotations: Annotation3D[];
  snapshots: VersionSnapshot[];
  tasks: AsyncTask[];
  currentUserId: string | null;
}
