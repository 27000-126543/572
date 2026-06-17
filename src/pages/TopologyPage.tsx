import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Plus,
  Trash2,
  LayoutGrid,
  Maximize2,
  Download,
  Filter,
  Boxes,
  Box,
  FileText,
  Link2,
  Save,
  Box as BoxIcon,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  User,
  Pencil,
  X,
  Lock,
  Unlock,
  Sparkles,
  Settings,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { AppLayout } from '../components/layout/AppLayout';
import { PanelContainer } from '../components/layout/PanelContainer';
import NodeTree from '../components/topology/NodeTree';
import TopologyCanvas from '../components/topology/TopologyCanvas';
import { UserAvatar } from '../components/common/UserAvatar';
import { useProjectStore } from '../store/useProjectStore';
import { useAuthStore } from '../store/useAuthStore';
import { useVersionStore } from '../store/useVersionStore';
import { formatRelativeTime } from '../utils/format';
import type { SceneNodeType, TopologyRelationType } from '../types';

type StoreScene = ReturnType<typeof useProjectStore.getState>['scenes'][number];
type StoreRelation = ReturnType<typeof useProjectStore.getState>['relations'][number];

const NODE_TYPES: { key: SceneNodeType; label: string; icon: typeof Boxes; color: string }[] = [
  { key: 'assembly', label: '装配节点', icon: Boxes, color: '#60a5fa' },
  { key: 'part', label: '零件节点', icon: Box, color: '#34d399' },
  { key: 'drawing', label: '图纸节点', icon: FileText, color: '#fbbf24' },
  { key: 'reference', label: '引用节点', icon: Link2, color: '#a78bfa' },
];

const RELATION_TYPES: { key: TopologyRelationType; label: string; active: boolean }[] = [
  { key: 'contains', label: '包含', active: true },
  { key: 'reference', label: '引用', active: true },
  { key: 'dependency', label: '依赖', active: true },
  { key: 'variant', label: '变体', active: false },
];

const PROPERTY_PRESETS = ['material', 'weight', 'dimensions', 'color', 'tolerance', 'manufacturer', 'price', 'leadTime'];

interface EditLog {
  id: string;
  editorId: string;
  editorName: string;
  editorRole: 'admin' | 'designer' | 'reviewer' | 'guest';
  time: string;
  summary: string;
}

const MOCK_LOGS: EditLog[] = [
  { id: '1', editorId: 'u1', editorName: '张工程师', editorRole: 'designer', time: '10 分钟前', summary: '更新了 material 属性为 铝合金6061' },
  { id: '2', editorId: 'u2', editorName: '李设计师', editorRole: 'designer', time: '2 小时前', summary: '添加子节点 "传动轴"' },
  { id: '3', editorId: 'u3', editorName: '王审核员', editorRole: 'reviewer', time: '昨天 15:30', summary: '标记节点为已发布' },
  { id: '4', editorId: 'u1', editorName: '张工程师', editorRole: 'designer', time: '2 天前', summary: '调整节点位置和拓扑关系' },
  { id: '5', editorId: 'u4', editorName: '赵管理员', editorRole: 'admin', time: '3 天前', summary: '创建节点并设置初始属性' },
];

export default function TopologyPage() {
  const { projectId = '' } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const { selectProject, fetchScenes, fetchRelations, scenes, relations, currentProject, saveScene, deleteScene, updateNodePosition } = useProjectStore();
  const { currentUser } = useAuthStore();
  const { validateAndSubmit, validationResult, clearValidation } = useVersionStore();

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [showNodeDropdown, setShowNodeDropdown] = useState(false);
  const [relationFilters, setRelationFilters] = useState(RELATION_TYPES);
  const [nodeName, setNodeName] = useState('');
  const [nodePublished, setNodePublished] = useState(false);
  const [nodeLocked, setNodeLocked] = useState(false);
  const [nodeProperties, setNodeProperties] = useState<Record<string, string>>({});
  const [newPropKey, setNewPropKey] = useState('');
  const [newPropValue, setNewPropValue] = useState('');
  const [showAddProp, setShowAddProp] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (projectId) {
      selectProject(projectId);
      fetchScenes(projectId);
      fetchRelations(projectId);
    }
  }, [projectId, selectProject, fetchScenes, fetchRelations]);

  const selectedNode = useMemo<StoreScene | undefined>(
    () => scenes.find((s) => s.id === selectedNodeId),
    [scenes, selectedNodeId],
  );

  useEffect(() => {
    if (selectedNode) {
      setNodeName(selectedNode.name);
      setNodePublished(false);
      setNodeLocked(false);
      const props: Record<string, string> = {};
      const data = (selectedNode as any).data || {};
      Object.keys(data).forEach((k) => {
        if (typeof data[k] === 'string' || typeof data[k] === 'number') props[k] = String(data[k]);
      });
      if (Object.keys(props).length === 0) {
        props['material'] = '铝合金6061';
        props['weight'] = '2.5 kg';
        props['dimensions'] = '120×80×45 mm';
        props['color'] = '#5a7a9a';
      }
      setNodeProperties(props);
    }
  }, [selectedNode]);

  const handleNodeDoubleClick = useCallback((node: StoreScene) => {
    navigate(`/project/${projectId}/scene/${node.id}`);
  }, [navigate, projectId]);

  const handleAddNode = useCallback((parentId: string | null, type: SceneNodeType) => {
    const newNode = {
      projectId,
      name: `新${type === 'assembly' ? '装配' : type === 'part' ? '零件' : type === 'drawing' ? '图纸' : '引用'}`,
      type,
      parentId,
      position: { x: Math.random() * 400 - 200, y: Math.random() * 300 - 150 },
      childIds: [] as string[],
    };
    saveScene(newNode as any);
  }, [projectId, saveScene]);

  const handleDeleteNode = useCallback((id: string) => {
    deleteScene(id);
    if (selectedNodeId === id) setSelectedNodeId(null);
  }, [deleteScene, selectedNodeId]);

  const handleRenameNode = useCallback((id: string, name: string) => {
    const node = scenes.find((s) => s.id === id);
    if (node) {
      saveScene({ ...(node as any), name });
    }
  }, [scenes, saveScene]);

  const handleNodeMove = useCallback((id: string, pos: { x: number; y: number }) => {
    updateNodePosition(id, pos.x, pos.y);
  }, [updateNodePosition]);

  const addProperty = () => {
    if (!newPropKey.trim()) return;
    setNodeProperties({ ...nodeProperties, [newPropKey.trim()]: newPropValue.trim() });
    setNewPropKey('');
    setNewPropValue('');
    setShowAddProp(false);
  };

  const removeProperty = (key: string) => {
    const next = { ...nodeProperties };
    delete next[key];
    setNodeProperties(next);
  };

  const updateProperty = (key: string, value: string) => {
    setNodeProperties({ ...nodeProperties, [key]: value });
  };

  const toggleRelationFilter = (key: TopologyRelationType) => {
    setRelationFilters((prev) => prev.map((r) => (r.key === key ? { ...r, active: !r.active } : r)));
  };

  const filteredRelations = useMemo(() => {
    const activeTypes = relationFilters.filter((r) => r.active).map((r) => r.key);
    return relations.filter((r) => activeTypes.includes(r.type as TopologyRelationType));
  }, [relations, relationFilters]);

  const childNodes = useMemo(
    () => scenes.filter((s) => (s as any).parentId === selectedNodeId),
    [scenes, selectedNodeId],
  );

  const parentNode = useMemo(() => {
    if (!selectedNode) return undefined;
    const pid = (selectedNode as any).parentId;
    return pid ? scenes.find((s) => s.id === pid) : undefined;
  }, [scenes, selectedNode]);

  const handleSave = async () => {
    if (!selectedNode || !currentUser) return;
    setIsSaving(true);
    clearValidation();
    const nodeToValidate = {
      ...selectedNode,
      name: nodeName,
      properties: { ...nodeProperties } as Record<string, string | number>,
    } as any;
    await validateAndSubmit(nodeToValidate, currentUser.id);
    const result = useVersionStore.getState().validationResult;
    if (result?.valid) {
      await saveScene({
        ...selectedNode,
        name: nodeName,
        properties: { ...nodeProperties } as Record<string, string | number>,
      });
    }
    setTimeout(() => setIsSaving(false), 500);
  };

  return (
    <AppLayout
      rightPanel={
        <PanelContainer
          title="节点属性"
          defaultWidth={380}
          headerExtra={
            selectedNode ? (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-mono font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {selectedNode.id}
              </span>
            ) : null
          }
        >
          {!selectedNode ? (
            <div className="flex h-full flex-col items-center justify-center p-8 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
                <Settings className="h-8 w-8 text-slate-400" />
              </div>
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">未选中节点</h3>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                在拓扑图或节点树中点击选择一个节点以查看和编辑属性
              </p>
            </div>
          ) : (
            <div className="flex flex-col">
              {validationResult && (
                <div
                  className={cn(
                    'mx-5 mt-5 rounded-xl border p-4',
                    validationResult.valid
                      ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-900/30 dark:bg-emerald-950/20'
                      : 'border-red-200 bg-red-50 dark:border-red-900/30 dark:bg-red-950/20',
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    {validationResult.valid ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className={cn(
                        'text-xs font-semibold',
                        validationResult.valid ? 'text-emerald-800 dark:text-emerald-300' : 'text-red-800 dark:text-red-300',
                      )}>
                        {validationResult.valid ? '校验通过' : '字段校验失败'}
                      </p>
                      {validationResult.missingFields.length > 0 && (
                        <ul className="mt-1 space-y-0.5">
                          {validationResult.missingFields.slice(0, 3).map((field) => (
                            <li key={field} className="text-[11px] text-red-700/80 dark:text-red-300/80">
                              · 缺少字段: {field}
                            </li>
                          ))}
                        </ul>
                      )}
                      {validationResult.conflict && (
                        <p className="mt-1 text-[11px] text-red-700/80 dark:text-red-300/80">
                          · 检测到编辑冲突
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-5 p-5">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    节点名称
                  </label>
                  <input
                    type="text"
                    value={nodeName}
                    onChange={(e) => setNodeName(e.target.value)}
                    className={cn(
                      'w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm font-medium outline-none transition-all dark:bg-slate-800 dark:text-white',
                      validationResult && !validationResult.valid
                        ? 'border-red-300 focus:border-red-500 focus:ring-4 focus:ring-red-500/10 dark:border-red-800'
                        : 'border-slate-200 focus:border-primary-400 focus:ring-4 focus:ring-primary-500/10 dark:border-slate-700 dark:focus:border-primary-500',
                    )}
                  />
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      类型
                    </span>
                    {(() => {
                      const t = NODE_TYPES.find((n) => n.key === selectedNode.type) || NODE_TYPES[0];
                      const Icon = t.icon;
                      return (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-[11px] font-bold"
                          style={{ backgroundColor: `${t.color}18`, color: t.color }}
                        >
                          <Icon className="h-3 w-3" />
                          {t.label}
                        </span>
                      );
                    })()}
                  </div>
                  <div className="flex-1" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 transition-colors hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-amber-500" />
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">已发布</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNodePublished(!nodePublished)}
                      className={cn(
                        'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none',
                        nodePublished ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600',
                      )}
                    >
                      <span
                        className={cn(
                          'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition-transform duration-200',
                          nodePublished ? 'translate-x-4' : 'translate-x-0',
                        )}
                      />
                    </button>
                  </label>
                  <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 transition-colors hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600">
                    <div className="flex items-center gap-2">
                      {nodeLocked ? (
                        <Lock className="h-4 w-4 text-rose-500" />
                      ) : (
                        <Unlock className="h-4 w-4 text-slate-400" />
                      )}
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">锁定</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNodeLocked(!nodeLocked)}
                      className={cn(
                        'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none',
                        nodeLocked ? 'bg-rose-500' : 'bg-slate-300 dark:bg-slate-600',
                      )}
                    >
                      <span
                        className={cn(
                          'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition-transform duration-200',
                          nodeLocked ? 'translate-x-4' : 'translate-x-0',
                        )}
                      />
                    </button>
                  </label>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      工业属性 Properties
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowAddProp(!showAddProp)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-primary-600 transition-colors hover:bg-primary-50 dark:text-primary-400 dark:hover:bg-primary-950/40"
                    >
                      <Plus className="h-3 w-3" /> 添加
                    </button>
                  </div>

                  {showAddProp && (
                    <div className="mb-3 rounded-xl border border-primary-200 bg-primary-50/60 p-3 dark:border-primary-900/30 dark:bg-primary-950/20">
                      <div className="flex flex-col gap-2">
                        <select
                          value={newPropKey}
                          onChange={(e) => setNewPropKey(e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          <option value="">选择预设属性...</option>
                          {PROPERTY_PRESETS.map((p) => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="或自定义属性名"
                          value={newPropKey}
                          onChange={(e) => setNewPropKey(e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                        <input
                          type="text"
                          placeholder="属性值"
                          value={newPropValue}
                          onChange={(e) => setNewPropValue(e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={addProperty}
                            className="flex-1 rounded-lg bg-primary-500 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-primary-600"
                          >
                            确认添加
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowAddProp(false)}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                          >
                            取消
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {Object.entries(nodeProperties).length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
                        暂无属性，点击上方"添加"按钮
                      </div>
                    ) : (
                      Object.entries(nodeProperties).map(([k, v]) => (
                        <div
                          key={k}
                          className="group flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 transition-all hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                              {k}
                            </span>
                            <input
                              type="text"
                              value={v}
                              onChange={(e) => updateProperty(k, e.target.value)}
                              className="min-w-0 flex-1 bg-transparent text-xs text-slate-700 outline-none dark:text-slate-200"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removeProperty(k)}
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 opacity-0 transition-all hover:bg-red-50 hover:text-red-500 group-hover:opacity-100 dark:hover:bg-red-950/40"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {(parentNode || childNodes.length > 0) && (
                  <div>
                    <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      关联节点
                    </label>
                    {parentNode && (
                      <div className="mb-2">
                        <div className="mb-1 text-[10px] font-semibold text-slate-400">父节点</div>
                        <button
                          type="button"
                          onClick={() => { setSelectedNodeId(parentNode.id); }}
                          className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-gradient-to-r from-slate-50 to-white px-3 py-2.5 transition-all hover:border-primary-200 hover:from-primary-50 dark:border-slate-700 dark:from-slate-800 dark:to-slate-800/50 dark:hover:border-primary-800"
                        >
                          <span className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                            <Boxes className="h-3.5 w-3.5 text-sky-500" />
                            {parentNode.name}
                          </span>
                          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                        </button>
                      </div>
                    )}
                    {childNodes.length > 0 && (
                      <div>
                        <div className="mb-1 text-[10px] font-semibold text-slate-400">子节点 ({childNodes.length})</div>
                        <div className="space-y-1.5">
                          {childNodes.map((c) => {
                            const t = NODE_TYPES.find((n) => n.key === c.type) || NODE_TYPES[0];
                            const Icon = t.icon;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => setSelectedNodeId(c.id)}
                                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 transition-all hover:border-primary-200 hover:bg-primary-50/50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-primary-800 dark:hover:bg-primary-950/20"
                              >
                                <span className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                                  <span style={{ color: t.color }}>
                                    <Icon className="h-3.5 w-3.5" />
                                  </span>
                                  {c.name}
                                </span>
                                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    操作日志
                  </label>
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-700 dark:bg-slate-800/30">
                    {MOCK_LOGS.map((log, idx) => (
                      <div key={log.id} className="flex gap-2.5">
                        <div className="relative pt-0.5">
                          <UserAvatar name={log.editorName} role={log.editorRole} size="sm" showTooltip={false} colorIndex={idx} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="font-semibold text-slate-700 dark:text-slate-200">{log.editorName}</span>
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-400">{log.time}</span>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                            {log.summary}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={!nodeName.trim() || isSaving}
                    className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl py-3 text-sm font-bold text-white shadow-lg shadow-primary-500/25 transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-primary-600 to-accent-500 transition-all group-hover:from-primary-500 group-hover:to-accent-400" />
                    <div className="relative flex items-center gap-2">
                      {isSaving ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      {isSaving ? '保存中...' : '保存修改'}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNodeDoubleClick(selectedNode)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 transition-all hover:border-cyan-300 hover:bg-cyan-50 hover:text-cyan-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-cyan-800 dark:hover:bg-cyan-950/30 dark:hover:text-cyan-400"
                  >
                    <BoxIcon className="h-4 w-4" />
                    在 3D 中打开
                  </button>
                </div>
              </div>
            </div>
          )}
        </PanelContainer>
      }
    >
      <div className="flex h-full w-full bg-gradient-to-br from-slate-100 via-slate-50 to-white p-4 md:p-6 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="flex w-full gap-4">
          <div className="shrink-0" style={{ width: 320 }}>
            <NodeTree
              nodes={scenes as any}
              selectedNodeId={selectedNodeId}
              onSelectNode={setSelectedNodeId}
              onNodeDoubleClick={handleNodeDoubleClick as any}
              onAddNode={handleAddNode as any}
              onDeleteNode={handleDeleteNode}
              onRenameNode={handleRenameNode}
            />
          </div>

          <div className="relative flex min-w-0 flex-1 flex-col">
            <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white/80 p-2.5 shadow-sm backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowNodeDropdown(!showNodeDropdown)}
                  onBlur={() => setTimeout(() => setShowNodeDropdown(false), 150)}
                  className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-600 to-accent-500 px-4 py-2 text-xs font-bold text-white shadow-md shadow-primary-500/20 transition-all hover:shadow-lg hover:shadow-primary-500/30"
                >
                  <Plus className="h-3.5 w-3.5" />
                  新增节点
                  <ChevronDown className="h-3.5 w-3.5 transition-transform group-hover:translate-y-0.5" />
                </button>
                {showNodeDropdown && (
                  <div className="absolute left-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-xl bg-white shadow-2xl ring-1 ring-slate-200 animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-150 dark:bg-slate-800 dark:ring-slate-700">
                    {NODE_TYPES.map((t) => {
                      const Icon = t.icon;
                      return (
                        <button
                          key={t.key}
                          type="button"
                          onMouseDown={(e) => { e.preventDefault(); handleAddNode(selectedNodeId, t.key); setShowNodeDropdown(false); }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700"
                          style={{ color: t.color }}
                        >
                          <Icon className="h-4 w-4" />
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => selectedNodeId && handleDeleteNode(selectedNodeId)}
                disabled={!selectedNodeId}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-all hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-slate-600 disabled:hover:border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-red-900 dark:hover:bg-red-950/30 dark:hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                删除选中
              </button>

              <div className="mx-1 h-6 w-px bg-slate-200 dark:bg-slate-700" />

              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-all hover:border-primary-200 hover:bg-primary-50 hover:text-primary-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-primary-800 dark:hover:bg-primary-950/30 dark:hover:text-primary-400"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                自动布局
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-all hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-cyan-800 dark:hover:bg-cyan-950/30 dark:hover:text-cyan-400"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                缩放适应
              </button>

              <div className="mx-1 h-6 w-px bg-slate-200 dark:bg-slate-700" />

              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-all hover:border-violet-200 hover:bg-violet-50 hover:text-violet-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-violet-800 dark:hover:bg-violet-950/30 dark:hover:text-violet-400"
              >
                <Download className="h-3.5 w-3.5" />
                导出 SVG
              </button>

              <div className="flex-1" />

              <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800/50">
                <Filter className="ml-1 h-3.5 w-3.5 text-slate-400" />
                {relationFilters.map((r) => (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => toggleRelationFilter(r.key)}
                    className={cn(
                      'rounded-lg px-2 py-1 text-[11px] font-semibold transition-all',
                      r.active
                        ? 'bg-white text-slate-700 shadow-sm dark:bg-slate-700 dark:text-slate-200'
                        : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300',
                    )}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative min-h-0 flex-1">
              <TopologyCanvas
                nodes={scenes as any}
                edges={filteredRelations as any}
                selectedNodeId={selectedNodeId}
                selectedEdgeId={selectedEdgeId}
                onSelectNode={setSelectedNodeId}
                onSelectEdge={setSelectedEdgeId}
                onNodeMove={handleNodeMove}
                onNodeDoubleClick={handleNodeDoubleClick as any}
                className="h-full w-full"
              />
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
