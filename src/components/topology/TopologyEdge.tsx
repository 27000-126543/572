import React, { useState, useMemo } from 'react';
import type { TopologyRelation, TopologyRelationType } from '@/types';

interface TopologyEdgeProps {
  edge: TopologyRelation;
  sourcePosition: { x: number; y: number };
  targetPosition: { x: number; y: number };
  selected?: boolean;
  hoveredNodeIds?: Set<string>;
  onClick?: (id: string) => void;
  strokeWidth?: number;
  nodeWidth?: number;
}

interface EdgeStyleConfig {
  color: string;
  glowColor: string;
  dashArray?: string;
  lineWidth: number;
  label: string;
}

const EDGE_STYLES: Record<TopologyRelationType, EdgeStyleConfig> = {
  contains: {
    color: '#60a5fa',
    glowColor: 'rgba(96, 165, 250, 0.6)',
    lineWidth: 2,
    label: '包含',
  },
  dependency: {
    color: '#f97316',
    glowColor: 'rgba(249, 115, 22, 0.6)',
    dashArray: '8, 5',
    lineWidth: 2,
    label: '依赖',
  },
  reference: {
    color: '#a78bfa',
    glowColor: 'rgba(167, 139, 250, 0.6)',
    dashArray: '2, 4',
    lineWidth: 2,
    label: '引用',
  },
  variant: {
    color: '#34d399',
    glowColor: 'rgba(52, 211, 153, 0.6)',
    lineWidth: 3,
    label: '变体',
  },
};

const bezierPath = (
  x1: number,
  y1: number,
  x2: number,
  y2: number
): { path: string; midX: number; midY: number; ctrlX1: number; ctrlY1: number; ctrlX2: number; ctrlY2: number } => {
  const dx = Math.abs(x2 - x1);
  const minControl = 60;
  const control = Math.max(dx * 0.5, minControl);
  const ctrlX1 = x1 + (x2 > x1 ? control : -control);
  const ctrlY1 = y1;
  const ctrlX2 = x2 + (x2 > x1 ? -control : control);
  const ctrlY2 = y2;
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;
  const t = 0.5;
  const bx = (1 - t) ** 3 * x1 + 3 * (1 - t) ** 2 * t * ctrlX1 + 3 * (1 - t) * t ** 2 * ctrlX2 + t ** 3 * x2;
  const by = (1 - t) ** 3 * y1 + 3 * (1 - t) ** 2 * t * ctrlY1 + 3 * (1 - t) * t ** 2 * ctrlY2 + t ** 3 * y2;
  return {
    path: `M ${x1} ${y1} C ${ctrlX1} ${ctrlY1}, ${ctrlX2} ${ctrlY2}, ${x2} ${y2}`,
    midX: bx,
    midY: by,
    ctrlX1,
    ctrlY1,
    ctrlX2,
    ctrlY2,
  };
};

const arrowMarkerId = (type: TopologyRelationType, selected: boolean) => {
  const style = EDGE_STYLES[type];
  return `arrow-${type}-${selected ? 'sel' : 'def'}`;
};

const TopologyEdge: React.FC<TopologyEdgeProps> = ({
  edge,
  sourcePosition,
  targetPosition,
  selected = false,
  hoveredNodeIds,
  onClick,
  strokeWidth,
  nodeWidth = 220,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const style = EDGE_STYLES[edge.type];
  const isHighlighted =
    selected || isHovered ||
    (hoveredNodeIds?.has(edge.sourceId) || hoveredNodeIds?.has(edge.targetId));
  const lineW = strokeWidth ?? style.lineWidth * (isHighlighted ? 1.6 : 1);
  const halfW = nodeWidth / 2;
  const sx = sourcePosition.x + (sourcePosition.x < targetPosition.x ? halfW : -halfW);
  const sy = sourcePosition.y;
  const tx = targetPosition.x + (targetPosition.x > sourcePosition.x ? -halfW : halfW);
  const ty = targetPosition.y;
  const { path, midX, midY } = useMemo(() => bezierPath(sx, sy, tx, ty), [sx, sy, tx, ty]);
  const markerId = arrowMarkerId(edge.type, isHighlighted);
  const labelText = edge.label || style.label;
  const labelBg = isHighlighted
    ? `rgba(15, 19, 26, 0.98)`
    : 'rgba(15, 19, 26, 0.85)';

  return (
    <g style={{ pointerEvents: 'all' }}>
      <defs>
        <marker
          id={markerId}
          markerWidth="14"
          markerHeight="14"
          refX="11"
          refY="7"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <path
            d="M 0 0 L 14 7 L 0 14 Z"
            fill={style.color}
            opacity={isHighlighted ? 1 : 0.9}
          />
        </marker>
        {isHighlighted && (
          <filter id={`glow-${edge.id}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
            <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        )}
      </defs>
      {edge.type === 'variant' ? (
        <>
          <path
            d={path}
            fill="none"
            stroke={style.color}
            strokeWidth={lineW + 3}
            strokeLinecap="round"
            opacity={isHighlighted ? 0.25 : 0.15}
            markerEnd={`url(#${markerId})`}
          />
          <path
            d={path}
            fill="none"
            stroke={style.color}
            strokeWidth={lineW}
            strokeLinecap="round"
            opacity={isHighlighted ? 1 : 0.85}
            strokeDasharray={style.dashArray}
            markerEnd={`url(#${markerId})`}
            filter={isHighlighted ? `url(#glow-${edge.id})` : undefined}
            style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={(e) => {
              e.stopPropagation();
              onClick?.(edge.id);
            }}
          />
        </>
      ) : (
        <>
          <path
            d={path}
            fill="none"
            stroke="transparent"
            strokeWidth={20}
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={(e) => {
              e.stopPropagation();
              onClick?.(edge.id);
            }}
          />
          {isHighlighted && (
            <path
              d={path}
              fill="none"
              stroke={style.glowColor}
              strokeWidth={lineW + 6}
              strokeLinecap="round"
              opacity={0.35}
            />
          )}
          <path
            d={path}
            fill="none"
            stroke={style.color}
            strokeWidth={lineW}
            strokeLinecap="round"
            opacity={isHighlighted ? 1 : 0.85}
            strokeDasharray={style.dashArray}
            markerEnd={`url(#${markerId})`}
            filter={isHighlighted ? `url(#glow-${edge.id})` : undefined}
            style={{ pointerEvents: 'none', transition: 'all 0.2s ease' }}
          />
        </>
      )}
      <foreignObject
        x={midX - 60}
        y={midY - 20}
        width={120}
        height={40}
        style={{
          overflow: 'visible',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            width: '100%',
            height: '100%',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '4px 12px',
              borderRadius: 8,
              background: labelBg,
              border: `1px solid ${style.color}${isHighlighted ? 'aa' : '55'}`,
              color: isHighlighted ? '#f1f5f9' : '#cbd5e1',
              fontSize: 10,
              fontWeight: isHighlighted ? 600 : 500,
              backdropFilter: 'blur(6px)',
              WebkitBackdropFilter: 'blur(6px)',
              boxShadow: isHighlighted
                ? `0 0 12px ${style.glowColor}, 0 4px 12px rgba(0,0,0,0.3)`
                : '0 2px 8px rgba(0,0,0,0.2)',
              whiteSpace: 'nowrap',
              transition: 'all 0.18s ease',
              maxWidth: '100%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            <span
              style={{
                display: 'inline-block',
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: style.color,
                marginRight: 6,
                boxShadow: isHighlighted ? `0 0 6px ${style.glowColor}` : 'none',
              }}
            />
            {labelText}
          </div>
        </div>
      </foreignObject>
    </g>
  );
};

export default TopologyEdge;
