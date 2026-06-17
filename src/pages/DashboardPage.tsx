import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  PlayCircle,
  Clock,
  MessageSquare,
  Plus,
  Search,
  Star,
  StarOff,
  Network,
  Box,
  MoreHorizontal,
  FolderPlus,
  MessageCircle,
  Camera,
  FileText,
  Users,
  ChevronRight,
  CalendarClock,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { AppLayout } from '../components/layout/AppLayout';
import { PanelContainer } from '../components/layout/PanelContainer';
import { StatCard } from '../components/common/StatCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { UserAvatar } from '../components/common/UserAvatar';
import { CreateProjectModal } from '../components/modals/CreateProjectModal';
import { useProjectStore } from '../store/useProjectStore';
import { useAuthStore } from '../store/useAuthStore';
import { formatRelativeTime } from '../utils/format';
import type { ProjectStatus } from '../types';

type StoreProject = ReturnType<typeof useProjectStore.getState>['projects'][number];
type TabKey = 'all' | ProjectStatus;

const TABS: { key: TabKey; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'draft', label: '草稿' },
  { key: 'active', label: '进行中' },
  { key: 'reviewing', label: '审核中' },
  { key: 'published', label: '已发布' },
  { key: 'archived', label: '已归档' },
];

const THUMB_GRADIENTS = [
  'from-cyan-500/20 via-blue-500/15 to-purple-500/20',
  'from-emerald-500/20 via-teal-500/15 to-cyan-500/20',
  'from-violet-500/20 via-purple-500/15 to-pink-500/20',
  'from-amber-500/20 via-orange-500/15 to-rose-500/20',
  'from-indigo-500/20 via-blue-500/15 to-cyan-500/20',
  'from-rose-500/20 via-red-500/15 to-orange-500/20',
];

interface ActivityItem {
  id: string;
  icon: typeof FolderPlus;
  color: string;
  title: string;
  description: string;
  time: string;
}

const MOCK_USERS = [
  { id: '1', name: '张工程师', role: 'designer' as const },
  { id: '2', name: '李设计师', role: 'designer' as const },
  { id: '3', name: '王审核员', role: 'reviewer' as const },
  { id: '4', name: '赵管理员', role: 'admin' as const },
  { id: '5', name: '陈访客', role: 'guest' as const },
  { id: '6', name: '刘协作', role: 'designer' as const },
];

function ProjectCard({
  project,
  gradientIdx,
  allUsers,
  onEnterTopology,
  onEnter3D,
}: {
  project: StoreProject;
  gradientIdx: number;
  allUsers: Array<{ id: string; name: string; role: 'admin' | 'designer' | 'reviewer' | 'guest' }>;
  onEnterTopology: (id: string) => void;
  onEnter3D: (id: string) => void;
}) {
  const [favorited, setFavorited] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const navigate = useNavigate();

  const members = allUsers.filter(u => project.memberIds.includes(u.id));
  const displayMembers = members.slice(0, 5);
  const extraCount = Math.max(0, members.length - 5);

  const sceneCount = project.stats?.sceneCount ?? 0;
  const annotationCount = project.stats?.annotationCount ?? 0;
  const versionCount = Math.max(1, project.stats?.versionCount ?? 1);

  return (
    <div
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl dark:border-slate-800 dark:bg-slate-900',
      )}
    >
      <div className="relative h-36 overflow-hidden">
        {project.thumbnail ? (
          <img
            src={project.thumbnail}
            alt={project.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        ) : null}
        <div className={cn('absolute inset-0 bg-gradient-to-br transition-opacity duration-300', project.thumbnail ? 'opacity-60' : '', THUMB_GRADIENTS[gradientIdx % THUMB_GRADIENTS.length])}>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.18),transparent_50%)]" />
          <div className="absolute inset-0 backdrop-blur-[2px]" />
        </div>

        {!project.thumbnail && (
          <svg className="absolute inset-0 h-full w-full opacity-20" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice">
            <g stroke="currentColor" strokeWidth="0.8" fill="none" className="text-white">
              <polygon points="80,140 140,100 200,140 140,180" />
              <polygon points="140,100 200,60 260,100 200,140" />
              <polygon points="200,140 260,100 320,140 260,180" />
              <polyline points="80,140 140,180 200,140 260,180 320,140" />
              <polyline points="140,100 200,60 260,100" />
            </g>
          </svg>
        )}

        <div className="absolute left-4 top-4">
          <StatusBadge status={project.status as ProjectStatus} size="md" />
        </div>

        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setFavorited(!favorited); }}
          className={cn(
            'absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-all duration-200',
            favorited
              ? 'bg-amber-400/90 text-white shadow-lg shadow-amber-500/30'
              : 'bg-black/20 text-white/80 hover:bg-black/30 hover:text-white'
          )}
        >
          {favorited ? <Star className="h-4 w-4 fill-current" /> : <StarOff className="h-4 w-4" />}
        </button>

        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/40 to-transparent" />
      </div>

      <div className="relative flex flex-1 flex-col p-5">
        <h3 className="line-clamp-1 text-base font-bold text-slate-900 transition-colors group-hover:text-primary-600 dark:text-white dark:group-hover:text-primary-400">
          {project.name}
        </h3>
        <p className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {project.description || '暂无项目描述，点击进入查看项目详情和协作内容。'}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <Box className="h-3 w-3" />
            {sceneCount} 场景
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-cyan-50 px-2.5 py-1 text-[11px] font-semibold text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-400">
            <MessageSquare className="h-3 w-3" />
            {annotationCount} 标注
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-700 dark:bg-violet-950/40 dark:text-violet-400">
            <FileText className="h-3 w-3" />
            v{versionCount}.0
          </span>
        </div>

        <div className="mt-5 flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="flex -space-x-2">
              {displayMembers.map((u, idx) => (
                <div key={u.id} className="ring-2 ring-white dark:ring-slate-900 rounded-full">
                  <UserAvatar name={u.name} role={u.role} size="sm" showTooltip colorIndex={idx} />
                </div>
              ))}
              {extraCount > 0 && (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-[11px] font-bold text-slate-600 ring-2 ring-white dark:bg-slate-700 dark:text-slate-300 dark:ring-slate-900">
                  +{extraCount}
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <CalendarClock className="h-3 w-3" />
            <span>{formatRelativeTime(project.updatedAt)}</span>
          </div>
        </div>
      </div>

      <div className="absolute right-4 bottom-[88px] z-20 flex gap-2 opacity-0 transition-all duration-300 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0">
        <button
          type="button"
          onClick={() => onEnterTopology(project.id)}
          className="flex h-9 items-center gap-1.5 rounded-xl bg-white/95 px-3 text-xs font-semibold text-slate-700 shadow-lg ring-1 ring-slate-200 backdrop-blur transition-all hover:bg-primary-50 hover:text-primary-600 hover:ring-primary-200 dark:bg-slate-800/95 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-primary-950/40 dark:hover:text-primary-400"
        >
          <Network className="h-3.5 w-3.5" />
          拓扑
        </button>
        <button
          type="button"
          onClick={() => onEnter3D(project.id)}
          className="flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 px-3 text-xs font-semibold text-white shadow-lg shadow-cyan-500/25 transition-all hover:shadow-xl hover:shadow-cyan-500/35"
        >
          <Box className="h-3.5 w-3.5" />
          3D 视口
        </button>
        <div className="relative">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
            onBlur={() => setTimeout(() => setShowMenu(false), 150)}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/95 text-slate-500 shadow-lg ring-1 ring-slate-200 backdrop-blur transition-all hover:bg-slate-50 hover:text-slate-700 dark:bg-slate-800/95 dark:text-slate-400 dark:ring-slate-700 dark:hover:text-slate-200"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {showMenu && (
            <div className="absolute right-0 top-10 z-50 w-36 overflow-hidden rounded-xl bg-white shadow-2xl ring-1 ring-slate-200 animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-150 dark:bg-slate-800 dark:ring-slate-700">
              <button type="button" className="flex w-full items-center gap-2 px-3 py-2.5 text-xs text-slate-600 transition-colors hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700">
                <Users className="h-3.5 w-3.5" /> 成员管理
              </button>
              <button type="button" className="flex w-full items-center gap-2 px-3 py-2.5 text-xs text-slate-600 transition-colors hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700">
                <FileText className="h-3.5 w-3.5" /> 项目设置
              </button>
              <div className="h-px bg-slate-100 dark:bg-slate-700" />
              <button type="button" className="flex w-full items-center gap-2 px-3 py-2.5 text-xs text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30">
                归档项目
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ActivityTimeline() {
  const activities: ActivityItem[] = useMemo(() => [
    { id: '1', icon: FolderPlus, color: 'text-cyan-500 bg-cyan-50 dark:bg-cyan-950/40', title: '创建新项目', description: '智能工厂可视化 v2', time: '5 分钟前' },
    { id: '2', icon: MessageCircle, color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/40', title: '添加新批注', description: '张工 在 生产线A-01 回复了您', time: '23 分钟前' },
    { id: '3', icon: Camera, color: 'text-violet-500 bg-violet-50 dark:bg-violet-950/40', title: '版本快照', description: '自动快照 v3.2.1 已生成', time: '1 小时前' },
    { id: '4', icon: FileText, color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/40', title: '审核通过', description: '机械臂装配方案 已发布', time: '3 小时前' },
    { id: '5', icon: Users, color: 'text-rose-500 bg-rose-50 dark:bg-rose-950/40', title: '成员加入', description: '陈访客 加入了 3 个项目', time: '昨天' },
  ], []);

  return (
    <div className="flex flex-col">
      <ol className="relative ml-2 border-l-2 border-slate-100 py-3 dark:border-slate-800">
        {activities.map((a, idx) => {
          const Icon = a.icon;
          return (
            <li key={a.id} className="relative mb-5 pl-6 last:mb-0">
              <span className={cn('absolute -left-[13px] top-0 flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-white dark:ring-slate-900', a.color)}>
                <Icon className="h-3 w-3" strokeWidth={2.5} />
              </span>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{a.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500 line-clamp-1 dark:text-slate-400">{a.description}</p>
                </div>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">{a.time}</p>
              {idx < activities.length - 1 && <div className="mt-4" />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const fetchProjects = useProjectStore((s) => s.fetchProjects);
  const projects = useProjectStore((s) => s.projects);
  const loading = useProjectStore((s) => s.loading);
  const currentUser = useAuthStore((s) => s.currentUser);
  const { users, fetchUsers } = useAuthStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    fetchProjects();
    if (users.length === 0) fetchUsers();
  }, [fetchProjects, fetchUsers, users.length]);

  const allUsers = useMemo(() => [...users, ...MOCK_USERS.filter(mu => !users.some(u => u.id === mu.id))], [users]);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const matchesSearch = !searchQuery.trim()
        || p.name.toLowerCase().includes(searchQuery.toLowerCase())
        || (p.description?.toLowerCase() || '').includes(searchQuery.toLowerCase());
      const matchesTab = activeTab === 'all' || p.status === activeTab;
      return matchesSearch && matchesTab;
    });
  }, [projects, searchQuery, activeTab]);

  const stats = useMemo(() => {
    const statusMap = projects.reduce(
      (acc, p) => { acc[p.status] = (acc[p.status] || 0) + 1; return acc; },
      {} as Record<string, number>,
    );
    return {
      total: projects.length,
      active: statusMap['active'] || 0,
      reviewing: statusMap['reviewing'] || 0,
      annotations: projects.reduce((sum, p) => sum + ((p.id.charCodeAt(1) * 3) % 40 + 5), 0),
    };
  }, [projects]);

  const handleEnterTopology = (projectId: string) => {
    navigate(`/project/${projectId}/topology`);
  };

  const handleEnter3D = (projectId: string) => {
    const scenes = useProjectStore.getState().scenes;
    const sceneId = scenes.find((s) => s.projectId === projectId)?.id || 's1';
    navigate(`/project/${projectId}/scene/${sceneId}`);
  };

  return (
    <AppLayout
      rightPanel={
        <PanelContainer title="最近活动" defaultWidth={340}>
          <div className="p-5">
            <ActivityTimeline />
            <button
              type="button"
              className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-600 transition-all hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              查看全部动态
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </PanelContainer>
      }
    >
      <div className="min-h-full bg-gradient-to-b from-slate-50 to-white p-6 md:p-8 dark:from-slate-950 dark:to-slate-900">
        <div className="mx-auto max-w-7xl">
          <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="mb-1.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{currentUser?.name || '用户'}</span>
                <span>·</span>
                <span>欢迎回来 👋</span>
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl dark:text-white">
                项目总览
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                管理您的所有 3D 可视化协作项目
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜索项目名称、描述..."
                  className="w-full min-w-[260px] rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-slate-400 focus:border-primary-400 focus:ring-4 focus:ring-primary-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-primary-500 sm:w-[320px]"
                />
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary-600 to-accent-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-500/25 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary-500/35"
              >
                <Plus className="h-4 w-4 transition-transform duration-200 group-hover:rotate-90" />
                新建项目
              </button>
            </div>
          </div>

          <div className="mb-6 flex flex-wrap gap-2">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              const count = tab.key === 'all' ? projects.length : projects.filter((p) => p.status === tab.key).length;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    'relative inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-200',
                    isActive
                      ? 'bg-white text-primary-600 shadow-md ring-1 ring-slate-200 dark:bg-slate-800 dark:text-primary-400 dark:ring-slate-700'
                      : 'text-slate-500 hover:bg-white/60 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200'
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      'inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold',
                      isActive
                        ? 'bg-primary-100 text-primary-700 dark:bg-primary-950/60 dark:text-primary-400'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="项目总数"
              value={stats.total}
              icon={LayoutGrid}
              color="primary"
              trend={{ value: 12, label: '本月' }}
              progress={Math.min(100, stats.total * 10)}
            />
            <StatCard
              title="进行中"
              value={stats.active}
              icon={PlayCircle}
              color="amber"
              trend={{ value: 8, label: '较上周' }}
              progress={stats.active > 0 ? Math.min(100, (stats.active / stats.total) * 100) : 0}
            />
            <StatCard
              title="待审核"
              value={stats.reviewing}
              icon={Clock}
              color="accent"
              trend={{ value: -3, label: '较上周' }}
              progress={stats.reviewing > 0 ? Math.min(100, (stats.reviewing / stats.total) * 100) : 0}
            />
            <StatCard
              title="本月批注"
              value={stats.annotations}
              icon={MessageSquare}
              color="emerald"
              trend={{ value: 24, label: '环比' }}
              progress={Math.min(100, (stats.annotations / 200) * 100)}
            />
          </div>

          <div className="mb-4 flex items-center justify-between">
            <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {loading ? '加载中...' : `共 ${filteredProjects.length} 个项目`}
            </div>
          </div>

          {loading && filteredProjects.length === 0 ? (
            <div className="flex h-64 items-center justify-center">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-primary-500" />
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-200 bg-white/50 py-20 dark:border-slate-800 dark:bg-slate-900/30">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
                <LayoutGrid className="h-8 w-8 text-slate-400" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-700 dark:text-slate-200">暂无匹配项目</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {searchQuery ? '尝试调整搜索条件或筛选器' : '点击"新建项目"开始您的第一个协作项目'}
              </p>
              {!searchQuery && (
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary-600 to-accent-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-500/25"
                >
                  <Plus className="h-4 w-4" />
                  创建第一个项目
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredProjects.map((p, idx) => (
                <ProjectCard
                  key={p.id}
                  project={p}
                  gradientIdx={idx}
                  allUsers={allUsers}
                  onEnterTopology={handleEnterTopology}
                  onEnter3D={handleEnter3D}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <CreateProjectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={(pid) => handleEnterTopology(pid)}
      />
    </AppLayout>
  );
}
