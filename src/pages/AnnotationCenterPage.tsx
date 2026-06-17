import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Search,
  Filter,
  ChevronDown,
  ChevronRight,
  ArrowUpDown,
  MessageSquare,
  MessageCircle,
  AlertCircle,
  CheckCircle2,
  User,
  MapPin,
  Eye,
  Share2,
  Download,
  Clock,
  Layers,
  X,
  Send,
  Plus,
  Check,
  Box,
  Sparkles,
  LayoutGrid,
  LayoutList,
} from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { PanelContainer } from '../components/layout/PanelContainer';
import { UserAvatar } from '../components/common/UserAvatar';
import { RoleBadge } from '../components/common/RoleBadge';
import { useAuthStore } from '../store/useAuthStore';
import { useProjectStore } from '../store/useProjectStore';
import { useAnnotationStore } from '../store/useAnnotationStore';
import { cn } from '../lib/utils';
import { formatDate, formatRelativeTime } from '../utils/format';
import type { AnnotationPriority, AnnotationType, Annotation3D } from '../types';

type ViewMode = 'list' | 'kanban';
type StatusFilter = 'all' | 'open' | 'resolved';
type SortBy = 'createdAt' | 'priority' | 'author';

interface AnnotationItem {
  id: string;
  sceneId: string;
  sceneName: string;
  nodeId?: string;
  authorId: string;
  authorName: string;
  authorRole: any;
  content: string;
  type: AnnotationType;
  priority: AnnotationPriority;
  status: 'open' | 'resolved';
  resolvedBy?: string;
  resolvedByName?: string;
  resolvedAt?: string;
  createdAt: string;
  position?: { x: number; y: number; z: number };
  color: string;
  replyCount: number;
  replies: Array<{ id: string; authorName: string; content: string; createdAt: string }>;
  tags: string[];
  assigneeId?: string;
  assigneeName?: string;
}

const PRIORITY_CONFIG: Record<AnnotationPriority, { label: string; color: string; bg: string; border: string; text: string; bar: string }> = {
  critical: { label: '紧急', color: 'text-rose-400', bg: 'bg-rose-500/15', border: 'border-rose-500/30', text: 'bg-rose-500', bar: 'bg-rose-500' },
  high: { label: '高', color: 'text-orange-400', bg: 'bg-orange-500/15', border: 'border-orange-500/30', text: 'bg-orange-500', bar: 'bg-orange-500' },
  medium: { label: '中', color: 'text-amber-400', bg: 'bg-amber-500/15', border: 'border-amber-500/30', text: 'bg-amber-500', bar: 'bg-amber-500' },
  low: { label: '低', color: 'text-emerald-400', bg: 'bg-emerald-500/15', border: 'border-emerald-500/30', text: 'bg-emerald-500', bar: 'bg-emerald-500' },
};

const TYPE_CONFIG: Record<AnnotationType, { label: string; icon: any; color: string }> = {
  arrow: { label: '箭头标注', icon: ArrowUpDown, color: 'text-blue-400' },
  text: { label: '文字标注', icon: MessageSquare, color: 'text-violet-400' },
  area: { label: '区域标注', icon: Layers, color: 'text-accent-400' },
  dimension: { label: '尺寸标注', icon: Box, color: 'text-indigo-400' },
  comment: { label: '评论', icon: MessageCircle, color: 'text-slate-400' },
};

const SCENES = [
  { id: 's1', name: '主装配场景 - 发动机舱' },
  { id: 's2', name: '子场景A - 变速箱组件' },
  { id: 's3', name: '子场景B - 冷却系统' },
  { id: 's4', name: '参考场景 - 整车布局' },
];

const PRIORITY_ORDER: AnnotationPriority[] = ['critical', 'high', 'medium', 'low'];

const MOCK_AUTH_FALLBACK = [
  { id: '1', name: '张三', role: 'admin' as const, email: 'zhangsan@example.com', avatar: '', color: '', online: false, lastActive: new Date() },
  { id: '2', name: '李四', role: 'designer' as const, email: 'lisi@example.com', avatar: '', color: '', online: false, lastActive: new Date() },
  { id: '3', name: '王五', role: 'reviewer' as const, email: 'wangwu@example.com', avatar: '', color: '', online: false, lastActive: new Date() },
  { id: '4', name: '赵六', role: 'reviewer' as const, email: 'zhaoliu@example.com', avatar: '', color: '', online: false, lastActive: new Date() },
  { id: '5', name: '孙七', role: 'guest' as const, email: 'sunqi@example.com', avatar: '', color: '', online: false, lastActive: new Date() },
];

const MOCK_SCENE_FALLBACK = [
  { id: 's1', name: '主装配场景 - 发动机舱', projectId: 'p1', type: 'assembly' as const, parentId: null, childIds: [], position: { x: 0, y: 0 }, properties: {}, lastEditorId: null, lastEditTime: null, isLocked: false, lockedBy: null, published: true },
  { id: 's2', name: '子场景A - 变速箱组件', projectId: 'p1', type: 'part' as const, parentId: null, childIds: [], position: { x: 0, y: 0 }, properties: {}, lastEditorId: null, lastEditTime: null, isLocked: false, lockedBy: null, published: true },
];

const MOCK_ANNOTATIONS: AnnotationItem[] = [
  {
    id: 'a1', sceneId: 's1', sceneName: '主装配场景 - 发动机舱', nodeId: 'n1',
    authorId: '2', authorName: '李四', authorRole: 'designer',
    content: '这里的螺栓位置需要调整，建议向上偏移 5mm 以避免与相邻管线干涉。当前设计在高温工况下可能存在应力集中风险。',
    type: 'dimension', priority: 'critical', status: 'open',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    position: { x: 120.5, y: 85.3, z: 42.1 },
    color: '#f43f5e', replyCount: 3,
    replies: [
      { id: 'r1', authorName: '张三', content: '同意，已经和结构工程师确认过调整方案', createdAt: new Date(Date.now() - 3000000).toISOString() },
      { id: 'r2', authorName: '王五', content: '等一下，我需要检查一下图纸上的公差要求', createdAt: new Date(Date.now() - 2400000).toISOString() },
      { id: 'r3', authorName: '李四', content: '@王五 好的，等你消息，最好今天能定下来', createdAt: new Date(Date.now() - 1800000).toISOString() },
    ],
    tags: ['主装配场景', '尺寸标注'], assigneeId: '3', assigneeName: '王五',
  },
  {
    id: 'a2', sceneId: 's1', sceneName: '主装配场景 - 发动机舱',
    authorId: '1', authorName: '张三', authorRole: 'admin',
    content: '发动机支架表面纹理需要重新映射，当前贴图坐标有拉伸现象。',
    type: 'area', priority: 'high', status: 'open',
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    position: { x: 65.2, y: 110.8, z: 30.5 },
    color: '#f97316', replyCount: 1,
    replies: [
      { id: 'r1', authorName: '李四', content: '已修复，请检查', createdAt: new Date(Date.now() - 5400000).toISOString() },
    ],
    tags: ['主装配场景', '区域标注'],
  },
  {
    id: 'a3', sceneId: 's2', sceneName: '子场景A - 变速箱组件',
    authorId: '4', authorName: '赵六', authorRole: 'reviewer',
    content: '齿轮啮合间隙在公差范围内，建议通过审核。',
    type: 'comment', priority: 'medium', status: 'resolved',
    resolvedBy: '1', resolvedByName: '张三', resolvedAt: new Date(Date.now() - 1800000).toISOString(),
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    color: '#eab308', replyCount: 0, replies: [],
    tags: ['变速箱组件', '评论'],
  },
  {
    id: 'a4', sceneId: 's2', sceneName: '子场景A - 变速箱组件', nodeId: 'n4',
    authorId: '3', authorName: '王五', authorRole: 'designer',
    content: '传动轴与轴承的配合标注缺少方向箭头，需要补充标注说明。',
    type: 'arrow', priority: 'high', status: 'open',
    createdAt: new Date(Date.now() - 172800000).toISOString(),
    position: { x: 45.0, y: 60.2, z: 88.9 },
    color: '#f97316', replyCount: 2,
    replies: [
      { id: 'r1', authorName: '赵六', content: '收到，今天处理', createdAt: new Date(Date.now() - 160000000).toISOString() },
      { id: 'r2', authorName: '张三', content: '辛苦，记得同步到最新版本', createdAt: new Date(Date.now() - 150000000).toISOString() },
    ],
    tags: ['变速箱组件', '箭头标注'],
  },
  {
    id: 'a5', sceneId: 's3', sceneName: '子场景B - 冷却系统',
    authorId: '4', authorName: '赵六', authorRole: 'reviewer',
    content: '水泵进出口方向建议修改文字说明，目前标注容易产生歧义。',
    type: 'text', priority: 'low', status: 'resolved',
    resolvedBy: '2', resolvedByName: '李四', resolvedAt: new Date(Date.now() - 259200000).toISOString(),
    createdAt: new Date(Date.now() - 345600000).toISOString(),
    color: '#10b981', replyCount: 1,
    replies: [
      { id: 'r1', authorName: '李四', content: '已修改为标准流向标注', createdAt: new Date(Date.now() - 259200000).toISOString() },
    ],
    tags: ['冷却系统', '文字标注'],
  },
  {
    id: 'a6', sceneId: 's1', sceneName: '主装配场景 - 发动机舱', nodeId: 'n7',
    authorId: '2', authorName: '李四', authorRole: 'designer',
    content: '新增的线束固定支架位置需要审核，已完成结构强度仿真。',
    type: 'area', priority: 'medium', status: 'open',
    createdAt: new Date(Date.now() - 432000000).toISOString(),
    position: { x: 200.3, y: 45.7, z: 66.2 },
    color: '#eab308', replyCount: 0, replies: [],
    tags: ['主装配场景', '区域标注'], assigneeId: '1', assigneeName: '张三',
  },
  {
    id: 'a7', sceneId: 's4', sceneName: '参考场景 - 整车布局',
    authorId: '1', authorName: '张三', authorRole: 'admin',
    content: '整车装配完成度确认，可以进行下一轮评审。',
    type: 'comment', priority: 'low', status: 'open',
    createdAt: new Date(Date.now() - 518400000).toISOString(),
    color: '#10b981', replyCount: 0, replies: [],
    tags: ['整车布局', '评论'],
  },
];

const MEMBERS = [
  { id: '1', name: '张三', role: 'admin' },
  { id: '2', name: '李四', role: 'designer' },
  { id: '3', name: '王五', role: 'designer' },
  { id: '4', name: '赵六', role: 'reviewer' },
  { id: '5', name: '孙七', role: 'reviewer' },
];

export default function AnnotationCenterPage() {
  const { projectId = 'p1' } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const users = useAuthStore(s => s.users);
  const fetchUsers = useAuthStore(s => s.fetchUsers);
  const currentUser = useAuthStore(s => s.currentUser);

  const currentProject = useProjectStore(s => s.currentProject);
  const fetchProjects = useProjectStore(s => s.fetchProjects);
  const projects = useProjectStore(s => s.projects);
  const selectProject = useProjectStore(s => s.selectProject);
  const scenes = useProjectStore(s => s.scenes);

  const storeAnnotations = useAnnotationStore(s => s.annotations);
  const { fetchByProject, resolveAnnotation, unresolveAnnotation, addReply, deleteAnnotation } = useAnnotationStore();

  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [sceneFilter, setSceneFilter] = useState<string>('all');
  const [authorFilter, setAuthorFilter] = useState<string[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<AnnotationPriority[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortBy>('createdAt');

  const [showAuthorDropdown, setShowAuthorDropdown] = useState(false);
  const [showSceneDropdown, setShowSceneDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);

  const [replyText, setReplyText] = useState('');
  const [showAssigneeDropdown, setShowAssigneeDropdown] = useState(false);

  const a3dToItem = (a: Annotation3D, allScenes: typeof scenes, allUsers: typeof users): AnnotationItem => {
    const scene = allScenes.find(s => s.id === a.sceneId);
    const author = allUsers.find(u => u.id === a.authorId);
    const resolver = a.resolvedBy ? allUsers.find(u => u.id === a.resolvedBy) : undefined;
    return {
      id: a.id,
      sceneId: a.sceneId,
      sceneName: scene?.name || a.sceneId,
      authorId: a.authorId,
      authorName: author?.name || `用户${a.authorId}`,
      authorRole: author?.role || 'guest',
      content: a.content,
      type: a.type,
      priority: a.priority,
      status: a.resolved ? 'resolved' : 'open',
      resolvedBy: a.resolvedBy,
      resolvedByName: resolver?.name,
      resolvedAt: a.resolved ? new Date().toISOString() : undefined,
      createdAt: a.createdAt instanceof Date ? a.createdAt.toISOString() : String(a.createdAt),
      position: a.position,
      color: a.color,
      replyCount: a.replies.length,
      replies: a.replies.map(r => {
        const repAuthor = allUsers.find(u => u.id === r.authorId);
        return {
          id: r.id,
          authorName: repAuthor?.name || r.authorId,
          content: r.content,
          createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt),
        };
      }),
      tags: [scene?.name || '未命名场景', TYPE_CONFIG[a.type].label],
    };
  };

  const annotations = useMemo<AnnotationItem[]>(() => {
    const allUsers = users.length > 0 ? users : [...MOCK_AUTH_FALLBACK];
    const allScenes = scenes.length > 0 ? scenes : MOCK_SCENE_FALLBACK;
    const flat: Annotation3D[] = [];
    Object.values(storeAnnotations).forEach(list => list.forEach(a => flat.push(a)));
    const projectSceneIds = new Set(allScenes.filter(s => s.projectId === projectId).map(s => s.id));
    const inProject = flat.filter(a => projectSceneIds.has(a.sceneId) || allScenes.some(s => s.id === a.sceneId));
    return inProject.length > 0
      ? inProject.map(a => a3dToItem(a, allScenes, allUsers))
      : MOCK_ANNOTATIONS;
  }, [storeAnnotations, projectId, users.length, scenes.length]);

  useEffect(() => {
    if (!loaded || annotations.length === 0) return;
    setSelectedId(prev => prev || annotations[0]?.id || null);
  }, [annotations, loaded]);

  useEffect(() => {
    fetchUsers();
    let cancelled = false;
    (async () => {
      if (!currentProject || currentProject.id !== projectId) {
        await fetchProjects();
        const proj = useProjectStore.getState().projects.find(p => p.id === projectId);
        if (proj && !cancelled) selectProject(proj.id);
      }
      if (cancelled) return;
      const projScenes = useProjectStore.getState().scenes;
      if (!projScenes.some(s => s.projectId === projectId)) {
        await useProjectStore.getState().fetchScenes(projectId);
      }
      await fetchByProject(projectId);
      if (cancelled) return;
      setLoaded(true);
    })();
    return () => { cancelled = true; };
  }, [projectId, fetchUsers, currentProject, fetchProjects, selectProject, fetchByProject]);

  const selectedAnnotation = annotations.find(a => a.id === selectedId);

  const filteredAnnotations = useMemo(() => {
    let result = [...annotations];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(a =>
        a.content.toLowerCase().includes(q) ||
        a.authorName.toLowerCase().includes(q)
      );
    }

    if (sceneFilter !== 'all') {
      result = result.filter(a => a.sceneId === sceneFilter);
    }

    if (authorFilter.length > 0) {
      result = result.filter(a => authorFilter.includes(a.authorId));
    }

    if (priorityFilter.length > 0) {
      result = result.filter(a => priorityFilter.includes(a.priority));
    }

    if (statusFilter !== 'all') {
      result = result.filter(a => a.status === statusFilter);
    }

    result.sort((a, b) => {
      if (sortBy === 'createdAt') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === 'priority') {
        return PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority);
      }
      return a.authorName.localeCompare(b.authorName);
    });

    return result;
  }, [annotations, searchQuery, sceneFilter, authorFilter, priorityFilter, statusFilter, sortBy]);

  const stats = useMemo(() => {
    return {
      total: annotations.length,
      open: annotations.filter(a => a.status === 'open').length,
      resolved: annotations.filter(a => a.status === 'resolved').length,
      critical: annotations.filter(a => a.priority === 'critical').length,
    };
  }, [annotations]);

  const toggleAuthor = (id: string) => {
    setAuthorFilter(prev => prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]);
  };

  const togglePriority = (p: AnnotationPriority) => {
    setPriorityFilter(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]);
  };

  const handleResolve = async () => {
    if (!selectedId) return;
    await resolveAnnotation(selectedId, currentUser?.id || '1');
  };

  const handleReopen = async () => {
    if (!selectedId) return;
    await unresolveAnnotation(selectedId);
  };

  const handleSendReply = async () => {
    if (!replyText.trim() || !selectedId) return;
    await addReply(selectedId, {
      authorId: currentUser?.id || '1',
      content: replyText,
    });
    setReplyText('');
  };

  const renderListItem = (ann: AnnotationItem) => {
    const isSelected = selectedId === ann.id;
    const prio = PRIORITY_CONFIG[ann.priority];

    return (
      <div
        key={ann.id}
        onClick={() => setSelectedId(ann.id)}
        className={cn(
          'relative group cursor-pointer rounded-2xl border transition-all duration-200 overflow-hidden',
          isSelected
            ? 'bg-gradient-to-r from-accent-500/15 to-emerald-500/5 border-accent-500/40 shadow-lg shadow-accent-500/10'
            : 'bg-slate-800/30 border-slate-700/40 hover:bg-slate-800/60 hover:border-slate-600/60'
        )}
      >
        <div className={cn('absolute left-0 top-0 bottom-0 w-[5px]', prio.bar)} />

        <div className={cn('pl-4 pr-4 py-3.5', ann.status === 'resolved' && 'opacity-60')}>
          <div className="flex items-start gap-3 mb-2">
            <UserAvatar name={ann.authorName} size="sm" showTooltip={false} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={cn('text-sm font-semibold', ann.status === 'resolved' ? 'text-slate-400 line-through' : 'text-white')}>
                  {ann.authorName}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-700/60 text-[10px] font-semibold text-slate-300">
                  <MapPin className="h-2.5 w-2.5 text-accent-400" />
                  {ann.sceneName.split(' - ')[0]}
                </span>
                {(() => {
                  const t = TYPE_CONFIG[ann.type];
                  const Icon = t.icon;
                  return (
                    <span className={cn('inline-flex items-center gap-1 text-[10px] font-semibold', t.color)}>
                      <Icon className="h-3 w-3" />
                      {t.label}
                    </span>
                  );
                })()}
                <span className="text-[10px] text-slate-500 ml-auto">
                  {formatRelativeTime(ann.createdAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="ml-10 mb-2.5">
            <p className={cn(
              'text-sm leading-relaxed line-clamp-2',
              ann.status === 'resolved' ? 'text-slate-500 line-through' : 'text-slate-300'
            )}>
              {(() => {
                if (!searchQuery.trim()) return ann.content;
                const q = searchQuery.toLowerCase();
                const idx = ann.content.toLowerCase().indexOf(q);
                if (idx === -1) return ann.content;
                return (
                  <>
                    {ann.content.slice(0, idx)}
                    <span className="bg-accent-500/30 text-accent-200 px-0.5 rounded">
                      {ann.content.slice(idx, idx + q.length)}
                    </span>
                    {ann.content.slice(idx + q.length)}
                  </>
                );
              })()}
            </p>
          </div>

          <div className="ml-10 flex items-center gap-3">
            <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold', prio.bg, prio.color, prio.border, 'border')}>
              <Sparkles className="h-2.5 w-2.5" />
              {prio.label}
            </span>
            <span className="text-[10px] text-slate-500">{TYPE_CONFIG[ann.type].label}</span>
            <div className="ml-auto flex items-center gap-1 text-[10px] text-slate-500">
              <MessageCircle className="h-3 w-3" />
              {ann.replyCount}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderKanban = () => (
    <div className="grid grid-cols-4 gap-4 h-full">
      {(['critical', 'high', 'medium', 'low'] as AnnotationPriority[]).map(p => {
        const items = filteredAnnotations.filter(a => a.priority === p);
        const prio = PRIORITY_CONFIG[p];
        return (
          <div key={p} className="flex flex-col rounded-2xl bg-slate-900/40 border border-slate-700/50 overflow-hidden">
            <div className={cn('px-4 py-3 border-b border-slate-700/50', prio.bg)}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={cn('h-2.5 w-2.5 rounded-full', prio.text)} />
                  <span className={cn('text-sm font-bold', prio.color)}>{prio.label}优先级</span>
                </div>
                <span className={cn('text-xs font-bold px-2 py-0.5 rounded-full', prio.bg, prio.color)}>
                  {items.length}
                </span>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {items.map(ann => (
                <div
                  key={ann.id}
                  draggable
                  onClick={() => setSelectedId(ann.id)}
                  className={cn(
                    'cursor-pointer rounded-xl border p-3 transition-all hover:shadow-lg',
                    selectedId === ann.id
                      ? 'border-accent-500/50 bg-accent-500/10'
                      : 'border-slate-700/50 bg-slate-800/40 hover:border-slate-600'
                  )}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <UserAvatar name={ann.authorName} size="sm" showTooltip={false} />
                    <span className="text-xs font-semibold text-white truncate">{ann.authorName}</span>
                    {ann.status === 'resolved' && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 ml-auto" />}
                  </div>
                  <p className="text-xs text-slate-300 line-clamp-3 mb-2">{ann.content}</p>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                    <MessageCircle className="h-2.5 w-2.5" />
                    {ann.replyCount}
                    <span className="ml-auto">{formatRelativeTime(ann.createdAt)}</span>
                  </div>
                </div>
              ))}
              {items.length === 0 && (
                <div className="text-center py-8 text-xs text-slate-600">
                  暂无批注
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderDetailPanel = () => (
    <PanelContainer title="批注详情" defaultWidth={420}>
      {selectedAnnotation ? (
        <div className="flex flex-col h-full">
          <div className="p-5 space-y-4 flex-1 overflow-y-auto">
            <div className="flex items-center gap-3">
              <span className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border',
                PRIORITY_CONFIG[selectedAnnotation.priority].bg,
                PRIORITY_CONFIG[selectedAnnotation.priority].color,
                PRIORITY_CONFIG[selectedAnnotation.priority].border
              )}>
                <Sparkles className="h-3.5 w-3.5" />
                {PRIORITY_CONFIG[selectedAnnotation.priority].label}优先级
              </span>
              {selectedAnnotation.status === 'resolved' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-xs font-bold">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  已解决
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 text-xs font-bold">
                  <AlertCircle className="h-3.5 w-3.5" />
                  待处理
                </span>
              )}
              <span className="text-xs text-slate-500 ml-auto">
                <Clock className="h-3 w-3 inline mr-1" />
                {formatDate(selectedAnnotation.createdAt, 'medium')}
              </span>
            </div>

            <div className="flex items-center gap-3 p-4 rounded-2xl bg-slate-800/40 border border-slate-700/50">
              <UserAvatar name={selectedAnnotation.authorName} role={selectedAnnotation.authorRole} size="lg" showTooltip={false} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-base font-bold text-white">{selectedAnnotation.authorName}</h4>
                  <RoleBadge role={selectedAnnotation.authorRole} size="sm" />
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  创建于 {formatDate(selectedAnnotation.createdAt, 'full')}
                </p>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 block">所属场景</label>
              <button
                onClick={() => navigate(`/project/${projectId}/scene/${selectedAnnotation.sceneId}`)}
                className="flex items-center gap-2 p-3 rounded-xl bg-slate-800/40 border border-slate-700/50 hover:border-accent-500/50 hover:bg-accent-500/10 transition-all w-full group"
              >
                <MapPin className="h-4 w-4 text-accent-400" />
                <span className="text-sm font-semibold text-white group-hover:text-accent-300 truncate flex-1 text-left">
                  {selectedAnnotation.sceneName}
                </span>
                <ChevronRight className="h-4 w-4 text-slate-500 group-hover:text-accent-400 transition-colors" />
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 block">标注内容</label>
              <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-800/60 to-slate-800/30 border border-slate-700/50">
                <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {selectedAnnotation.content}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-700/50 overflow-hidden bg-slate-900/50">
              <div className="aspect-video bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center relative overflow-hidden">
                <div className="absolute inset-0 opacity-20">
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 border-2 border-accent-400/50 rounded-lg rotate-12" />
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-32 border border-slate-600 rounded-xl -rotate-6" />
                </div>
                <div className="relative text-center">
                  <Box className="h-10 w-10 text-slate-600 mx-auto mb-2" />
                  <p className="text-xs text-slate-500">3D 预览缩略图</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/50">
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">标注类型</p>
                <p className="text-sm font-semibold text-white">{TYPE_CONFIG[selectedAnnotation.type].label}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/50">
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">颜色</p>
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 rounded-md border-2 border-slate-600" style={{ backgroundColor: selectedAnnotation.color }} />
                  <span className="text-xs font-mono text-slate-400">{selectedAnnotation.color}</span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/50">
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">3D 坐标</p>
                <p className="text-xs font-mono text-slate-400">
                  {selectedAnnotation.position
                    ? `${selectedAnnotation.position.x.toFixed(1)}, ${selectedAnnotation.position.y.toFixed(1)}, ${selectedAnnotation.position.z.toFixed(1)}`
                    : '-'}
                </p>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 block">
                讨论区 ({selectedAnnotation.replies.length})
              </label>
              <div className="space-y-3">
                {selectedAnnotation.replies.length === 0 ? (
                  <div className="text-center py-6 rounded-xl bg-slate-800/30 border border-dashed border-slate-700/50">
                    <MessageCircle className="h-8 w-8 text-slate-600 mx-auto mb-2" />
                    <p className="text-xs text-slate-500">暂无讨论，发表第一条回复</p>
                  </div>
                ) : (
                  selectedAnnotation.replies.map(reply => (
                    <div key={reply.id} className="flex gap-3">
                      <UserAvatar name={reply.authorName} size="sm" showTooltip={false} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-bold text-white">{reply.authorName}</span>
                          <span className="text-[10px] text-slate-500">{formatRelativeTime(reply.createdAt)}</span>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/40 text-sm text-slate-300">
                          {reply.content}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-slate-700/50 bg-slate-900/50 space-y-3">
            <div className="flex items-center gap-2">
              <input
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSendReply()}
                placeholder="输入回复内容..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-800/50 text-sm text-white placeholder:text-slate-500 outline-none focus:border-accent-500/50 focus:ring-2 focus:ring-accent-500/10 transition-all"
              />
              <button
                onClick={handleSendReply}
                disabled={!replyText.trim()}
                className="h-10 w-10 shrink-0 rounded-xl bg-gradient-to-br from-accent-500 to-emerald-500 flex items-center justify-center text-white shadow-lg shadow-accent-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {selectedAnnotation.status === 'open' ? (
                <button
                  onClick={handleResolve}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-bold hover:bg-emerald-500/30 transition-all"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  标记已解决
                </button>
              ) : (
                <button
                  onClick={handleReopen}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-bold hover:bg-amber-500/30 transition-all"
                >
                  <AlertCircle className="h-3.5 w-3.5" />
                  重新打开
                </button>
              )}
              <button
                onClick={() => navigate(`/project/${projectId}/scene/${selectedAnnotation.sceneId}`)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-500/20 border border-primary-500/30 text-primary-400 text-xs font-bold hover:bg-primary-500/30 transition-all"
              >
                <Eye className="h-3.5 w-3.5" />
                跳转到3D视口
              </button>
              <div className="relative">
                <button
                  onClick={() => setShowAssigneeDropdown(!showAssigneeDropdown)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-700/50 border border-slate-600/50 text-slate-300 text-xs font-bold hover:bg-slate-700 transition-all"
                >
                  <User className="h-3.5 w-3.5" />
                  {selectedAnnotation.assigneeName || '分配处理人'}
                  <ChevronDown className="h-3 w-3 ml-1" />
                </button>
                {showAssigneeDropdown && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowAssigneeDropdown(false)} />
                    <div className="absolute bottom-full mb-2 left-0 z-50 w-48 rounded-xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden py-1">
                      {MEMBERS.map(m => (
                        <button
                          key={m.id}
                          onClick={() => setShowAssigneeDropdown(false)}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-slate-800 transition-colors"
                        >
                          <UserAvatar name={m.name} size="sm" showTooltip={false} />
                          <span className="text-slate-300 truncate">{m.name}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
              <button className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-700/50 border border-slate-600/50 text-slate-300 text-xs font-bold hover:bg-slate-700 transition-all ml-auto">
                <Download className="h-3.5 w-3.5" />
                导出
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="h-full flex flex-col items-center justify-center text-slate-500 p-8 text-center">
          <MessageSquare className="h-12 w-12 mb-3 opacity-30" />
          <p className="text-sm font-semibold">选择批注查看详情</p>
          <p className="text-xs mt-1 text-slate-600">从左侧列表中选择任意批注</p>
        </div>
      )}
    </PanelContainer>
  );

  const renderToolbar = () => (
    <div className="shrink-0 glass border-b border-slate-700/50 px-6 py-4">
      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="搜索批注内容或作者..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-700 bg-slate-800/50 text-sm text-white placeholder:text-slate-500 outline-none focus:border-accent-500/50 focus:ring-2 focus:ring-accent-500/10 transition-all"
          />
        </div>

        <div className="relative">
          <button
            onClick={() => { setShowSceneDropdown(!showSceneDropdown); setShowAuthorDropdown(false); setShowSortDropdown(false); }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-800/50 text-sm text-slate-300 hover:bg-slate-700/50 transition-all"
          >
            <Layers className="h-4 w-4 text-accent-400" />
            <span>{sceneFilter === 'all' ? '全部场景' : SCENES.find(s => s.id === sceneFilter)?.name?.split(' - ')[0]}</span>
            <ChevronDown className="h-3.5 w-3.5 ml-1" />
          </button>
          {showSceneDropdown && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowSceneDropdown(false)} />
              <div className="absolute top-full mt-2 left-0 z-50 w-56 rounded-xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden py-1 max-h-64 overflow-y-auto">
                <button
                  onClick={() => { setSceneFilter('all'); setShowSceneDropdown(false); }}
                  className={cn(
                    'w-full text-left px-4 py-2.5 text-xs transition-colors',
                    sceneFilter === 'all' ? 'bg-accent-500/15 text-accent-300' : 'text-slate-300 hover:bg-slate-800'
                  )}
                >
                  全部场景 <span className="text-slate-500 ml-1">({annotations.length})</span>
                </button>
                {SCENES.map(s => {
                  const count = annotations.filter(a => a.sceneId === s.id).length;
                  return (
                    <button
                      key={s.id}
                      onClick={() => { setSceneFilter(s.id); setShowSceneDropdown(false); }}
                      className={cn(
                        'w-full text-left px-4 py-2.5 text-xs transition-colors truncate',
                        sceneFilter === s.id ? 'bg-accent-500/15 text-accent-300' : 'text-slate-300 hover:bg-slate-800'
                      )}
                    >
                      {s.name.split(' - ')[0]} <span className="text-slate-500 ml-1">({count})</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => { setShowAuthorDropdown(!showAuthorDropdown); setShowSceneDropdown(false); setShowSortDropdown(false); }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-800/50 text-sm text-slate-300 hover:bg-slate-700/50 transition-all"
          >
            <User className="h-4 w-4 text-violet-400" />
            <span>{authorFilter.length === 0 ? '全部作者' : `${authorFilter.length} 人`}</span>
            <ChevronDown className="h-3.5 w-3.5 ml-1" />
          </button>
          {showAuthorDropdown && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowAuthorDropdown(false)} />
              <div className="absolute top-full mt-2 left-0 z-50 w-52 rounded-xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden py-1">
                {MEMBERS.map(m => {
                  const checked = authorFilter.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      onClick={() => toggleAuthor(m.id)}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs hover:bg-slate-800 transition-colors"
                    >
                      <div className={cn(
                        'h-4 w-4 rounded-md border-2 flex items-center justify-center transition-all',
                        checked ? 'border-accent-400 bg-accent-500' : 'border-slate-600'
                      )}>
                        {checked && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
                      </div>
                      <UserAvatar name={m.name} size="sm" showTooltip={false} />
                      <span className="text-slate-300 truncate">{m.name}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {(['critical', 'high', 'medium', 'low'] as AnnotationPriority[]).map(p => {
            const active = priorityFilter.includes(p);
            const prio = PRIORITY_CONFIG[p];
            return (
              <button
                key={p}
                onClick={() => togglePriority(p)}
                className={cn(
                  'px-3 py-2 rounded-xl text-xs font-bold transition-all border',
                  active
                    ? `${prio.bg} ${prio.color} ${prio.border} shadow-md`
                    : 'bg-slate-800/30 border-slate-700/50 text-slate-500 hover:text-slate-300'
                )}
              >
                {prio.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center rounded-xl border border-slate-700 bg-slate-800/30 overflow-hidden p-0.5">
          {([
            { key: 'all', label: '全部' },
            { key: 'open', label: '待处理' },
            { key: 'resolved', label: '已解决' },
          ] as const).map(s => (
            <button
              key={s.key}
              onClick={() => setStatusFilter(s.key)}
              className={cn(
                'px-3 py-1.5 text-xs font-bold transition-all rounded-lg',
                statusFilter === s.key
                  ? 'bg-gradient-to-r from-accent-600 to-emerald-500 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              )}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="relative ml-auto">
          <button
            onClick={() => { setShowSortDropdown(!showSortDropdown); setShowSceneDropdown(false); setShowAuthorDropdown(false); }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-800/50 text-sm text-slate-300 hover:bg-slate-700/50 transition-all"
          >
            <ArrowUpDown className="h-4 w-4" />
            <span>
              {sortBy === 'createdAt' ? '创建时间' : sortBy === 'priority' ? '优先级' : '作者'}
            </span>
            <ChevronDown className="h-3.5 w-3.5 ml-1" />
          </button>
          {showSortDropdown && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowSortDropdown(false)} />
              <div className="absolute top-full mt-2 right-0 z-50 w-40 rounded-xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden py-1">
                {(['createdAt', 'priority', 'author'] as SortBy[]).map(s => (
                  <button
                    key={s}
                    onClick={() => { setSortBy(s); setShowSortDropdown(false); }}
                    className={cn(
                      'w-full text-left px-4 py-2.5 text-xs transition-colors',
                      sortBy === s ? 'bg-accent-500/15 text-accent-300' : 'text-slate-300 hover:bg-slate-800'
                    )}
                  >
                    {s === 'createdAt' ? '创建时间' : s === 'priority' ? '优先级' : '作者'}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 border-l border-slate-700/50 pl-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/50 border border-slate-700/50 text-xs font-bold text-slate-300">
            <MessageSquare className="h-3.5 w-3.5 text-primary-400" />
            {stats.total}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs font-bold text-amber-400">
            <AlertCircle className="h-3.5 w-3.5" />
            {stats.open}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {stats.resolved}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs font-bold text-rose-400">
            <Sparkles className="h-3.5 w-3.5" />
            {stats.critical}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <AppLayout rightPanel={renderDetailPanel()}>
      <div className="h-full flex flex-col bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
        <div className="shrink-0 border-b border-slate-700/50 bg-slate-900/80 backdrop-blur-sm px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-white flex items-center gap-2">
                <MessageSquare className="h-6 w-6 text-accent-400" />
                批注汇总中心
              </h1>
              <p className="text-sm text-slate-400 mt-0.5">
                {currentProject?.name || '加载项目中...'} · 统一管理所有3D场景批注
              </p>
            </div>
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/50 p-0.5">
              <button
                onClick={() => setViewMode('list')}
                className={cn(
                  'flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all',
                  viewMode === 'list'
                    ? 'bg-gradient-to-r from-accent-600 to-emerald-500 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                )}
              >
                <LayoutList className="h-3.5 w-3.5" />
                列表视图
              </button>
              <button
                onClick={() => setViewMode('kanban')}
                className={cn(
                  'flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all',
                  viewMode === 'kanban'
                    ? 'bg-gradient-to-r from-accent-600 to-emerald-500 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                看板视图
              </button>
            </div>
          </div>
        </div>

        {renderToolbar()}

        <div className="flex-1 overflow-hidden flex">
          {viewMode === 'list' ? (
            <div
              className="glass overflow-hidden flex flex-col border-r border-slate-700/50 rounded-none"
              style={{ width: '420px' }}
            >
              <div className="px-4 py-3 border-b border-slate-700/50 flex items-center justify-between bg-slate-800/20">
                <span className="text-xs font-semibold text-slate-400">
                  {filteredAnnotations.length} 条批注
                </span>
                <button className="text-xs font-bold text-accent-400 hover:text-accent-300 flex items-center gap-1">
                  <Plus className="h-3 w-3" />
                  新建
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                {filteredAnnotations.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-64 text-slate-500">
                    <Filter className="h-10 w-10 mb-3 opacity-30" />
                    <p className="text-sm font-semibold">没有匹配的批注</p>
                    <p className="text-xs mt-1">尝试调整筛选条件</p>
                  </div>
                ) : (
                  filteredAnnotations.map(renderListItem)
                )}
              </div>
            </div>
          ) : null}

          <div className="flex-1 overflow-hidden p-5">
            {viewMode === 'kanban' ? renderKanban() : (
              <div className="h-full rounded-3xl border border-slate-700/50 bg-slate-900/30 flex items-center justify-center text-slate-600">
                <div className="text-center">
                  <MessageSquare className="h-16 w-16 mx-auto mb-4 opacity-20" />
                  <p className="text-lg font-bold text-slate-500">请从左侧选择批注</p>
                  <p className="text-sm mt-1 text-slate-600">或切换到看板视图浏览全部</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
