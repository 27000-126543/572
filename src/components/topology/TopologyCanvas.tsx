import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { Workflow, Plus, Minus, Maximize2, Move } from 'lucide-react';
import type { SceneNode, TopologyRelation, User as UserType } from '@/types';
import TopologyNode, { NODE_WIDTH, NODE_HEIGHT } from './TopologyNode';
import TopologyEdge from './TopologyEdge';

interface TopologyCanvasProps {
  nodes: SceneNode[];
  edges: TopologyRelation[];
  users?: UserType[];
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  onSelectNode: (id: string | null) => void;
  onSelectEdge: (id: string | null) => void;
  onNodeMove?: (id: string, position: { x: number; y: number }) => void;
  onNodeDoubleClick?: (node: SceneNode) => void;
  onOutputPortClick?: (id: string) => void;
  onInputPortClick?: (id: string) => void;
  className?: string;
}

const GRID_SIZE = 20;
const MIN_SCALE = 0.25;
const MAX_SCALE = 2.5;

const TopologyCanvas: React.FC<TopologyCanvasProps> = ({
  nodes,
  edges,
  users = [],
  selectedNodeId,
  selectedEdgeId,
  onSelectNode,
  onSelectEdge,
  onNodeMove,
  onNodeDoubleClick,
  onOutputPortClick,
  onInputPortClick,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [dragNodeId, setDragNodeId] = useState<string | null>(null);
  const panState = useRef<{ startX: number; startY: number; ox: number; oy: number }>({
    startX: 0, startY: 0, ox: 0, oy: 0,
  });

  const nodePositionMap = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    nodes.forEach((n) => map.set(n.id, { ...n.position }));
    return map;
  }, [nodes]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1.1 : 1 / 1.1;
    const newScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale * delta));
    if (newScale === scale) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const ratio = newScale / scale;
    setOffset({
      x: mouseX - (mouseX - offset.x) * ratio,
      y: mouseY - (mouseY - offset.y) * ratio,
    });
    setScale(newScale);
  }, [scale, offset]);

  const startPan = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0 && e.button !== 1) return;
    e.preventDefault();
    setIsPanning(true);
    panState.current = { startX: e.clientX, startY: e.clientY, ox: offset.x, oy: offset.y };
    const move = (ev: MouseEvent) => {
      setOffset({
        x: panState.current.ox + (ev.clientX - panState.current.startX),
        y: panState.current.oy + (ev.clientY - panState.current.startY),
      });
    };
    const up = () => {
      setIsPanning(false);
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  }, [offset]);

  const handleNodeDragStart = useCallback((id: string, _e: React.MouseEvent) => {
    setDragNodeId(id);
  }, []);

  const handleNodeDrag = useCallback((id: string, deltaX: number, deltaY: number) => {
    if (!onNodeMove) return;
    const current = nodePositionMap.get(id);
    if (!current) return;
    const worldDeltaX = deltaX / scale;
    const worldDeltaY = deltaY / scale;
    onNodeMove(id, { x: current.x + worldDeltaX, y: current.y + worldDeltaY });
  }, [onNodeMove, nodePositionMap, scale]);

  const handleNodeDragEnd = useCallback(() => {
    setDragNodeId(null);
  }, []);

  const screenToWorld = useCallback((sx: number, sy: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (sx - rect.left - offset.x) / scale,
      y: (sy - rect.top - offset.y) / scale,
    };
  }, [offset, scale]);

  const resetView = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const zoomBy = useCallback((factor: number) => {
    const newScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale * factor));
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) { setScale(newScale); return; }
    const cx = rect.width / 2, cy = rect.height / 2;
    const ratio = newScale / scale;
    setOffset({ x: cx - (cx - offset.x) * ratio, y: cy - (cy - offset.y) * ratio });
    setScale(newScale);
  }, [scale, offset]);

  const fitView = useCallback(() => {
    if (nodes.length === 0) { resetView(); return; }
    const padding = 120;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    nodes.forEach((n) => {
      minX = Math.min(minX, n.position.x - NODE_WIDTH / 2);
      minY = Math.min(minY, n.position.y - NODE_HEIGHT / 2);
      maxX = Math.max(maxX, n.position.x + NODE_WIDTH / 2);
      maxY = Math.max(maxY, n.position.y + NODE_HEIGHT / 2);
    });
    const contentW = maxX - minX + padding * 2;
    const contentH = maxY - minY + padding * 2;
    const newScale = Math.min(rect.width / contentW, rect.height / contentH, 1);
    const cxWorld = (minX + maxX) / 2;
    const cyWorld = (minY + maxY) / 2;
    const cxScreen = rect.width / 2;
    const cyScreen = rect.height / 2;
    setScale(newScale);
    setOffset({
      x: cxScreen - cxWorld * newScale,
      y: cyScreen - cyWorld * newScale,
    });
  }, [nodes, resetView]);

  useEffect(() => {
    fitView();
  }, []);

  const hoveredNodeIds = useMemo(() => new Set<string>(), []);
  const canvasWidth = '100%';
  const canvasHeight = '100%';
  const viewportSize = 4000;

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      className={className}
      style={{
        position: 'relative',
        width: canvasWidth,
        height: canvasHeight,
        overflow: 'hidden',
        background: 'linear-gradient(180deg, #0f131a 0%, #14181f 100%)',
        borderRadius: 12,
        border: '1px solid rgba(100, 116, 139, 0.15)',
        cursor: isPanning ? 'grabbing' : dragNodeId ? 'move' : 'grab',
        userSelect: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 16,
          left: 16,
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 14px',
          borderRadius: 10,
          background: 'rgba(22, 26, 36, 0.92)',
          border: '1px solid rgba(100, 116, 139, 0.2)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)',
        }}
      >
        <Workflow size={16} color="#60a5fa" />
        <span style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0' }}>拓扑视图</span>
        <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 5, background: 'rgba(96, 165, 250, 0.15)', color: '#60a5fa', fontWeight: 600 }}>
          {nodes.length} 节点 · {edges.length} 关系
        </span>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 16,
          right: 16,
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          padding: 8,
          borderRadius: 12,
          background: 'rgba(22, 26, 36, 0.92)',
          border: '1px solid rgba(100, 116, 139, 0.2)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)',
        }}
      >
        <button
          onClick={() => zoomBy(1.2)}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 8, border: 'none', background: 'rgba(100, 116, 139, 0.12)', color: '#cbd5e1', cursor: 'pointer' }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(96, 165, 250, 0.2)'; e.currentTarget.style.color = '#60a5fa'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(100, 116, 139, 0.12)'; e.currentTarget.style.color = '#cbd5e1'; }}
        >
          <Plus size={16} />
        </button>
        <button
          onClick={() => zoomBy(1 / 1.2)}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 8, border: 'none', background: 'rgba(100, 116, 139, 0.12)', color: '#cbd5e1', cursor: 'pointer' }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(96, 165, 250, 0.2)'; e.currentTarget.style.color = '#60a5fa'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(100, 116, 139, 0.12)'; e.currentTarget.style.color = '#cbd5e1'; }}
        >
          <Minus size={16} />
        </button>
        <div style={{ height: 1, background: 'rgba(100, 116, 139, 0.15)', margin: '2px 0' }} />
        <button
          onClick={fitView}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 8, border: 'none', background: 'rgba(100, 116, 139, 0.12)', color: '#cbd5e1', cursor: 'pointer' }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(96, 165, 250, 0.2)'; e.currentTarget.style.color = '#60a5fa'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(100, 116, 139, 0.12)'; e.currentTarget.style.color = '#cbd5e1'; }}
        >
          <Maximize2 size={15} />
        </button>
        <button
          onClick={resetView}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 8, border: 'none', background: 'rgba(100, 116, 139, 0.12)', color: '#cbd5e1', cursor: 'pointer' }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(96, 165, 250, 0.2)'; e.currentTarget.style.color = '#60a5fa'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(100, 116, 139, 0.12)'; e.currentTarget.style.color = '#cbd5e1'; }}
        >
          <Move size={15} />
        </button>
        <div style={{ textAlign: 'center', fontSize: 9, color: '#64748b', fontWeight: 600, paddingTop: 2 }}>
          {Math.round(scale * 100)}%
        </div>
      </div>

      <svg
        ref={svgRef}
        onMouseDown={startPan}
        onClick={(e) => {
          if (e.target === e.currentTarget || (e.target as Element).tagName === 'rect') {
            onSelectNode(null);
            onSelectEdge(null);
          }
        }}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      >
        <defs>
          <pattern id="topology-grid-small" width={GRID_SIZE} height={GRID_SIZE} patternUnits="userSpaceOnUse">
            <circle cx={GRID_SIZE / 2} cy={GRID_SIZE / 2} r={1} fill="rgba(100, 116, 139, 0.12)" />
          </pattern>
          <pattern id="topology-grid-large" width={GRID_SIZE * 5} height={GRID_SIZE * 5} patternUnits="userSpaceOnUse">
            <rect width={GRID_SIZE * 5} height={GRID_SIZE * 5} fill="url(#topology-grid-small)" />
            <path d={`M ${GRID_SIZE * 5} 0 L 0 0 0 ${GRID_SIZE * 5}`} fill="none" stroke="rgba(100, 116, 139, 0.18)" strokeWidth="1" />
          </pattern>
          <rect id="viewport-bg" width={viewportSize} height={viewportSize} x={-viewportSize / 2} y={-viewportSize / 2} />
        </defs>
        <g transform={`translate(${offset.x}, ${offset.y}) scale(${scale})`}>
          <rect x={-viewportSize / 2} y={-viewportSize / 2} width={viewportSize} height={viewportSize} fill="url(#topology-grid-large)" />
          <g style={{ pointerEvents: 'none' }}>
            {edges.map((edge) => {
              const sp = nodePositionMap.get(edge.sourceId);
              const tp = nodePositionMap.get(edge.targetId);
              if (!sp || !tp) return null;
              return (
                <TopologyEdge
                  key={edge.id}
                  edge={edge}
                  sourcePosition={sp}
                  targetPosition={tp}
                  selected={selectedEdgeId === edge.id}
                  hoveredNodeIds={hoveredNodeIds}
                  onClick={(id) => { onSelectEdge(id); onSelectNode(null); }}
                />
              );
            })}
          </g>
          {nodes.map((node) => (
            <TopologyNode
              key={node.id}
              node={node}
              users={users}
              selected={selectedNodeId === node.id}
              onSelect={(id) => { onSelectNode(id); onSelectEdge(null); }}
              onDragStart={handleNodeDragStart}
              onDrag={handleNodeDrag}
              onDragEnd={handleNodeDragEnd}
              onInputPortClick={onInputPortClick}
              onOutputPortClick={onOutputPortClick}
            />
          ))}
        </g>
      </svg>
    </div>
  );
};

export default TopologyCanvas;
