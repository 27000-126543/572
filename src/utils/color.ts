import type { SceneNodeType, AnnotationPriority } from '../types';

export const userColors: string[] = [
  '#ff6b6b',
  '#4ecdc4',
  '#ffe66d',
  '#95e1d3',
  '#f38181',
  '#aa96da',
  '#fcbad3',
  '#a8d8ea',
  '#e58e26',
  '#00d4aa',
  '#74b9ff',
  '#fd79a8',
  '#55efc4',
  '#a29bfe',
  '#fdcb6e',
];

export const nodeTypeColors: Record<SceneNodeType, string> = {
  assembly: '#3a64c4',
  part: '#00d4aa',
  drawing: '#ffe66d',
  reference: '#aa96da',
};

export const priorityColors: Record<AnnotationPriority, string> = {
  low: '#95e1d3',
  medium: '#ffe66d',
  high: '#f38181',
  critical: '#ff4757',
};

export const statusColors: Record<string, string> = {
  draft: '#94a3b8',
  active: '#00d4aa',
  reviewing: '#ffe66d',
  published: '#3a64c4',
  archived: '#64748b',
  pending: '#fbbf24',
  running: '#3b82f6',
  success: '#10b981',
  failed: '#ef4444',
};

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): RgbColor {
  const cleanHex = hex.replace('#', '');

  const fullHex =
    cleanHex.length === 3
      ? cleanHex
          .split('')
          .map((c) => c + c)
          .join('')
      : cleanHex;

  const r = parseInt(fullHex.substring(0, 2), 16);
  const g = parseInt(fullHex.substring(2, 4), 16);
  const b = parseInt(fullHex.substring(4, 6), 16);

  return { r, g, b };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => {
    const clamped = Math.max(0, Math.min(255, Math.round(n)));
    return clamped.toString(16).padStart(2, '0');
  };
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function adjustBrightness(hex: string, percent: number): string {
  const { r, g, b } = hexToRgb(hex);
  const factor = 1 + percent / 100;

  const adjust = (value: number) => {
    if (percent >= 0) {
      return value + (255 - value) * (percent / 100);
    }
    return value * factor;
  };

  return rgbToHex(adjust(r), adjust(g), adjust(b));
}

export function withAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clampedAlpha = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clampedAlpha})`;
}

export function getUserColor(index: number): string {
  return userColors[index % userColors.length];
}

export function getNodeTypeColor(type: SceneNodeType): string {
  return nodeTypeColors[type];
}

export function getPriorityColor(priority: AnnotationPriority): string {
  return priorityColors[priority];
}

export function getStatusColor(status: string): string {
  return statusColors[status] || '#94a3b8';
}
