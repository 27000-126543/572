import React, { useState, useRef, useMemo, useCallback } from 'react';
import {
  Boxes,
  Box,
  FileText,
  Link,
  ChevronRight,
  ChevronDown,
  Plus,
  Trash2,
  Pencil,
  Layers,
  MoreVertical,
  GripVertical,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import type { SceneNode, SceneNodeType } from '@/types';

interface NodeTreeProps {
  nodes: SceneNode[];
  selectedNodeId: string | null;
  onSelectNode: (id: string | null) => void;
  onNodeDoubleClick?: (node: SceneNode) => void;
  onAddNode?: (parentId: string | null, type: SceneNodeType) => void;
  onDeleteNode?: (id: string) => void;
  onRenameNode?: (id: string, name: string) => void;
  onReorderNode?: (dragId: string, targetId: string, position: 'before' | 'after' | 'inside') => void;
}

interface TreeNodeData extends SceneNode {
  children: TreeNodeData[];
  level: number;
}

const TYPE_CONFIG: Record<
  SceneNodeType,
  { icon: React.ReactNode; color: string; label: string }
> = {
  assembly: { icon: <Boxes size={16} />, color: '#60a5fa', label: '装配' },
  part: { icon: <Box size={16} />, color: '#34d399', label: '零件' },
  drawing: { icon: <FileText size={16} />, color: '#fbbf24', label: '图纸' },
  reference: { icon: <Link size={16} />, color: '#a78bfa', label: '引用' },
};

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  nodeId: string | null;
  nodeType: SceneNodeType | null;
}

const buildTree = (nodes: SceneNode[]): TreeNodeData[] => {
  const nodeMap = new Map<string, TreeNodeData>();
  const rootNodes: TreeNodeData[] = [];
  nodes.forEach((node) => {
    nodeMap.set(node.id, { ...node, children: [], level: 0 });
  });
  nodeMap.forEach((node) => {
    if (node.parentId && nodeMap.has(node.parentId)) {
      nodeMap.get(node.parentId)!.children.push(node);
    } else {
      rootNodes.push(node);
    }
  });
  const setLevel = (items: TreeNodeData[], level: number) => {
    items.forEach((item) => {
      item.level = level;
      if (item.children.length > 0) setLevel(item.children, level + 1);
    });
  };
  setLevel(rootNodes, 0);
  return rootNodes;
};

const NodeTree: React.FC<NodeTreeProps> = ({
  nodes,
  selectedNodeId,
  onSelectNode,
  onNodeDoubleClick,
  onAddNode,
  onDeleteNode,
  onRenameNode,
  onReorderNode,
}) => {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    visible: false, x: 0, y: 0, nodeId: null, nodeType: null,
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{ id: string; position: 'before' | 'after' | 'inside' } | null>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const editingInputRef = useRef<HTMLInputElement>(null);

  const treeData = useMemo(() => buildTree(nodes), [nodes]);
  const flatList = useMemo(() => {
    const result: TreeNodeData[] = [];
    const walk = (items: TreeNodeData[]) => {
      items.forEach((item) => {
        result.push(item);
        if (expandedIds.has(item.id) && item.children.length > 0) {
          walk(item.children);
        }
      });
    };
    walk(treeData);
    return result;
  }, [treeData, expandedIds]);

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent, node: SceneNode) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = treeRef.current?.getBoundingClientRect();
    setContextMenu({
      visible: true,
      x: e.clientX - (rect?.left ?? 0),
      y: e.clientY - (rect?.top ?? 0),
      nodeId: node.id,
      nodeType: node.type,
    });
  }, []);

  const closeContextMenu = useCallback(() => {
    setContextMenu((prev) => ({ ...prev, visible: false }));
  }, []);

  const startRename = useCallback((node: SceneNode) => {
    setEditingId(node.id);
    setEditingName(node.name);
    closeContextMenu();
    setTimeout(() => editingInputRef.current?.focus(), 0);
  }, [closeContextMenu]);

  const finishRename = useCallback(() => {
    if (editingId && editingName.trim() && onRenameNode) {
      onRenameNode(editingId, editingName.trim());
    }
    setEditingId(null);
    setEditingName('');
  }, [editingId, editingName, onRenameNode]);

  const handleDragStart = useCallback((e: React.DragEvent, nodeId: string) => {
    setDragId(nodeId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', nodeId);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, nodeId: string) => {
    if (!dragId || dragId === nodeId) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const y = e.clientY - rect.top;
    const height = rect.height;
    let position: 'before' | 'after' | 'inside';
    if (y < height * 0.25) position = 'before';
    else if (y > height * 0.75) position = 'after';
    else position = 'inside';
    setDropTarget({ id: nodeId, position });
  }, [dragId]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (dragId && dropTarget && onReorderNode && dragId !== dropTarget.id) {
      onReorderNode(dragId, dropTarget.id, dropTarget.position);
    }
    setDragId(null);
    setDropTarget(null);
  }, [dragId, dropTarget, onReorderNode]);

  const handleDragEnd = useCallback(() => {
    setDragId(null);
    setDropTarget(null);
  }, []);

  const renderNode = (node: TreeNodeData) => {
    const isExpanded = expandedIds.has(node.id);
    const hasChildren = node.children.length > 0;
    const isSelected = selectedNodeId === node.id;
    const isEditing = editingId === node.id;
    const config = TYPE_CONFIG[node.type];
    const isDropIndicator = dropTarget?.id === node.id;
    const dropPosition = dropTarget?.position;

    return (
      <div key={node.id}>
        {isDropIndicator && dropPosition === 'before' && (
          <div style={{ height: 2, background: '#60a5fa', borderRadius: 2, margin: '0 8px' }} />
        )}
        <div
          draggable={!node.isLocked}
          onDragStart={(e) => handleDragStart(e, node.id)}
          onDragOver={(e) => handleDragOver(e, node.id)}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onContextMenu={(e) => handleContextMenu(e, node)}
          onClick={() => onSelectNode(node.id)}
          onDoubleClick={() => onNodeDoubleClick?.(node)}
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '7px 10px',
            margin: '2px 4px',
            borderRadius: 8,
            cursor: node.isLocked ? 'not-allowed' : 'pointer',
            background: isSelected
              ? 'linear-gradient(135deg, rgba(96, 165, 250, 0.18), rgba(96, 165, 250, 0.08))'
              : 'transparent',
            border: isSelected ? '1px solid rgba(96, 165, 250, 0.4)' : '1px solid transparent',
            boxShadow: isSelected ? '0 0 12px rgba(96, 165, 250, 0.15)' : 'none',
            transition: 'all 0.15s ease',
            paddingLeft: 10 + node.level * 18,
            opacity: dragId === node.id ? 0.5 : 1,
            position: 'relative',
            userSelect: 'none',
          }}
          onMouseEnter={(e) => {
            if (!isSelected) {
              e.currentTarget.style.background = 'rgba(100, 116, 139, 0.08)';
            }
          }}
          onMouseLeave={(e) => {
            if (!isSelected) {
              e.currentTarget.style.background = 'transparent';
            }
          }}
        >
          {isDropIndicator && dropPosition === 'inside' && (
            <div
              style={{
                position: 'absolute',
                inset: 1,
                border: '2px dashed #60a5fa',
                borderRadius: 8,
                pointerEvents: 'none',
              }}
            />
          )}
          <div
            onClick={(e) => {
              e.stopPropagation();
              if (hasChildren) toggleExpand(node.id);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 20,
              height: 20,
              flexShrink: 0,
              cursor: hasChildren ? 'pointer' : 'default',
              opacity: hasChildren ? 1 : 0.3,
            }}
          >
            {hasChildren ? (
              isExpanded ? <ChevronDown size={16} color="#94a3b8" /> : <ChevronRight size={16} color="#94a3b8" />
            ) : (
              <span style={{ width: 16, height: 16 }} />
            )}
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              width: 18,
              height: 18,
              justifyContent: 'center',
              opacity: node.isLocked ? 0.3 : 0.5,
              cursor: node.isLocked ? 'not-allowed' : 'grab',
              marginRight: 4,
              flexShrink: 0,
            }}
          >
            <GripVertical size={14} />
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 28,
              height: 28,
              borderRadius: 7,
              background: `${config.color}18`,
              color: config.color,
              marginRight: 10,
              flexShrink: 0,
            }}
          >
            {config.icon}
          </div>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            {isEditing ? (
              <input
                ref={editingInputRef}
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                onBlur={finishRename}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') finishRename();
                  if (e.key === 'Escape') {
                    setEditingId(null);
                    setEditingName('');
                  }
                }}
                onClick={(e) => e.stopPropagation()}
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  padding: '3px 8px',
                  borderRadius: 6,
                  border: `1px solid ${config.color}80`,
                  background: 'rgba(15, 19, 26, 0.9)',
                  color: '#e2e8f0',
                  outline: 'none',
                  width: '100%',
                }}
              />
            ) : (
              <>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: isSelected ? 600 : 500,
                    color: isSelected ? '#f1f5f9' : '#cbd5e1',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {node.name}
                </div>
                <div style={{ fontSize: 10, color: '#64748b', marginTop: 1 }}>
                  {config.label}
                  {node.isLocked && <Lock size={10} style={{ display: 'inline', marginLeft: 6 }} />}
                  {node.published && (
                    <CheckCircle2 size={10} color="#34d399" style={{ display: 'inline', marginLeft: 6 }} />
                  )}
                </div>
              </>
            )}
          </div>
        </div>
        {isDropIndicator && dropPosition === 'after' && (
          <div style={{ height: 2, background: '#60a5fa', borderRadius: 2, margin: '0 8px' }} />
        )}
      </div>
    );
  };

  return (
    <div
      ref={treeRef}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: 'linear-gradient(180deg, rgba(22, 26, 36, 0.6), rgba(15, 19, 26, 0.8))',
        borderRadius: 12,
        border: '1px solid rgba(100, 116, 139, 0.15)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
      onClick={() => {
        onSelectNode(null);
        closeContextMenu();
      }}
    >
      <div
        style={{
          padding: '12px 16px',
          borderBottom: '1px solid rgba(100, 116, 139, 0.12)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Boxes size={16} color="#60a5fa" />
          <span style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>场景节点</span>
          <span
            style={{
              fontSize: 10,
              padding: '2px 6px',
              borderRadius: 6,
              background: 'rgba(96, 165, 250, 0.15)',
              color: '#60a5fa',
              fontWeight: 600,
            }}
          >
            {nodes.length}
          </span>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onAddNode?.(null, 'assembly');
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: '5px 10px',
            borderRadius: 7,
            border: '1px solid rgba(96, 165, 250, 0.3)',
            background: 'rgba(96, 165, 250, 0.1)',
            color: '#60a5fa',
            fontSize: 11,
            fontWeight: 500,
            cursor: 'pointer',
          }}
        >
          <Plus size={12} />
          新建
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '6px 4px' }}>
        {flatList.length === 0 ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              padding: 24,
              color: '#64748b',
              gap: 10,
            }}
          >
            <Boxes size={36} opacity={0.3} />
            <div style={{ fontSize: 12, textAlign: 'center' }}>暂无节点，点击"新建"添加</div>
          </div>
        ) : (
          flatList.map(renderNode)
        )}
      </div>

      {contextMenu.visible && (
        <>
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 999,
            }}
            onClick={closeContextMenu}
            onContextMenu={(e) => {
              e.preventDefault();
              closeContextMenu();
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: contextMenu.x,
              top: contextMenu.y,
              zIndex: 1000,
              background: 'linear-gradient(180deg, rgba(30, 34, 46, 0.98), rgba(22, 26, 36, 0.98))',
              border: '1px solid rgba(100, 116, 139, 0.25)',
              borderRadius: 10,
              padding: 6,
              minWidth: 180,
              boxShadow: '0 12px 40px rgba(0, 0, 0, 0.45), 0 2px 8px rgba(0, 0, 0, 0.3)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {(['assembly', 'part', 'drawing', 'reference'] as SceneNodeType[]).map((type) => {
              const cfg = TYPE_CONFIG[type];
              return (
                <button
                  key={type}
                  onClick={() => {
                    if (onAddNode) onAddNode(contextMenu.nodeId, type);
                    closeContextMenu();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: 'none',
                    background: 'transparent',
                    color: '#cbd5e1',
                    fontSize: 12,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = `${cfg.color}15`;
                    e.currentTarget.style.color = cfg.color;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color = '#cbd5e1';
                  }}
                >
                  <div style={{ color: cfg.color }}>{cfg.icon}</div>
                  <span>新增{cfg.label}</span>
                </button>
              );
            })}
            <div style={{ height: 1, background: 'rgba(100, 116, 139, 0.15)', margin: '4px 0' }} />
            <button
              onClick={() => {
                const node = nodes.find((n) => n.id === contextMenu.nodeId);
                if (node) startRename(node);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                width: '100%',
                padding: '8px 12px',
                borderRadius: 6,
                border: 'none',
                background: 'transparent',
                color: '#cbd5e1',
                fontSize: 12,
                cursor: 'pointer',
                textAlign: 'left',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(251, 191, 36, 0.12)';
                e.currentTarget.style.color = '#fbbf24';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = '#cbd5e1';
              }}
            >
              <Pencil size={14} />
              <span>重命名</span>
            </button>
            <button
              onClick={() => {
                const node = nodes.find((n) => n.id === contextMenu.nodeId);
                if (node) onNodeDoubleClick?.(node);
                closeContextMenu();
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                width: '100%',
                padding: '8px 12px',
                borderRadius: 6,
                border: 'none',
                background: 'transparent',
                color: '#cbd5e1',
                fontSize: 12,
                cursor: 'pointer',
                textAlign: 'left',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(96, 165, 250, 0.12)';
                e.currentTarget.style.color = '#60a5fa';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = '#cbd5e1';
              }}
            >
              <Layers size={14} />
              <span>打开 3D</span>
            </button>
            <div style={{ height: 1, background: 'rgba(100, 116, 139, 0.15)', margin: '4px 0' }} />
            <button
              onClick={() => {
                if (onDeleteNode && contextMenu.nodeId) onDeleteNode(contextMenu.nodeId);
                closeContextMenu();
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                width: '100%',
                padding: '8px 12px',
                borderRadius: 6,
                border: 'none',
                background: 'transparent',
                color: '#cbd5e1',
                fontSize: 12,
                cursor: 'pointer',
                textAlign: 'left',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.12)';
                e.currentTarget.style.color = '#ef4444';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = '#cbd5e1';
              }}
            >
              <Trash2 size={14} />
              <span>删除</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default NodeTree;
