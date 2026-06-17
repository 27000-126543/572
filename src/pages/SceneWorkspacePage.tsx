import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  ArrowUpRight,
  Type,
  Square,
  Ruler,
  MessageSquare,
  Flag,
  Send,
  CheckCircle,
  Pencil,
  Trash2,
  ChevronDown,
  Filter,
  User,
  Clock,
  Lock,
  Box,
  Layers,
  AlertCircle,
  Sparkles,
  AtSign,
  Plus,
  Network,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { AppLayout } from '../components/layout/AppLayout';
import { PanelContainer } from '../components/layout/PanelContainer';
import SceneCanvas, { useSceneCanvas, MaterialPreset } from '../components/three/SceneCanvas';
import DemoModel from '../components/three/DemoModel';
import AnnotationMarker from '../components/three/AnnotationMarker';
import ViewportControls from '../components/three/ViewportControls';
import { UserAvatar } from '../components/common/UserAvatar';
import { StatusBadge } from '../components/common/StatusBadge';
import { useProjectStore } from '../store/useProjectStore';
import { useAnnotationStore } from '../store/useAnnotationStore';
import { useAuthStore } from '../store/useAuthStore';
import { formatRelativeTime } from '../utils/format';
import type { AnnotationType, AnnotationPriority } from '../types';

type StoreAnnotation = ReturnType<typeof useAnnotationStore.getState>['annotations'][string][number];
type StoreReply = StoreAnnotation['replies'][number];

const ANNOTATION_TYPES: { key: AnnotationType; label: string; icon: typeof ArrowUpRight; defaultColor: string }[] = [
  { key: 'arrow', label: '箭头', icon: ArrowUpRight, defaultColor: '#ef4444' },
  { key: 'text', label: '文字', icon: Type, defaultColor: '#06b6d4' },
  { key: 'area', label: '区域', icon: Square, defaultColor: '#eab308' },
  { key: 'dimension', label: '尺寸', icon: Ruler, defaultColor: '#8b5cf6' },
  { key: 'comment', label: '评论', icon: MessageSquare, defaultColor: '#a29bfe' },
];

const COLOR_PRESETS = ['#06b6d4', '#ef4444', '#eab308', '#a78bfa', '#10b981', '#f97316'];

const PRIORITY_OPTIONS: { key: AnnotationPriority | 'none'; label: string; color: string; bg: string }[] = [
  { key: 'low', label: '低', color: 'text-slate-500', bg: 'bg-slate-100 dark:bg-slate-700' },
  { key: 'medium', label: '中', color: 'text-amber-600', bg: 'bg-amber-100 dark:bg-amber-950/40' },
  { key: 'high', label: '高', color: 'text-orange-600', bg: 'bg-orange-100 dark:bg-orange-950/40' },
  { key: 'critical', label: '紧急', color: 'text-red-600', bg: 'bg-red-100 dark:bg-red-950/40' },
];

const PRIORITY_BAR: Record<string, string> = {
  low: 'bg-slate-300',
  medium: 'bg-amber-400',
  high: 'bg-orange-500',
  critical: 'bg-red-500',
};

const MATERIAL_OPTIONS: { key: MaterialPreset; label: string }[] = [
  { key: 'metallic', label: '金属材质' },
  { key: 'matte', label: '磨砂材质' },
  { key: 'transparent', label: '透明材质' },
  { key: 'wireframe', label: '线框模式' },
];

const ONLINE_USERS = [
  { id: '1', name: '张工程师', role: 'designer' as const, online: true, color: '#3b82f6', editing: true },
  { id: '2', name: '李设计师', role: 'designer' as const, online: true, color: '#8b5cf6', editing: false },
  { id: '3', name: '王审核员', role: 'reviewer' as const, online: true, color: '#10b981', editing: false },
  { id: '4', name: '赵管理员', role: 'admin' as const, online: false, color: '#f59e0b', editing: false },
];

const OPERATION_LOGS = [
  { user: '张工程师', action: '调整了尺寸参数', time: '10:24' },
  { user: '李设计师', action: '添加了标注 "表面粗糙度"', time: '10:20' },
  { user: '王审核员', action: '解决了批注 #23', time: '10:15' },
];

function AnnotationInputModal({
  open,
  type,
  color,
  onClose,
  onConfirm,
}: {
  open: boolean;
  type: AnnotationType;
  color: string;
  onClose: () => void;
  onConfirm: (content: string, priority: AnnotationPriority) => void;
}) {
  const [content, setContent] = useState('');
  const [priority, setPriority] = useState<AnnotationPriority>('medium');

  useEffect(() => {
    if (open) {
      setContent('');
      setPriority('medium');
    }
  }, [open]);

  if (!open) return null;

  const typeInfo = ANNOTATION_TYPES.find((t) => t.key === type)!;
  const Icon = typeInfo.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose} />
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl animate-in fade-in zoom-in-95 slide-in-from-bottom-4 duration-300 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${color}20`, color }}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">添加{typeInfo.label}标注</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">在此位置创建新的 3D 标注</p>
            </div>
          </div>
        </div>
        <div className="space-y-4 p-5">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">标注内容</label>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="请输入标注描述..."
              className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition-all placeholder:text-slate-400 focus:border-primary-400 focus:ring-4 focus:ring-primary-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-600 dark:text-slate-300">优先级</label>
            <div className="grid grid-cols-4 gap-2">
              {PRIORITY_OPTIONS.filter((p) => p.key !== 'none').map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPriority(opt.key as AnnotationPriority)}
                  className={cn(
                    'rounded-xl border-2 px-2 py-2 text-xs font-bold transition-all',
                    priority === opt.key
                      ? 'border-transparent text-white shadow-md'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-600',
                  )}
                  style={priority === opt.key ? { backgroundColor: opt.key === 'critical' ? '#ef4444' : opt.key === 'high' ? '#f97316' : opt.key === 'medium' ? '#eab308' : '#64748b' } : undefined}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-900/50">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-all hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            取消
          </button>
          <button
            type="button"
            onClick={() => { if (content.trim()) onConfirm(content.trim(), priority); }}
            disabled={!content.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary-600 to-accent-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-primary-500/25 transition-all disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            确认添加
          </button>
        </div>
      </div>
    </div>
  );
}

function AnnotationCard({
  annotation,
  onReply,
  onResolve,
  onEdit,
  onDelete,
  isAuthor,
  authorName,
  authorRole,
  authorColorIdx,
}: {
  annotation: StoreAnnotation;
  onReply: (id: string, content: string) => void;
  onResolve: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  isAuthor: boolean;
  authorName: string;
  authorRole: 'admin' | 'designer' | 'reviewer' | 'guest';
  authorColorIdx: number;
}) {
  const [showReplies, setShowReplies] = useState(true);
  const [replyInput, setReplyInput] = useState('');
  const [showActions, setShowActions] = useState(false);

  const priority = annotation.priority;
  const typeInfo = ANNOTATION_TYPES.find((t) => t.key === annotation.type) || ANNOTATION_TYPES[4];
  const TypeIcon = typeInfo.icon;

  const highlightMentions = (text: string) => {
    const parts = text.split(/(@\w+)/g);
    return parts.map((p, i) => {
      if (p.startsWith('@')) {
        return (
          <span key={i} className="rounded bg-primary-100 px-1 font-semibold text-primary-700 dark:bg-primary-950/60 dark:text-primary-300">
            {p}
          </span>
        );
      }
      return <span key={i}>{p}</span>;
    });
  };

  const submitReply = () => {
    if (!replyInput.trim()) return;
    onReply(annotation.id, replyInput.trim());
    setReplyInput('');
  };

  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-2xl border bg-white transition-all duration-200 hover:shadow-lg',
        annotation.resolved
          ? 'border-slate-200/60 opacity-80 dark:border-slate-800/60 dark:bg-slate-900/50'
          : 'border-slate-200 dark:border-slate-800 dark:bg-slate-900',
      )}
    >
      <div
        className={cn(
          'absolute left-0 top-0 h-full w-1',
          PRIORITY_BAR[priority] || 'bg-slate-300',
          priority === 'critical' && 'animate-pulse',
        )}
        style={priority === 'critical' ? { minWidth: 4 } : { minWidth: 3 }}
      />

      <div className="pl-4">
        <div className="flex items-start gap-3 p-4 pb-3">
          <UserAvatar name={authorName} role={authorRole} size="md" showTooltip colorIndex={authorColorIdx} />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{authorName}</span>
                  <span className="text-xs text-slate-400">·</span>
                  <span
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                    style={{ backgroundColor: `${typeInfo.defaultColor}18`, color: typeInfo.defaultColor }}
                  >
                    <TypeIcon className="h-3 w-3" />
                    {typeInfo.label}
                  </span>
                  <span
                    className={cn(
                      'ml-1 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold',
                      PRIORITY_OPTIONS.find((p) => p.key === priority)?.bg,
                      PRIORITY_OPTIONS.find((p) => p.key === priority)?.color,
                    )}
                  >
                    <Flag className="h-2.5 w-2.5" />
                    {PRIORITY_OPTIONS.find((p) => p.key === priority)?.label}
                  </span>
                  {annotation.resolved && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                      <CheckCircle className="h-2.5 w-2.5" />
                      已解决
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Clock className="h-3 w-3" />
                  {formatRelativeTime(annotation.createdAt)}
                </div>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowActions(!showActions)}
                  onBlur={() => setTimeout(() => setShowActions(false), 150)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-all hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                {showActions && isAuthor && (
                  <div className="absolute right-0 top-8 z-50 w-28 overflow-hidden rounded-xl bg-white shadow-xl ring-1 ring-slate-200 animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-150 dark:bg-slate-800 dark:ring-slate-700">
                    <button
                      type="button"
                      onMouseDown={() => { onEdit(annotation.id); setShowActions(false); }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-xs text-slate-600 transition-colors hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <Pencil className="h-3.5 w-3.5" /> 编辑
                    </button>
                    <div className="h-px bg-slate-100 dark:bg-slate-700" />
                    <button
                      type="button"
                      onMouseDown={() => { onDelete(annotation.id); setShowActions(false); }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-xs text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> 删除
                    </button>
                  </div>
                )}
              </div>
            </div>

            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {highlightMentions(annotation.content)}
            </p>
          </div>
        </div>

        {!annotation.resolved && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2.5 dark:border-slate-800/60">
            <button
              type="button"
              onClick={() => setShowReplies(!showReplies)}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 transition-colors hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              {annotation.replies.length} 条讨论
              {showReplies ? (
                <ChevronDown className="h-3 w-3" />
              ) : (
                <ChevronRight className="h-3 w-3" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onResolve(annotation.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 transition-all hover:bg-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
            >
              <CheckCircle className="h-3 w-3" />
              标记已解决
            </button>
          </div>
        )}

        {showReplies && annotation.replies.length > 0 && (
          <div className="border-t border-slate-100 bg-slate-50/50 p-4 space-y-3 dark:border-slate-800/60 dark:bg-slate-900/30">
            {annotation.replies.map((r, ridx) => {
              const userName = ridx % 3 === 0 ? '李设计师' : ridx % 3 === 1 ? '张工程师' : '王审核员';
              const userRole: 'admin' | 'designer' | 'reviewer' | 'guest' = ridx % 3 === 2 ? 'reviewer' : 'designer';
              return (
                <div key={r.id} className="flex gap-2.5">
                  <UserAvatar name={userName} role={userRole} size="sm" showTooltip colorIndex={ridx} />
                  <div className="min-w-0 flex-1 rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700/50">
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] font-bold text-slate-700 dark:text-slate-200">{userName}</span>
                      <span className="text-[10px] text-slate-400">{formatRelativeTime(r.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-[12px] leading-relaxed text-slate-600 dark:text-slate-300">
                      {highlightMentions(r.content)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!annotation.resolved && (
          <div className="flex items-center gap-2 border-t border-slate-100 p-3 dark:border-slate-800/60">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-primary-300 focus-within:ring-4 focus-within:ring-primary-500/10 dark:border-slate-700 dark:bg-slate-800 dark:focus-within:border-primary-600">
              <AtSign className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <input
                type="text"
                value={replyInput}
                onChange={(e) => setReplyInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') submitReply(); }}
                placeholder="回复，使用 @提及成员..."
                className="min-w-0 flex-1 bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400 dark:text-slate-200"
              />
            </div>
            <button
              type="button"
              onClick={submitReply}
              disabled={!replyInput.trim()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-primary-600 to-accent-500 text-white shadow-md transition-all disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function SceneCanvasContent({
  sceneId,
  annotations,
  annotationTool,
  annotationColor,
  onMarkerClick,
  onCanvasClick,
}: {
  sceneId: string;
  annotations: StoreAnnotation[];
  annotationTool: AnnotationType | null;
  annotationColor: string;
  onMarkerClick: (id: string) => void;
  onCanvasClick: () => void;
}) {
  const { selectedId, setSelectedId, materialPreset } = useSceneCanvas();

  return (
    <>
      <DemoModel
        id="main-model"
        selected={selectedId === 'main-model'}
        onSelect={setSelectedId}
        materialPreset={materialPreset}
      />
      {annotations.map((a, idx) => (
        <AnnotationMarker
          key={a.id}
          id={a.id}
          position={[
            a.position?.x ?? (Math.sin(idx * 1.7) * 2),
            a.position?.y ?? (1.5 + Math.cos(idx * 2.1) * 1.5),
            a.position?.z ?? (Math.cos(idx * 1.3) * 2),
          ]}
          type={a.type}
          color={annotationColor}
          content={a.content}
          onClick={onMarkerClick}
          selected={false}
        />
      ))}
      <ViewportControls />
    </>
  );
}

export default function SceneWorkspacePage() {
  const { projectId = '', sceneId = '' } = useParams<{ projectId: string; sceneId: string }>();
  const navigate = useNavigate();

  const { selectProject, fetchScenes, scenes, currentProject } = useProjectStore();
  const { fetchByScene, annotations, createAnnotation, resolveAnnotation, updateAnnotation, deleteAnnotation, addReply } = useAnnotationStore();
  const { currentUser } = useAuthStore();

  const [annotationTool, setAnnotationTool] = useState<AnnotationType | null>(null);
  const [selectedColor, setSelectedColor] = useState(COLOR_PRESETS[0]);
  const [selectedPriority, setSelectedPriority] = useState<AnnotationPriority>('medium');
  const [material, setMaterial] = useState<MaterialPreset>('metallic');
  const [filterStatus, setFilterStatus] = useState<'all' | 'open' | 'resolved'>('all');
  const [filterPriority, setFilterPriority] = useState<AnnotationPriority | 'all'>('all');
  const [filterAuthor, setFilterAuthor] = useState<string>('all');
  const [showAnnotationModal, setShowAnnotationModal] = useState(false);
  const [quickReply, setQuickReply] = useState('');
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);

  useEffect(() => {
    if (projectId) {
      selectProject(projectId);
      fetchScenes(projectId);
    }
    if (sceneId) {
      fetchByScene(sceneId);
    }
  }, [projectId, sceneId, selectProject, fetchScenes, fetchByScene]);

  const currentScene = useMemo(() => scenes.find((s) => s.id === sceneId), [scenes, sceneId]);
  const sceneAnnotations = annotations[sceneId] || [];

  const filteredAnnotations = useMemo(() => {
    return sceneAnnotations.filter((a) => {
      if (filterStatus === 'open' && a.resolved) return false;
      if (filterStatus === 'resolved' && !a.resolved) return false;
      if (filterPriority !== 'all' && a.priority !== filterPriority) return false;
      if (filterAuthor !== 'all' && a.authorId !== filterAuthor) return false;
      return true;
    });
  }, [sceneAnnotations, filterStatus, filterPriority, filterAuthor]);

  const handleCanvasPointerMissed = useCallback(() => {
    if (annotationTool) {
      setShowAnnotationModal(true);
    }
  }, [annotationTool]);

  const confirmCreateAnnotation = (content: string, priority: AnnotationPriority) => {
    if (!currentUser) return;
    createAnnotation({
      sceneId,
      content,
      type: annotationTool || 'comment',
      priority,
      authorId: currentUser.id,
      position: { x: Math.random() * 4 - 2, y: 1.5 + Math.random() * 2, z: Math.random() * 4 - 2 },
      color: selectedColor,
    });
    setShowAnnotationModal(false);
    setAnnotationTool(null);
  };

  const handleResolve = (id: string) => {
    if (currentUser) resolveAnnotation(id, currentUser.id);
  };

  const handleReply = (id: string, content: string) => {
    if (currentUser) addReply(id, { authorId: currentUser.id, content });
  };

  const handleQuickCreate = () => {
    if (!quickReply.trim() || !currentUser) return;
    createAnnotation({
      sceneId,
      content: quickReply.trim(),
      type: 'comment',
      priority: selectedPriority,
      authorId: currentUser.id,
      position: { x: 0, y: 2, z: 0 },
      color: selectedColor,
    });
    setQuickReply('');
  };

  const editorUser = ONLINE_USERS.find((u) => u.editing);

  return (
    <AppLayout>
      <div className="flex h-full w-full overflow-hidden bg-slate-100 dark:bg-slate-950">
        <div
          className="shrink-0 overflow-hidden border-r border-slate-200 backdrop-blur-xl dark:border-slate-800"
          style={{
            width: 300,
            background: 'linear-gradient(180deg, rgba(255,255,255,0.7) 0%, rgba(255,255,255,0.5) 100%)',
          }}
        >
          <div className="flex h-full flex-col" style={{ background: 'var(--tw-dark, linear-gradient(180deg, rgba(15,23,42,0.6) 0%, rgba(15,23,42,0.8) 100%))' }}>
            <div className="border-b border-slate-200 p-5 dark:border-slate-800">
              <div className="mb-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <button
                  type="button"
                  onClick={() => navigate(`/project/${projectId}/topology`)}
                  className="inline-flex items-center gap-1 hover:text-primary-600 dark:hover:text-primary-400"
                >
                  <Network className="h-3.5 w-3.5" /> 拓扑
                </button>
                <ChevronRight className="h-3.5 w-3.5" />
                <span className="truncate">3D 视口</span>
              </div>
              <h2 className="truncate text-lg font-extrabold text-slate-900 dark:text-white">
                {currentScene?.name || '场景加载中...'}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-950/40 dark:text-sky-400">
                  <Layers className="h-3 w-3" />
                  装配场景
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 font-mono text-[10px] font-bold text-violet-700 dark:bg-violet-950/40 dark:text-violet-400">
                  v2.4.1
                </span>
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  材质预设
                </label>
                <select
                  value={material}
                  onChange={(e) => setMaterial(e.target.value as MaterialPreset)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none transition-all focus:border-primary-400 focus:ring-4 focus:ring-primary-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-primary-500"
                >
                  {MATERIAL_OPTIONS.map((m) => (
                    <option key={m.key} value={m.key}>{m.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="border-b border-slate-200 p-5 dark:border-slate-800">
              <div className="mb-3 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                标注工具栏
              </div>

              <div className="mb-3">
                <div className="mb-1.5 text-[10px] text-slate-400">标注类型</div>
                <div className="grid grid-cols-5 gap-1.5">
                  {ANNOTATION_TYPES.map((t) => {
                    const Icon = t.icon;
                    const active = annotationTool === t.key;
                    return (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => { setAnnotationTool(active ? null : t.key); setSelectedColor(t.defaultColor); }}
                        className={cn(
                          'group relative flex flex-col items-center gap-1 rounded-xl border py-2.5 transition-all duration-200',
                          active
                            ? 'border-transparent text-white shadow-md'
                            : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-slate-600',
                        )}
                        style={active ? { backgroundColor: t.defaultColor, boxShadow: `0 4px 14px ${t.defaultColor}40` } : undefined}
                        title={t.label}
                      >
                        <Icon className="h-4 w-4" strokeWidth={active ? 2.5 : 2} />
                        <span className={cn('text-[9px] font-bold', active ? 'text-white' : 'text-slate-500 dark:text-slate-400')}>
                          {t.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mb-3">
                <div className="mb-1.5 text-[10px] text-slate-400">颜色预设</div>
                <div className="flex items-center gap-2">
                  {COLOR_PRESETS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSelectedColor(c)}
                      className={cn(
                        'relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-all duration-200 hover:scale-110',
                        selectedColor === c ? 'ring-2 ring-offset-2 dark:ring-offset-slate-900' : '',
                      )}
                      style={{ backgroundColor: c, boxShadow: selectedColor === c ? `0 0 0 2px ${c}` : undefined }}
                    >
                      {selectedColor === c && <div className="h-2.5 w-2.5 rounded-full bg-white/90" />}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[10px] text-slate-400">优先级</div>
                <select
                  value={selectedPriority}
                  onChange={(e) => setSelectedPriority(e.target.value as AnnotationPriority)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {PRIORITY_OPTIONS.filter((p) => p.key !== 'none').map((p) => (
                    <option key={p.key} value={p.key}>{p.label}优先级</option>
                  ))}
                </select>
              </div>

              {annotationTool && (
                <div className="mt-3 rounded-xl border border-cyan-200 bg-cyan-50 p-2.5 text-[11px] text-cyan-700 dark:border-cyan-900/40 dark:bg-cyan-950/20 dark:text-cyan-400">
                  💡 在 3D 视口空白处点击以添加标注
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  场景节点
                </span>
                <span className="rounded-md bg-slate-100 px-1.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {scenes.length}
                </span>
              </div>
              <div className="space-y-1.5">
                {scenes.map((s, idx) => {
                  const active = s.id === sceneId;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => navigate(`/project/${projectId}/scene/${s.id}`)}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all duration-200',
                        active
                          ? 'border-transparent bg-gradient-to-r from-primary-500/10 to-accent-500/10 text-primary-700 shadow-sm ring-1 ring-primary-500/30 dark:text-primary-300'
                          : 'border-transparent text-slate-600 hover:border-slate-200 hover:bg-white dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800',
                      )}
                    >
                      <div
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: active ? 'rgba(59, 130, 246, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                          color: active ? '#3b82f6' : '#94a3b8',
                        }}
                      >
                        <Box className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className={cn('truncate text-xs font-semibold', active ? 'text-primary-700 dark:text-primary-300' : 'text-slate-700 dark:text-slate-200')}>
                          {s.name}
                        </div>
                        <div className="truncate text-[10px] text-slate-400">#{s.type} · 场景{idx + 1}</div>
                      </div>
                      {active && <div className="h-2 w-2 shrink-0 rounded-full bg-primary-500" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="relative min-w-0 flex-1">
          <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-3">
            <div className="flex items-center gap-3 rounded-xl border border-white/20 bg-white/70 px-4 py-2 shadow-sm backdrop-blur-xl dark:border-slate-700/50 dark:bg-slate-900/70">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <button onClick={() => navigate('/dashboard')} className="hover:text-primary-600 dark:hover:text-primary-400">项目</button>
                <ChevronRight className="h-3.5 w-3.5" />
                <button onClick={() => navigate(`/project/${projectId}/topology`)} className="truncate max-w-[120px] hover:text-primary-600 dark:hover:text-primary-400">
                  {currentProject?.name || '项目'}
                </button>
                <ChevronRight className="h-3.5 w-3.5" />
                <span className="font-semibold text-slate-700 dark:text-slate-200">{currentScene?.name || '场景'}</span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 font-mono text-[10px] font-bold text-violet-700 dark:bg-violet-950/40 dark:text-violet-400">
                快照 v2.4.1
              </span>
              <span className="ml-1 inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-500 opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-500" />
                </span>
                编辑中
              </span>
            </div>
          </div>

          <SceneCanvas>
            <SceneCanvasContent
              sceneId={sceneId}
              annotations={sceneAnnotations}
              annotationTool={annotationTool}
              annotationColor={selectedColor}
              onMarkerClick={setSelectedAnnotationId}
              onCanvasClick={handleCanvasPointerMissed}
            />
          </SceneCanvas>

          <div className="absolute inset-x-0 bottom-0 z-20 border-t border-white/20 bg-gradient-to-r from-white/80 via-white/70 to-white/80 backdrop-blur-xl dark:border-slate-700/40 dark:from-slate-900/80 dark:via-slate-900/70 dark:to-slate-900/80">
            <div className="flex items-center gap-4 px-5 py-3">
              <div className="flex items-center">
                <div className="flex -space-x-2">
                  {ONLINE_USERS.map((u, idx) => (
                    <div
                      key={u.id}
                      className="relative rounded-full"
                      style={{
                        boxShadow: `0 0 0 2px ${u.online ? u.color : '#64748b'}`,
                      }}
                    >
                      <UserAvatar name={u.name} role={u.role} size="md" showTooltip online={u.online} colorIndex={idx} />
                    </div>
                  ))}
                </div>
                <span className="ml-4 text-[11px] text-slate-500 dark:text-slate-400">
                  {ONLINE_USERS.filter((u) => u.online).length}/{ONLINE_USERS.length} 在线
                </span>
              </div>

              <div className="mx-4 h-6 w-px bg-slate-200 dark:bg-slate-700" />

              <div className="min-w-0 flex-1 overflow-hidden">
                <div className="flex items-center gap-2">
                  <div className="animate-in slide-in-from-left-2 duration-500 min-w-0 flex-1 overflow-hidden">
                    <div className="flex gap-4 overflow-x-auto whitespace-nowrap pb-0.5">
                      {OPERATION_LOGS.map((log, idx) => (
                        <div
                          key={idx}
                          className="flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-[11px] text-slate-600 dark:bg-slate-800/70 dark:text-slate-300"
                        >
                          <span className="font-bold text-primary-600 dark:text-primary-400">{log.user}</span>
                          <span className="text-slate-400">{log.action}</span>
                          <span className="text-[10px] text-slate-400">· {log.time}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {editorUser && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-400">
                  <Lock className="h-3.5 w-3.5" />
                  {editorUser.name} 正在编辑此模型
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          className="shrink-0"
          style={{ width: 400 }}
        >
          <PanelContainer
            title="批注讨论"
            defaultWidth={400}
            headerExtra={
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {sceneAnnotations.length}
              </span>
            }
          >
            <div className="sticky top-0 z-10 border-b border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                {(['all', 'open', 'resolved'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setFilterStatus(s)}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-[11px] font-bold transition-all',
                      filterStatus === s
                        ? 'bg-white text-primary-600 shadow-sm dark:bg-slate-700 dark:text-primary-400'
                        : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200',
                    )}
                  >
                    {s === 'all' ? '全部' : s === 'open' ? '待处理' : '已解决'}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <div className="relative">
                  <select
                    value={filterPriority}
                    onChange={(e) => setFilterPriority(e.target.value as any)}
                    className="appearance-none rounded-xl border border-slate-200 bg-white pl-7 pr-7 py-1.5 text-[11px] font-semibold text-slate-600 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <option value="all">全部优先级</option>
                    {PRIORITY_OPTIONS.filter((p) => p.key !== 'none').map((p) => (
                      <option key={p.key} value={p.key}>{p.label}优先级</option>
                    ))}
                  </select>
                  <Filter className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>

                <div className="relative">
                  <select
                    value={filterAuthor}
                    onChange={(e) => setFilterAuthor(e.target.value)}
                    className="appearance-none rounded-xl border border-slate-200 bg-white pl-7 pr-7 py-1.5 text-[11px] font-semibold text-slate-600 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <option value="all">全部作者</option>
                    {ONLINE_USERS.slice(0, 4).map((u) => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                  <User className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>
              </div>
            </div>

            <div className="space-y-3 p-4">
              {filteredAnnotations.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 py-12 text-center dark:border-slate-800">
                  <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
                    <AlertCircle className="h-7 w-7 text-slate-400" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-600 dark:text-slate-300">暂无批注</h3>
                  <p className="mt-1 text-xs text-slate-400">选择左侧工具在视口中添加</p>
                </div>
              ) : (
                filteredAnnotations.map((a, idx) => (
                  <AnnotationCard
                    key={a.id}
                    annotation={a}
                    onReply={handleReply}
                    onResolve={handleResolve}
                    onEdit={() => {}}
                    onDelete={deleteAnnotation}
                    isAuthor={a.authorId === currentUser?.id}
                    authorName={ONLINE_USERS[idx % ONLINE_USERS.length]?.name || '用户'}
                    authorRole={ONLINE_USERS[idx % ONLINE_USERS.length]?.role || 'guest'}
                    authorColorIdx={idx}
                  />
                ))
              )}
            </div>

            <div className="sticky bottom-0 border-t border-slate-200 bg-gradient-to-b from-white/80 to-white p-4 backdrop-blur-xl dark:border-slate-800 dark:from-slate-900/80 dark:to-slate-900">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-primary-300 focus-within:ring-4 focus-within:ring-primary-500/10 dark:border-slate-700 dark:bg-slate-800 dark:focus-within:border-primary-600">
                    <MessageSquare className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <input
                      type="text"
                      value={quickReply}
                      onChange={(e) => setQuickReply(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleQuickCreate(); }}
                      placeholder="快速添加批注..."
                      className="min-w-0 flex-1 bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400 dark:text-slate-200"
                    />
                    <div className="flex items-center gap-1">
                      {COLOR_PRESETS.slice(0, 3).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setSelectedColor(c)}
                          className={cn(
                            'h-3.5 w-3.5 rounded-full transition-all',
                            selectedColor === c ? 'ring-2 ring-offset-2 ring-slate-200 dark:ring-offset-slate-800' : '',
                          )}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleQuickCreate}
                    disabled={!quickReply.trim()}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-primary-600 to-accent-500 text-white shadow-md transition-all hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1 text-[10px] text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                  <AtSign className="h-3 w-3" />
                  输入 @ 提及团队成员，按 Enter 快速发送
                </div>
              </div>
            </div>
          </PanelContainer>
        </div>
      </div>

      <AnnotationInputModal
        open={showAnnotationModal}
        type={annotationTool || 'comment'}
        color={selectedColor}
        onClose={() => { setShowAnnotationModal(false); setAnnotationTool(null); }}
        onConfirm={confirmCreateAnnotation}
      />
    </AppLayout>
  );
}
