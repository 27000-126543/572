import React, { useState, useRef } from 'react';
import { Boxes, Box, FileText, Link, GripVertical, CircleDot, Circle, Clock, User } from 'lucide-react';
import type { SceneNode, SceneNodeType, User as UserType } from '@/types';

interface TopologyNodeProps {
  node: SceneNode;
  users?: UserType[];
  selected?: boolean;
  onSelect?: (id: string) => void;
  onDragStart?: (id: string, e: React.MouseEvent) => void;
  onDrag?: (id: string, deltaX: number, deltaY: number) => void;
  onDragEnd?: (id: string) => void;
  onInputPortClick?: (id: string) => void;
  onOutputPortClick?: (id: string) => void;
  editing?: boolean;
  width?: number;
  height?: number;
}

const TYPE_CONFIG: Record<
  SceneNodeType,
  { icon: React.ReactNode; color: string; glowColor: string; label: string; bgColor: string }
> = {
  assembly: {
    icon: <Boxes size={20} />,
    color: '#60a5fa',
    glowColor: 'rgba(96, 165, 250, 0.5)',
    label: '装配',
    bgColor: 'rgba(96, 165, 250, 0.12)',
  },
  part: {
    icon: <Box size={20} />,
    color: '#34d399',
    glowColor: 'rgba(52, 211, 153, 0.5)',
    label: '零件',
    bgColor: 'rgba(52, 211, 153, 0.12)',
  },
  drawing: {
    icon: <FileText size={20} />,
    color: '#fbbf24',
    glowColor: 'rgba(251, 191, 36, 0.5)',
    label: '图纸',
    bgColor: 'rgba(251, 191, 36, 0.12)',
  },
  reference: {
    icon: <Link size={20} />,
    color: '#a78bfa',
    glowColor: 'rgba(167, 139, 250, 0.5)',
    label: '引用',
    bgColor: 'rgba(167, 139, 250, 0.12)',
  },
};

const NODE_WIDTH = 220;
const NODE_HEIGHT = 100;

const TopologyNode: React.FC<TopologyNodeProps> = ({
  node,
  users = [],
  selected = false,
  onSelect,
  onDragStart,
  onDrag,
  onDragEnd,
  onInputPortClick,
  onOutputPortClick,
  width = NODE_WIDTH,
  height = NODE_HEIGHT,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const dragState = useRef<{ startX: number; startY: number; dragging: boolean }>({
    startX: 0,
    startY: 0,
    dragging: false,
  });

  const config = TYPE_CONFIG[node.type];
  const editor = users.find((u) => u.id === node.lastEditorId);

  const formatDate = (date: Date | null) => {
    if (!date) return '—';
    const d = new Date(date);
    return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (node.isLocked) return;
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    dragState.current = {
      startX: e.clientX,
      startY: e.clientY,
      dragging: true,
    };
    onSelect?.(node.id);
    onDragStart?.(node.id, e);

    const handleMouseMove = (moveE: MouseEvent) => {
      if (!dragState.current.dragging) return;
      const deltaX = moveE.clientX - dragState.current.startX;
      const deltaY = moveE.clientY - dragState.current.startY;
      if (Math.abs(deltaX) > 0 || Math.abs(deltaY) > 0) {
        onDrag?.(node.id, deltaX, deltaY);
        dragState.current.startX = moveE.clientX;
        dragState.current.startY = moveE.clientY;
      }
    };

    const handleMouseUp = () => {
      dragState.current.dragging = false;
      onDragEnd?.(node.id);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  return (
    <foreignObject
      x={node.position.x - width / 2}
      y={node.position.y - height / 2}
      width={width}
      height={height + (isHovered ? 48 : 0)}
      style={{ overflow: 'visible' }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: height,
          transition: 'height 0.25s ease',
        }}
      >
        {selected && (
          <div
            style={{
              position: 'absolute',
              inset: -3,
              borderRadius: 16,
              background: `radial-gradient(circle at 50% 50%, ${config.glowColor}, transparent 70%)`,
              filter: 'blur(12px)',
              zIndex: -1,
            }}
          />
        )}
        <div
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onMouseDown={handleMouseDown}
          onClick={(e) => {
            e.stopPropagation();
            onSelect?.(node.id);
          }}
          style={{
            position: 'relative',
            width: '100%',
            height: height,
            background: selected
              ? `linear-gradient(145deg, ${config.color}12 0%, rgba(22, 26, 36, 0.98) 50%, rgba(15, 19, 26, 0.98) 100%)`
              : 'linear-gradient(145deg, rgba(30, 34, 46, 0.95) 0%, rgba(22, 26, 36, 0.95) 100%)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: selected
              ? `1.5px solid ${config.color}`
              : isHovered
                ? `1.5px solid ${config.color}80`
                : '1px solid rgba(100, 116, 139, 0.22)',
            borderRadius: 14,
            boxShadow: selected
              ? `0 0 0 2px ${config.color}33, 0 8px 32px rgba(0,0,0,0.4)`
              : isHovered
                ? '0 8px 24px rgba(0,0,0,0.3)'
                : '0 4px 16px rgba(0,0,0,0.25)',
            padding: 12,
            cursor: node.isLocked ? 'not-allowed' : 'grab',
            opacity: node.isLocked ? 0.7 : 1,
            display: 'flex',
            flexDirection: 'column',
            boxSizing: 'border-box',
            transition: 'all 0.2s ease',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 8,
              top: 8,
              opacity: node.isLocked ? 0.2 : 0.4,
              cursor: node.isLocked ? 'not-allowed' : 'grab',
              color: '#94a3b8',
            }}
          >
            <GripVertical size={14} />
          </div>

          <div
            onClick={(e) => {
              e.stopPropagation();
              onInputPortClick?.(node.id);
            }}
            style={{
              position: 'absolute',
              left: -8,
              top: height / 2,
              transform: 'translateY(-50%)',
              width: 16,
              height: 16,
              borderRadius: '50%',
              background: selected || isHovered ? config.color : '#1e293b',
              border: `2px solid ${config.color}`,
              boxShadow: selected || isHovered ? `0 0 10px ${config.glowColor}` : 'none',
              cursor: 'pointer',
              zIndex: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.18s ease',
            }}
          >
            {(selected || isHovered) && <Circle size={6} color="#fff" strokeWidth={3} />}
          </div>

          <div
            onClick={(e) => {
              e.stopPropagation();
              onOutputPortClick?.(node.id);
            }}
            style={{
              position: 'absolute',
              right: -8,
              top: height / 2,
              transform: 'translateY(-50%)',
              width: 16,
              height: 16,
              borderRadius: '50%',
              background: selected || isHovered ? config.color : '#1e293b',
              border: `2px solid ${config.color}`,
              boxShadow: selected || isHovered ? `0 0 10px ${config.glowColor}` : 'none',
              cursor: 'pointer',
              zIndex: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.18s ease',
            }}
          >
            {(selected || isHovered) && <CircleDot size={8} color="#fff" strokeWidth={2.5} />}
          </div>

          <div style={{ display: 'flex', gap: 10, paddingLeft: 16, flex: 1, minHeight: 0 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: config.bgColor,
                border: `1px solid ${config.color}40`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: config.color,
                flexShrink: 0,
              }}
            >
              {config.icon}
            </div>

            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: selected ? 700 : 600,
                  color: selected ? '#f1f5f9' : '#e2e8f0',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  lineHeight: 1.3,
                }}
              >
                {node.name}
              </div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  alignSelf: 'flex-start',
                  marginTop: 4,
                  padding: '2px 8px',
                  borderRadius: 6,
                  background: config.bgColor,
                  border: `1px solid ${config.color}30`,
                  fontSize: 10,
                  fontWeight: 600,
                  color: config.color,
                }}
              >
                {config.label}
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  marginTop: 'auto',
                  paddingTop: 4,
                }}
              >
                {Object.keys(node.properties).length > 0 && (
                  <div
                    style={{
                      fontSize: 9,
                      padding: '1px 6px',
                      borderRadius: 4,
                      background: 'rgba(100, 116, 139, 0.15)',
                      color: '#94a3b8',
                    }}
                  >
                    {Object.keys(node.properties).length} 属性
                  </div>
                )}
                {node.isLocked && (
                  <div
                    style={{
                      fontSize: 9,
                      padding: '1px 6px',
                      borderRadius: 4,
                      background: 'rgba(239, 68, 68, 0.15)',
                      color: '#ef4444',
                    }}
                  >
                    锁定
                  </div>
                )}
                {node.published && (
                  <div
                    style={{
                      fontSize: 9,
                      padding: '1px 6px',
                      borderRadius: 4,
                      background: 'rgba(52, 211, 153, 0.15)',
                      color: '#34d399',
                    }}
                  >
                    已发布
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {(isHovered || selected) && (
          <div
            style={{
              marginTop: 8,
              padding: '10px 12px',
              background: 'rgba(15, 19, 26, 0.95)',
              border: `1px solid ${config.color}40`,
              borderRadius: 10,
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              animation: 'fadeSlide 0.2s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: '#94a3b8' }}>
              <Clock size={11} />
              <span>编辑时间：</span>
              <span style={{ color: '#cbd5e1', fontWeight: 500 }}>
                {formatDate(node.lastEditTime)}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: '#94a3b8' }}>
              <User size={11} />
              <span>编辑者：</span>
              <span style={{ color: '#cbd5e1', fontWeight: 500 }}>
                {editor?.name || '—'}
              </span>
              {editor?.color && (
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: editor.color,
                    marginLeft: 2,
                  }}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </foreignObject>
  );
};

export default TopologyNode;
export { NODE_WIDTH, NODE_HEIGHT };
