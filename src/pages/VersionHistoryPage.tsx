import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import {
  Clock,
  Camera,
  GitCompare,
  ArrowLeftRight,
  Download,
  RotateCcw,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  X,
  Check,
  FileText,
  Sparkles,
  Image as ImageIcon,
  User,
  Layers,
  MessageSquare,
  CheckCircle2,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { PanelContainer } from '../components/layout/PanelContainer';
import { UserAvatar } from '../components/common/UserAvatar';
import { StatCard } from '../components/common/StatCard';
import { SnapshotModal } from '../components/modals/SnapshotModal';
import { useVersionStore } from '../store/useVersionStore';
import { useAuthStore } from '../store/useAuthStore';
import { useProjectStore } from '../store/useProjectStore';
import { useAutoSnapshot } from '../hooks/useAutoSnapshot';
import { cn } from '../lib/utils';
import { formatDate, formatRelativeTime, formatVersion } from '../utils/format';

type DiffCategory = 'scene' | 'annotation_added' | 'annotation_resolved';

interface DisplaySnapshot {
  id: string;
  name: string;
  description: string;
  version: string;
  isAuto: boolean;
  createdBy: string;
  createdByName: string;
  createdAt: Date;
  stats: {
    changes: number;
    annotationsAdded: number;
    annotationsResolved: number;
    scenesAffected: number;
  };
  thumbnail: string;
  sceneList: Array<{ name: string; changeType: 'added' | 'modified' | 'deleted' }>;
}

function generateVersion(index: number, isAuto: boolean): string {
  const major = Math.floor(index / 10) + 1;
  const minor = index % 10;
  const patch = isAuto ? Math.floor(Math.random() * 5) : 0;
  return `v${major}.${minor}.${patch}`;
}

const mockThumbnails = [
  'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1535378620166-273708d44e4c?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1581093458791-9e7a36e9e97e?w=400&h=250&fit=crop',
];

export default function VersionHistoryPage() {
  const { projectId = 'p1' } = useParams<{ projectId: string }>();

  const fetchSnapshots = useVersionStore((s) => s.fetchSnapshots);
  const compareVersions = useVersionStore((s) => s.compareVersions);
  const rollbackTo = useVersionStore((s) => s.rollbackTo);
  const compareResult = useVersionStore((s) => s.compareResult);
  const versionLoading = useVersionStore((s) => s.loading);
  const rawSnapshots = useVersionStore((s) => s.snapshots);

  const currentProject = useProjectStore((s) => s.currentProject);
  const fetchProjects = useProjectStore((s) => s.fetchProjects);
  const selectProject = useProjectStore((s) => s.selectProject);
  const projects = useProjectStore((s) => s.projects);

  const users = useAuthStore((s) => s.users);
  const fetchUsers = useAuthStore((s) => s.fetchUsers);
  const getUserById = useAuthStore((s) => s.getUserById);

  const [autoSnapshotEnabled, setAutoSnapshotEnabled] = useState(true);
  const [snapshotModalOpen, setSnapshotModalOpen] = useState(false);
  const [selectedSnapshotId, setSelectedSnapshotId] = useState<string | null>(null);
  const [fromVersionId, setFromVersionId] = useState<string>('');
  const [toVersionId, setToVersionId] = useState<string>('');
  const [diffTab, setDiffTab] = useState<DiffCategory>('scene');
  const [showRollbackConfirm, setShowRollbackConfirm] = useState(false);
  const [hoveredSnapshotId, setHoveredSnapshotId] = useState<string | null>(null);

  const { nextSnapshotIn, isCountingDown } = useAutoSnapshot({
    projectId,
    enabled: autoSnapshotEnabled,
  });

  useEffect(() => {
    fetchSnapshots(projectId);
    fetchUsers();
    if (!currentProject || currentProject.id !== projectId) {
      fetchProjects().then(() => {
        const proj = projects.find((p) => p.id === projectId);
        if (proj) selectProject(proj.id);
      });
    }
  }, [projectId, fetchSnapshots, fetchUsers, currentProject, fetchProjects, selectProject, projects]);

  const snapshots: DisplaySnapshot[] = useMemo(() => {
    return rawSnapshots.map((snap, idx) => {
      const user = getUserById(snap.createdBy);
      const scenesAffected = Math.floor(Math.random() * 8) + 1;
      return {
        id: snap.id,
        name: snap.name,
        description: snap.description || '暂无描述',
        version: generateVersion(idx, snap.isAuto),
        isAuto: snap.isAuto,
        createdBy: snap.createdBy,
        createdByName: snap.isAuto ? '系统自动' : user?.name || '未知用户',
        createdAt: snap.createdAt,
        stats: {
          changes: snap.stats?.changes ?? Math.floor(Math.random() * 50) + 5,
          annotationsAdded: snap.stats?.annotationsAdded ?? Math.floor(Math.random() * 20),
          annotationsResolved: snap.stats?.annotationsResolved ?? Math.floor(Math.random() * 15),
          scenesAffected,
        },
        thumbnail: mockThumbnails[idx % mockThumbnails.length],
        sceneList: Array.from({ length: scenesAffected }, (_, i) => ({
          name: `场景节点 ${String.fromCharCode(65 + i)}${i + 1}`,
          changeType: (['added', 'modified', 'deleted'] as const)[i % 3],
        })),
      };
    }).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }, [rawSnapshots, getUserById]);

  useEffect(() => {
    if (snapshots.length > 0 && !selectedSnapshotId) {
      setSelectedSnapshotId(snapshots[0].id);
    }
    if (snapshots.length > 1 && !toVersionId) {
      setToVersionId(snapshots[0].id);
      setFromVersionId(snapshots[1]?.id || '');
    }
  }, [snapshots, selectedSnapshotId, toVersionId]);

  const selectedSnapshot = snapshots.find((s) => s.id === selectedSnapshotId);
  const fromSnapshot = snapshots.find((s) => s.id === fromVersionId);
  const toSnapshot = snapshots.find((s) => s.id === toVersionId);
  const isComparing = fromVersionId && toVersionId && fromVersionId !== toVersionId;

  const handleCompare = () => {
    if (fromVersionId && toVersionId) {
      compareVersions(fromVersionId, toVersionId);
    }
  };

  const handleSwap = () => {
    const tmp = fromVersionId;
    setFromVersionId(toVersionId);
    setToVersionId(tmp);
  };

  const handleRollback = async () => {
    if (selectedSnapshotId) {
      await rollbackTo(selectedSnapshotId);
      setShowRollbackConfirm(false);
    }
  };

  const countdownDisplay = useMemo(() => {
    const mins = Math.floor(nextSnapshotIn / 60);
    const secs = nextSnapshotIn % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }, [nextSnapshotIn]);

  const diffItems = useMemo(() => {
    if (!compareResult) return [];
    return compareResult.diffs;
  }, [compareResult]);

  const renderTimeline = () => (
    <div
      className="glass h-full flex flex-col overflow-hidden rounded-none border-r border-slate-700/50"
      style={{ width: '360px' }}
    >
      <div className="p-5 border-b border-slate-700/50">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-accent-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-accent-500/30">
            <Clock className="h-5 w-5 text-white" strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">版本快照</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {autoSnapshotEnabled && isCountingDown
                ? `下次自动快照: ${countdownDisplay}`
                : '自动快照已关闭'}
            </p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-slate-800/50 px-3 py-2 border border-slate-700/50">
          <Sparkles className="h-4 w-4 text-accent-400 shrink-0" />
          <span className="text-xs text-slate-300">每 30 分钟自动创建版本快照</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {snapshots.map((snap, index) => {
          const isSelected = selectedSnapshotId === snap.id;
          const isCurrent = index === 0;
          const isHovered = hoveredSnapshotId === snap.id;

          return (
            <div
              key={snap.id}
              className="relative"
              onMouseEnter={() => setHoveredSnapshotId(snap.id)}
              onMouseLeave={() => setHoveredSnapshotId(null)}
            >
              <div
                onClick={() => setSelectedSnapshotId(snap.id)}
                className={cn(
                  'relative pl-8 pr-4 py-3 rounded-2xl cursor-pointer transition-all duration-300 border',
                  isSelected
                    ? 'bg-gradient-to-r from-accent-500/20 to-emerald-500/10 border-accent-500/50 shadow-lg shadow-accent-500/10'
                    : 'bg-slate-800/30 border-slate-700/40 hover:bg-slate-800/60 hover:border-slate-600/60'
                )}
              >
                <div className="absolute left-3 top-4 z-10">
                  {isCurrent ? (
                    <div className="relative">
                      <div className="absolute inset-0 rounded-full bg-accent-400 animate-ping opacity-30" />
                      <div
                        className={cn(
                          'relative h-4 w-4 rounded-full border-2 border-slate-900',
                          'bg-gradient-to-br from-accent-400 to-emerald-400 shadow-lg shadow-accent-400/50'
                        )}
                      />
                    </div>
                  ) : snap.isAuto ? (
                    <div className="h-3 w-3 rounded-full bg-slate-500 border-2 border-slate-700" />
                  ) : (
                    <div className="h-3 w-3 rounded-full bg-gradient-to-br from-accent-400 to-emerald-400 border-2 border-slate-700 shadow-md shadow-accent-400/30" />
                  )}
                </div>

                {index < snapshots.length - 1 && (
                  <div className="absolute left-[21px] top-8 bottom-[-12px] w-0.5 bg-slate-700/60" />
                )}

                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-xs font-mono font-bold text-accent-400 bg-accent-500/15 px-2 py-0.5 rounded-md">
                        {snap.version}
                      </span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full',
                          isCurrent
                            ? 'bg-accent-500/20 text-accent-300 border border-accent-500/30'
                            : snap.isAuto
                            ? 'bg-slate-700/60 text-slate-300 border border-slate-600/50'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        )}
                      >
                        {isCurrent ? (
                          <>
                            <Sparkles className="h-3 w-3" />
                            当前
                          </>
                        ) : snap.isAuto ? (
                          <>
                            <Clock className="h-3 w-3" />
                            自动快照
                          </>
                        ) : (
                          <>
                            <Camera className="h-3 w-3" />
                            手动快照
                          </>
                        )}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-white truncate mb-1">{snap.name}</h4>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <UserAvatar name={snap.createdByName} size="sm" showTooltip={false} />
                      <span className="truncate">{snap.createdByName}</span>
                      <span className="text-slate-600">·</span>
                      <span className="whitespace-nowrap">{formatRelativeTime(snap.createdAt)}</span>
                    </div>
                    <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3 w-3 text-primary-400" />
                        {snap.stats.changes} 变更
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="h-3 w-3 text-amber-400" />
                        +{snap.stats.annotationsAdded}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                        {snap.stats.annotationsResolved}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {isHovered && (
                <div className="absolute left-full top-0 ml-3 z-50 w-64 rounded-2xl overflow-hidden border border-slate-700 bg-slate-900 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
                  <img src={snap.thumbnail} alt="" className="w-full h-32 object-cover" />
                  <div className="p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs font-mono font-bold text-accent-400">
                        {snap.version}
                      </span>
                      <span className="text-xs font-semibold text-white truncate">{snap.name}</span>
                    </div>
                    <p className="text-xs text-slate-400">{formatDate(snap.createdAt, 'medium')}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderCenterPanel = () => {
    if (isComparing) {
      return (
        <div className="h-full flex flex-col overflow-hidden">
          <div className="p-5 border-b border-slate-700/50 bg-slate-900/50">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex-1">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">
                  从版本 (From)
                </label>
                <select
                  value={fromVersionId}
                  onChange={(e) => setFromVersionId(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-white outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 transition-all"
                >
                  <option value="">选择版本...</option>
                  {snapshots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.version} - {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-2 pt-6">
                <button
                  onClick={handleCompare}
                  disabled={!fromVersionId || !toVersionId || fromVersionId === toVersionId}
                  className="group relative flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-accent-600 to-emerald-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-accent-500/25 transition-all hover:shadow-xl hover:shadow-accent-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <GitCompare className="h-4 w-4" />
                  对比
                </button>
                <button
                  onClick={handleSwap}
                  className="flex items-center justify-center rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-slate-400 transition-all hover:bg-slate-700 hover:text-white"
                  title="交换版本"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">
                  到版本 (To)
                </label>
                <select
                  value={toVersionId}
                  onChange={(e) => setToVersionId(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-white outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 transition-all"
                >
                  <option value="">选择版本...</option>
                  {snapshots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.version} - {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <div className="grid grid-cols-2 gap-4">
              {[fromSnapshot, toSnapshot].map((snap, i) => (
                <div
                  key={i}
                  className={cn(
                    'rounded-2xl border overflow-hidden transition-all',
                    i === 0
                      ? 'border-primary-500/30 bg-gradient-to-br from-primary-900/30 to-slate-900'
                      : 'border-accent-500/30 bg-gradient-to-br from-accent-900/30 to-slate-900'
                  )}
                >
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span
                        className={cn(
                          'text-xs font-bold px-2.5 py-1 rounded-lg font-mono',
                          i === 0
                            ? 'bg-primary-500/20 text-primary-300'
                            : 'bg-accent-500/20 text-accent-300'
                        )}
                      >
                        {snap?.version || '-'}
                      </span>
                      {i === 0 ? (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary-500/15 text-primary-400 border border-primary-500/30">
                          旧版本
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent-500/15 text-accent-400 border border-accent-500/30">
                          新版本
                        </span>
                      )}
                    </div>
                    <h4 className="text-base font-bold text-white mb-2">{snap?.name || '-'}</h4>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <UserAvatar name={snap?.createdByName || ''} size="sm" showTooltip={false} />
                      <span>{snap?.createdByName}</span>
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      {snap ? formatDate(snap.createdAt, 'medium') : '-'}
                    </p>
                  </div>
                  <img
                    src={snap?.thumbnail}
                    alt=""
                    className="w-full h-24 object-cover opacity-70"
                  />
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-slate-700/50 bg-slate-900/50 overflow-hidden">
              <div className="flex border-b border-slate-700/50 p-1 gap-1 bg-slate-800/50">
                {(
                  [
                    { key: 'scene', label: '场景变更', icon: Layers },
                    { key: 'annotation_added', label: '标注新增', icon: MessageSquare },
                    { key: 'annotation_resolved', label: '标注解决', icon: CheckCircle2 },
                  ] as Array<{ key: DiffCategory; label: string; icon: any }>
                ).map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setDiffTab(tab.key)}
                    className={cn(
                      'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200',
                      diffTab === tab.key
                        ? 'bg-gradient-to-r from-accent-600 to-emerald-500 text-white shadow-lg shadow-accent-500/20'
                        : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                    )}
                  >
                    <tab.icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-4 space-y-2 max-h-96 overflow-y-auto">
                {diffTab === 'scene' &&
                  toSnapshot?.sceneList.map((scene, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/40 border border-slate-700/40 hover:bg-slate-800/70 transition-colors"
                    >
                      <div
                        className={cn(
                          'h-9 w-9 rounded-xl flex items-center justify-center shrink-0',
                          scene.changeType === 'added'
                            ? 'bg-emerald-500/15'
                            : scene.changeType === 'deleted'
                            ? 'bg-red-500/15'
                            : 'bg-amber-500/15'
                        )}
                      >
                        {scene.changeType === 'added' ? (
                          <ChevronRight className="h-4 w-4 text-emerald-400" />
                        ) : scene.changeType === 'deleted' ? (
                          <X className="h-4 w-4 text-red-400" />
                        ) : (
                          <TrendingUp className="h-4 w-4 text-amber-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-white">{scene.name}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          场景节点 ·{' '}
                          {scene.changeType === 'added'
                            ? '新增'
                            : scene.changeType === 'deleted'
                            ? '删除'
                            : '修改'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="px-2.5 py-1 rounded-lg bg-red-500/15 text-red-400 line-through">
                          旧值
                        </span>
                        <ArrowLeftRight className="h-3.5 w-3.5 text-slate-500" />
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400">
                          新值
                        </span>
                      </div>
                    </div>
                  ))}
                {diffTab === 'annotation_added' && (
                  <div className="text-center py-12 text-slate-500">
                    <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">暂无新增标注</p>
                  </div>
                )}
                {diffTab === 'annotation_resolved' && (
                  <div className="text-center py-12 text-slate-500">
                    <CheckCircle2 className="h-12 w-12 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">暂无已解决标注对比</p>
                  </div>
                )}
                {diffTab === 'scene' && (!toSnapshot?.sceneList?.length) && (
                  <div className="text-center py-12 text-slate-500">
                    <Layers className="h-12 w-12 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">暂无场景变更</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="h-full flex flex-col overflow-hidden">
        <div className="p-5 border-b border-slate-700/50 bg-slate-900/50">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <FileText className="h-5 w-5 text-accent-400" />
                快照详情视图
              </h3>
              <p className="text-sm text-slate-400 mt-1">
                选择两个版本可进行差异对比，或查看单个版本的完整详情
              </p>
            </div>
            <div className="text-sm text-slate-500">
              已加载 {snapshots.length} 个版本快照
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {selectedSnapshot ? (
            <div className="space-y-5">
              <div className="rounded-3xl overflow-hidden border border-slate-700/50">
                <img
                  src={selectedSnapshot.thumbnail}
                  alt=""
                  className="w-full h-56 object-cover"
                />
                <div className="p-6 bg-slate-900/80">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-sm font-mono font-bold text-accent-400 bg-accent-500/15 px-3 py-1 rounded-lg">
                          {selectedSnapshot.version}
                        </span>
                        <h2 className="text-xl font-bold text-white">{selectedSnapshot.name}</h2>
                      </div>
                      <p className="text-sm text-slate-400">{selectedSnapshot.description}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-4">
                <StatCard
                  title="总变更数"
                  value={selectedSnapshot.stats.changes}
                  icon={Layers}
                  color="primary"
                />
                <StatCard
                  title="新增标注"
                  value={selectedSnapshot.stats.annotationsAdded}
                  icon={MessageSquare}
                  color="amber"
                />
                <StatCard
                  title="解决批注"
                  value={selectedSnapshot.stats.annotationsResolved}
                  icon={CheckCircle2}
                  color="emerald"
                />
                <StatCard
                  title="影响场景"
                  value={selectedSnapshot.stats.scenesAffected}
                  icon={Zap}
                  color="accent"
                />
              </div>

              <div className="rounded-2xl border border-slate-700/50 bg-slate-900/50 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-700/50 flex items-center gap-2">
                  <Layers className="h-4 w-4 text-accent-400" />
                  <h4 className="text-sm font-bold text-white">场景快照列表</h4>
                </div>
                <div className="divide-y divide-slate-700/40">
                  {selectedSnapshot.sceneList.map((scene, i) => (
                    <div
                      key={i}
                      className="px-5 py-3 flex items-center gap-3 hover:bg-slate-800/30 transition-colors"
                    >
                      <div
                        className={cn(
                          'h-8 w-8 rounded-lg flex items-center justify-center',
                          scene.changeType === 'added'
                            ? 'bg-emerald-500/15'
                            : scene.changeType === 'deleted'
                            ? 'bg-red-500/15'
                            : 'bg-amber-500/15'
                        )}
                      >
                        <ChevronDown
                          className={cn(
                            'h-4 w-4',
                            scene.changeType === 'added'
                              ? 'text-emerald-400 rotate-180'
                              : scene.changeType === 'deleted'
                              ? 'text-red-400'
                              : 'text-amber-400 rotate-90'
                          )}
                        />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-white">{scene.name}</p>
                      </div>
                      <span
                        className={cn(
                          'text-xs font-semibold px-2.5 py-1 rounded-lg',
                          scene.changeType === 'added'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : scene.changeType === 'deleted'
                            ? 'bg-red-500/15 text-red-400'
                            : 'bg-amber-500/15 text-amber-400'
                        )}
                      >
                        {scene.changeType === 'added'
                          ? '新增'
                          : scene.changeType === 'deleted'
                          ? '删除'
                          : '修改'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-500">
              <Clock className="h-16 w-16 mb-4 opacity-30" />
              <p className="text-lg font-semibold">请从左侧选择一个版本快照</p>
              <p className="text-sm mt-1">点击时间轴中的任意条目查看详情</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderRightPanel = () => (
    <PanelContainer title="快照内容" defaultWidth={380}>
      {selectedSnapshot ? (
        <div className="p-5 space-y-5">
          <div className="rounded-2xl overflow-hidden border border-slate-700/50">
            <div className="relative">
              <img
                src={selectedSnapshot.thumbnail}
                alt=""
                className="w-full h-40 object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 right-3">
                <div className="flex items-center gap-1.5 text-xs text-white/70">
                  <ImageIcon className="h-3 w-3" />
                  缩略图预览
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-mono font-bold text-accent-400 bg-accent-500/15 px-2.5 py-1 rounded-lg">
                {selectedSnapshot.version}
              </span>
              {selectedSnapshot.isAuto ? (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-700/60 text-slate-300 border border-slate-600/50">
                  自动
                </span>
              ) : (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  手动
                </span>
              )}
            </div>
            <h4 className="text-base font-bold text-white">{selectedSnapshot.name}</h4>
            <p className="text-sm text-slate-400 mt-1.5">{selectedSnapshot.description}</p>
          </div>

          <div className="rounded-2xl border border-slate-700/50 bg-slate-800/30 p-4 space-y-3">
            <div className="flex items-center gap-3">
              <UserAvatar name={selectedSnapshot.createdByName} size="md" showTooltip={false} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {selectedSnapshot.createdByName}
                </p>
                <p className="text-xs text-slate-400">创建人</p>
              </div>
            </div>
            <div className="pt-3 border-t border-slate-700/40">
              <p className="text-xs text-slate-500 mb-1">创建时间</p>
              <p className="text-sm text-white">{formatDate(selectedSnapshot.createdAt, 'full')}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-primary-500/20 bg-primary-500/10 p-3">
              <p className="text-[10px] font-semibold text-primary-400 uppercase tracking-wider">
                总变更
              </p>
              <p className="text-2xl font-bold text-white mt-1">
                {selectedSnapshot.stats.changes}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-3">
              <p className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider">
                新增标注
              </p>
              <p className="text-2xl font-bold text-white mt-1">
                +{selectedSnapshot.stats.annotationsAdded}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-3">
              <p className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">
                解决批注
              </p>
              <p className="text-2xl font-bold text-white mt-1">
                {selectedSnapshot.stats.annotationsResolved}
              </p>
            </div>
            <div className="rounded-2xl border border-accent-500/20 bg-accent-500/10 p-3">
              <p className="text-[10px] font-semibold text-accent-400 uppercase tracking-wider">
                影响场景
              </p>
              <p className="text-2xl font-bold text-white mt-1">
                {selectedSnapshot.stats.scenesAffected}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-700/50 bg-slate-800/30 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-700/40 bg-slate-800/50">
              <p className="text-xs font-semibold text-slate-300">场景快照 ({selectedSnapshot.sceneList.length})</p>
            </div>
            <div className="max-h-40 overflow-y-auto divide-y divide-slate-700/30">
              {selectedSnapshot.sceneList.slice(0, 6).map((scene, i) => (
                <div key={i} className="px-4 py-2.5 flex items-center gap-2 text-xs">
                  <div
                    className={cn(
                      'h-1.5 w-1.5 rounded-full shrink-0',
                      scene.changeType === 'added'
                        ? 'bg-emerald-400'
                        : scene.changeType === 'deleted'
                        ? 'bg-red-400'
                        : 'bg-amber-400'
                    )}
                  />
                  <span className="text-slate-300 truncate flex-1">{scene.name}</span>
                  <span
                    className={cn(
                      'text-[10px] shrink-0',
                      scene.changeType === 'added'
                        ? 'text-emerald-400'
                        : scene.changeType === 'deleted'
                        ? 'text-red-400'
                        : 'text-amber-400'
                    )}
                  >
                    {scene.changeType === 'added'
                      ? '+1'
                      : scene.changeType === 'deleted'
                      ? '-1'
                      : '~1'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => setShowRollbackConfirm(true)}
            className="w-full group relative overflow-hidden rounded-xl bg-gradient-to-r from-rose-600 to-orange-500 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-rose-500/25 transition-all hover:shadow-xl hover:shadow-rose-500/30"
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
              <RotateCcw className="h-4 w-4" />
              回滚到此版本
            </span>
          </button>
        </div>
      ) : (
        <div className="h-full flex flex-col items-center justify-center text-slate-500 p-8 text-center">
          <FileText className="h-12 w-12 mb-3 opacity-30" />
          <p className="text-sm font-semibold">选择快照查看内容</p>
          <p className="text-xs mt-1 text-slate-600">从左侧时间轴选择版本</p>
        </div>
      )}
    </PanelContainer>
  );

  return (
    <AppLayout rightPanel={renderRightPanel()}>
      <div className="h-full flex flex-col bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
        <div className="shrink-0 border-b border-slate-700/50 bg-slate-900/80 backdrop-blur-sm px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div>
                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                  <GitCompare className="h-6 w-6 text-accent-400" />
                  版本历史中心
                </h1>
                <p className="text-sm text-slate-400 mt-0.5">
                  {currentProject?.name || '加载项目中...'} · 追踪所有变更记录
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-slate-800/50 border border-slate-700/50 cursor-pointer hover:bg-slate-800 transition-colors">
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={autoSnapshotEnabled}
                    onChange={(e) => setAutoSnapshotEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5 bg-slate-700 rounded-full peer-checked:bg-gradient-to-r peer-checked:from-accent-500 peer-checked:to-emerald-500 transition-all duration-300" />
                  <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow-md transition-all duration-300 peer-checked:translate-x-5" />
                </div>
                <div className="text-xs">
                  <p className="font-semibold text-white">自动快照</p>
                  {autoSnapshotEnabled && isCountingDown && (
                    <p className="text-accent-400 font-mono">{countdownDisplay}</p>
                  )}
                </div>
              </label>

              <button
                onClick={() => setSnapshotModalOpen(true)}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-accent-600 to-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-accent-500/25 transition-all hover:shadow-xl hover:shadow-accent-500/30"
              >
                <Camera className="h-4 w-4" />
                手动快照
              </button>

              <button className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-2.5 text-sm font-semibold text-slate-300 transition-all hover:bg-slate-700 hover:text-white">
                <Download className="h-4 w-4" />
                导出报告
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 flex overflow-hidden">
          {renderTimeline()}
          <div className="flex-1 overflow-hidden">{renderCenterPanel()}</div>
        </div>
      </div>

      <SnapshotModal
        open={snapshotModalOpen}
        onClose={() => setSnapshotModalOpen(false)}
        projectId={projectId}
        onSuccess={(id) => setSelectedSnapshotId(id)}
      />

      {showRollbackConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => setShowRollbackConfirm(false)}
          />
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl animate-in fade-in zoom-in-95 duration-300">
            <div className="p-6">
              <div className="flex items-start gap-4 mb-4">
                <div className="h-12 w-12 rounded-2xl bg-rose-500/15 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-6 w-6 text-rose-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white mb-1">确认回滚版本？</h3>
                  <p className="text-sm text-slate-400">
                    即将回滚到{' '}
                    <span className="text-white font-semibold">{selectedSnapshot?.version}</span>{' '}
                    {selectedSnapshot?.name}。当前未保存的变更将会丢失，此操作无法撤销。
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-slate-700/50 px-6 py-4 bg-slate-800/30">
              <button
                onClick={() => setShowRollbackConfirm(false)}
                className="rounded-xl border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-300 transition-all hover:bg-slate-700"
              >
                取消
              </button>
              <button
                onClick={handleRollback}
                disabled={versionLoading}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-500/25 transition-all hover:shadow-xl disabled:opacity-50"
              >
                {versionLoading ? (
                  <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                确认回滚
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
