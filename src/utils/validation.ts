import type { SceneNode, ConflictInfo, ValidationResult } from '../types';

interface LatestEditInfo {
  editorId: string;
  editorName: string;
  editTime: Date;
  data: Partial<SceneNode>;
}

export function validateSceneNode(node: Partial<SceneNode>): {
  valid: boolean;
  missingFields: string[];
  invalidProperties: string[];
} {
  const missingFields: string[] = [];
  const invalidProperties: string[] = [];

  if (!node.name || typeof node.name !== 'string' || node.name.trim() === '') {
    missingFields.push('name');
  }

  if (!node.type) {
    missingFields.push('type');
  }

  if (!node.projectId || typeof node.projectId !== 'string' || node.projectId.trim() === '') {
    missingFields.push('projectId');
  }

  if (node.properties) {
    if (!('material' in node.properties)) {
      invalidProperties.push('material');
    }
    if (!('dimensions' in node.properties)) {
      invalidProperties.push('dimensions');
    }
  } else {
    invalidProperties.push('material', 'dimensions');
  }

  const valid = missingFields.length === 0 && invalidProperties.length === 0;

  return {
    valid,
    missingFields,
    invalidProperties,
  };
}

export function detectConflict(
  node: Partial<SceneNode>,
  latestEdit: LatestEditInfo | null
): ConflictInfo | null {
  if (!latestEdit || !latestEdit.data) {
    return null;
  }

  const yourChangedFields = Object.keys(node);
  const theirChangedFields = Object.keys(latestEdit.data);

  const fieldsInConflict: string[] = [];

  for (const field of yourChangedFields) {
    if (theirChangedFields.includes(field)) {
      const yourValue = (node as Record<string, unknown>)[field];
      const theirValue = (latestEdit.data as Record<string, unknown>)[field];

      if (JSON.stringify(yourValue) !== JSON.stringify(theirValue)) {
        fieldsInConflict.push(field);
      }
    }
  }

  if (fieldsInConflict.length === 0) {
    return null;
  }

  return {
    sceneId: node.id || '',
    yourChange: node,
    theirChange: {
      editorId: latestEdit.editorId,
      editorName: latestEdit.editorName,
      editTime: latestEdit.editTime,
      fields: theirChangedFields,
      data: latestEdit.data,
    },
    fieldsInConflict,
  };
}

export function validateAndSubmit(
  node: Partial<SceneNode>,
  latestEdit: LatestEditInfo | null
): ValidationResult {
  const validation = validateSceneNode(node);
  const conflict = detectConflict(node, latestEdit);

  return {
    valid: validation.valid && conflict === null,
    missingFields: [...validation.missingFields, ...validation.invalidProperties],
    conflict,
  };
}
