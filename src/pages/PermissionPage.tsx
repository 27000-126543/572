import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Shield,
  Users,
  Search,
  Plus,
  Copy,
  Check,
  Link as LinkIcon,
  UserPlus,
  Trash2,
  MoreVertical,
  ChevronDown,
  Save,
  CheckCircle2,
  Sparkles,
  Layers,
  Pencil,
  Eye,
  User,
  FileText,
  Clock,
  Settings,
  BookOpen,
  X,
} from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { UserAvatar } from '../components/common/UserAvatar';
import { RoleBadge } from '../components/common/RoleBadge';
import { useAuthStore } from '../store/useAuthStore';
import { useProjectStore } from '../store/useProjectStore';
import { usePermission } from '../hooks/usePermission';
import { cn } from '../lib/utils';
import { formatDate, formatRelativeTime } from '../utils/format';
import type { UserRole } from '../types';

interface Member {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  joinedAt: string;
  lastActive: string;
  online: boolean;
  colorIndex?: number;
}

const ROLE_LABELS: Record<UserRole, string> = {
  admin: '管理员',
  designer: '设计师',
  reviewer: '审核者',
  guest: '访客',
};

type PermissionKey =
  | 'createProject'
  | 'deleteProject'
  | 'editProjectInfo'
  | 'exportProject'
  | 'editModel'
  | 'mapTexture'
  | 'addAnnotation'
  | 'editAnnotation'
  | 'submitComment'
  | 'resolveAnnotation'
  | 'compareVersion'
  | 'approvePublish'
  | 'createSnapshot'
  | 'rollbackVersion'
  | 'viewHistory'
  | 'exportVersion'
  | 'manageMembers'
  | 'managePermission'
  | 'systemSettings'
  | 'viewLogs';

interface PermissionGroup {
  name: string;
  icon: any;
  permissions: Array<{ key: PermissionKey; label: string }>;
}

const PERMISSION_GROUPS: PermissionGroup[] = [
  {
    name: '项目管理',
    icon: Layers,
    permissions: [
      { key: 'createProject', label: '创建项目' },
      { key: 'deleteProject', label: '删除项目' },
      { key: 'editProjectInfo', label: '编辑信息' },
      { key: 'exportProject', label: '导出项目' },
    ],
  },
  {
    name: '模型编辑',
    icon: Pencil,
    permissions: [
      { key: 'editModel', label: '编辑模型' },
      { key: 'mapTexture', label: '纹理映射' },
      { key: 'addAnnotation', label: '添加标注' },
      { key: 'editAnnotation', label: '编辑标注' },
    ],
  },
  {
    name: '审核审批',
    icon: Eye,
    permissions: [
      { key: 'submitComment', label: '提交批注' },
      { key: 'resolveAnnotation', label: '解决批注' },
      { key: 'compareVersion', label: '版本对比' },
      { key: 'approvePublish', label: '审批发布' },
    ],
  },
  {
    name: '版本管理',
    icon: Clock,
    permissions: [
      { key: 'createSnapshot', label: '创建快照' },
      { key: 'rollbackVersion', label: '回滚版本' },
      { key: 'viewHistory', label: '查看历史' },
      { key: 'exportVersion', label: '导出版本' },
    ],
  },
  {
    name: '系统管理',
    icon: Settings,
    permissions: [
      { key: 'manageMembers', label: '成员管理' },
      { key: 'managePermission', label: '权限配置' },
      { key: 'systemSettings', label: '系统设置' },
      { key: 'viewLogs', label: '查看日志' },
    ],
  },
];

const PRESETS: Record<string, Record<UserRole, boolean>> = {
  standard: {
    admin: true,
    designer: true,
    reviewer: true,
    guest: true,
  },
  strict: {
    admin: true,
    designer: true,
    reviewer: true,
    guest: true,
  },
  open: {
    admin: true,
    designer: true,
    reviewer: true,
    guest: true,
  },
};

function buildPresetMatrix(presetName: 'standard' | 'strict' | 'open'): Record<PermissionKey, Record<UserRole, boolean>> {
  const allKeys = PERMISSION_GROUPS.flatMap(g => g.permissions.map(p => p.key));
  const matrix = {} as Record<PermissionKey, Record<UserRole, boolean>>;

  allKeys.forEach(key => {
    matrix[key] = { admin: false, designer: false, reviewer: false, guest: false };
  });

  const setRole = (role: UserRole, keys: PermissionKey[]) => {
    keys.forEach(k => { if (matrix[k]) matrix[k][role] = true; });
  };

  if (presetName === 'standard') {
    setRole('admin', allKeys);
    setRole('designer', [
      'editProjectInfo', 'exportProject', 'editModel', 'mapTexture', 'addAnnotation', 'editAnnotation',
      'submitComment', 'resolveAnnotation', 'compareVersion', 'createSnapshot', 'viewHistory', 'exportVersion'
    ]);
    setRole('reviewer', [
      'exportProject', 'addAnnotation', 'submitComment', 'resolveAnnotation', 'compareVersion', 'viewHistory', 'exportVersion'
    ]);
    setRole('guest', ['viewHistory', 'exportVersion']);
  } else if (presetName === 'strict') {
    setRole('admin', allKeys);
    setRole('designer', [
      'editModel', 'mapTexture', 'addAnnotation', 'editAnnotation', 'submitComment', 'createSnapshot', 'viewHistory'
    ]);
    setRole('reviewer', ['submitComment', 'resolveAnnotation', 'compareVersion', 'viewHistory']);
    setRole('guest', ['viewHistory']);
  } else {
    setRole('admin', allKeys);
    setRole('designer', allKeys.filter(k => !['deleteProject', 'manageMembers', 'managePermission', 'systemSettings'].includes(k)));
    setRole('reviewer', allKeys.filter(k => !['deleteProject', 'createProject', 'rollbackVersion', 'manageMembers', 'managePermission', 'systemSettings', 'viewLogs', 'rollbackVersion'].includes(k)));
    setRole('guest', ['viewHistory', 'exportVersion', 'exportProject', 'compareVersion']);
  }

  return matrix;
}

const MOCK_MEMBERS: Member[] = [
  { id: '1', name: '张三', email: 'zhangsan@example.com', role: 'admin', joinedAt: '2024-01-01T10:00:00Z', lastActive: new Date().toISOString(), online: true, colorIndex: 0 },
  { id: '2', name: '李四', email: 'lisi@example.com', role: 'designer', joinedAt: '2024-01-05T14:30:00Z', lastActive: new Date(Date.now() - 3600000).toISOString(), online: true, colorIndex: 1 },
  { id: '3', name: '王五', email: 'wangwu@example.com', role: 'designer', joinedAt: '2024-01-10T09:15:00Z', lastActive: new Date(Date.now() - 86400000).toISOString(), online: false, colorIndex: 2 },
  { id: '4', name: '赵六', email: 'zhaoliu@example.com', role: 'reviewer', joinedAt: '2024-01-12T16:45:00Z', lastActive: new Date(Date.now() - 7200000).toISOString(), online: true, colorIndex: 3 },
  { id: '5', name: '孙七', email: 'sunqi@example.com', role: 'reviewer', joinedAt: '2024-01-15T11:20:00Z', lastActive: new Date(Date.now() - 172800000).toISOString(), online: false, colorIndex: 4 },
  { id: '6', name: '周八', email: 'zhouba@example.com', role: 'guest', joinedAt: '2024-01-18T13:10:00Z', lastActive: new Date(Date.now() - 259200000).toISOString(), online: false, colorIndex: 5 },
];

const SEARCH_USERS = [
  { id: 'u1', name: '陈九', email: 'chenjiu@example.com' },
  { id: 'u2', name: '吴十', email: 'wushi@example.com' },
  { id: 'u3', name: '郑十一', email: 'zheng11@example.com' },
];

export default function PermissionPage() {
  const { projectId = 'p1' } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const { requirePermission } = usePermission();
  const hasAccess = requirePermission('managePermission');

  const users = useAuthStore(s => s.users);
  const fetchUsers = useAuthStore(s => s.fetchUsers);
  const currentUser = useAuthStore(s => s.currentUser);

  const currentProject = useProjectStore(s => s.currentProject);
  const fetchProjects = useProjectStore(s => s.fetchProjects);
  const projects = useProjectStore(s => s.projects);
  const selectProject = useProjectStore(s => s.selectProject);
  const updateProject = useProjectStore(s => s.updateProject);

  const [members, setMembers] = useState<Member[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('designer');
  const [searchedUsers] = useState(SEARCH_USERS);
  const [openRoleMenu, setOpenRoleMenu] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);

  const [presetName, setPresetName] = useState<'standard' | 'strict' | 'open'>('standard');
  const initialMatrix = buildPresetMatrix('standard');
  const [permissionMatrix, setPermissionMatrix] = useState(initialMatrix);

  useEffect(() => {
    if (!hasAccess) {
      navigate('/403', { replace: true });
      return;
    }
    fetchUsers();
    if (!currentProject || currentProject.id !== projectId) {
      fetchProjects().then(() => {
        const proj = projects.find(p => p.id === projectId);
        if (proj) selectProject(proj.id);
      });
    }
  }, [projectId, hasAccess, navigate, fetchUsers, currentProject, fetchProjects, projects, selectProject]);

  useEffect(() => {
    if (!currentProject || currentProject.id !== projectId) return;
    const allUsers = [...users, ...MOCK_MEMBERS.map(mm => ({ id: mm.id, name: mm.name, email: mm.email, role: mm.role as UserRole, avatar: '', color: '', online: mm.online, lastActive: new Date(mm.lastActive) }))];
    const built: Member[] = [];
    currentProject.memberIds.forEach((mid, idx) => {
      const fromAuth = allUsers.find(u => u.id === mid);
      const fromMock = MOCK_MEMBERS.find(m => m.id === mid);
      if (fromMock) {
        built.push(fromMock);
      } else if (fromAuth) {
        built.push({
          id: mid,
          name: fromAuth.name,
          email: fromAuth.email,
          role: fromAuth.role,
          joinedAt: new Date().toISOString(),
          lastActive: new Date().toISOString(),
          online: fromAuth.online,
          colorIndex: idx,
        });
      }
    });
    setMembers(built.length > 0 ? built : MOCK_MEMBERS);
  }, [projectId, currentProject?.id, users.length]);

  const persistMemberIds = (arr: Member[]) => {
    if (currentProject) {
      updateProject(currentProject.id, { memberIds: arr.map(m => m.id) });
    }
  };

  const isOwner = currentUser?.id === '1';

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const handleAddMember = (user: typeof SEARCH_USERS[number]) => {
    if (members.find(m => m.id === user.id)) {
      showToast('该用户已是项目成员');
      return;
    }
    const newMember: Member = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: selectedRole,
      joinedAt: new Date().toISOString(),
      lastActive: new Date().toISOString(),
      online: false,
      colorIndex: members.length,
    };
    const next = [...members, newMember];
    setMembers(next);
    persistMemberIds(next);
    setSearchQuery('');
    showToast(`已添加 ${user.name} 为${ROLE_LABELS[selectedRole]}`);
  };

  const handleChangeRole = (memberId: string, newRole: UserRole) => {
    const next = members.map(m => m.id === memberId ? { ...m, role: newRole } : m);
    setMembers(next);
    setOpenRoleMenu(null);
    showToast('角色已更新');
  };

  const handleRemoveMember = (memberId: string) => {
    if (memberId === '1') {
      showToast('项目创建者不可移除');
      return;
    }
    const next = members.filter(m => m.id !== memberId);
    setMembers(next);
    persistMemberIds(next);
    showToast('成员已移除');
  };

  const handleCopyInvite = () => {
    navigator.clipboard.writeText(`https://vizcollab.app/invite/${projectId}`).then(() => {
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 2000);
    });
  };

  const handlePresetChange = (preset: 'standard' | 'strict' | 'open') => {
    setPresetName(preset);
    setPermissionMatrix(buildPresetMatrix(preset));
  };

  const togglePermission = (key: PermissionKey, role: UserRole) => {
    setPermissionMatrix(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        [role]: !prev[key][role],
      },
    }));
  };

  const handleSavePermissions = () => {
    showToast('权限配置已保存');
  };

  const filteredSearch = searchedUsers.filter(
    u => !members.find(m => m.id === u.id) &&
    (u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
     u.email.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const CustomCheckbox = ({ checked, onChange, disabled }: { checked: boolean; onChange: () => void; disabled?: boolean }) => (
    <button
      onClick={onChange}
      disabled={disabled}
      className={cn(
        'h-5 w-5 rounded-md border-2 flex items-center justify-center transition-all duration-200',
        disabled
          ? 'border-slate-600 bg-slate-800/50 opacity-50 cursor-not-allowed'
          : checked
          ? 'border-accent-400 bg-gradient-to-br from-accent-500 to-emerald-500 shadow-md shadow-accent-500/30'
          : 'border-slate-600 bg-slate-800/50 hover:border-accent-500/50'
      )}
    >
      {checked && <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />}
    </button>
  );

  return (
    <AppLayout>
      <div className="min-h-full bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                <Shield className="h-7 w-7 text-accent-400" />
                权限与成员管理
              </h1>
              <p className="text-slate-400 mt-1 text-sm">
                {currentProject?.name || '加载项目中...'} · 管理项目成员和权限配置
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-5">
              <div className="rounded-3xl border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-700/50 bg-slate-800/30">
                  <div className="flex items-center gap-2">
                    <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
                      <UserPlus className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white">添加成员</h3>
                      <p className="text-xs text-slate-400">搜索并添加新成员</p>
                    </div>
                  </div>
                </div>
                <div className="p-5 space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="搜索用户姓名或邮箱..."
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-700 bg-slate-800/50 text-sm text-white placeholder:text-slate-500 outline-none focus:border-accent-500/50 focus:ring-2 focus:ring-accent-500/10 transition-all"
                    />
                  </div>

                  {searchQuery && filteredSearch.length > 0 && (
                    <div className="rounded-xl border border-slate-700/50 bg-slate-800/30 overflow-hidden max-h-48 overflow-y-auto">
                      {filteredSearch.map(user => (
                        <button
                          key={user.id}
                          onClick={() => handleAddMember(user)}
                          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-700/40 transition-colors border-b border-slate-700/30 last:border-b-0"
                        >
                          <UserAvatar name={user.name} size="md" showTooltip={false} />
                          <div className="flex-1 text-left min-w-0">
                            <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                            <p className="text-xs text-slate-400 truncate">{user.email}</p>
                          </div>
                          <Plus className="h-4 w-4 text-accent-400" />
                        </button>
                      ))}
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-semibold text-slate-400 mb-2 block">分配角色</label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['designer', 'reviewer', 'guest'] as UserRole[]).map(role => (
                        <button
                          key={role}
                          onClick={() => setSelectedRole(role)}
                          className={cn(
                            'flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all border',
                            selectedRole === role
                              ? 'bg-accent-500/20 border-accent-500/50 text-accent-300'
                              : 'bg-slate-800/30 border-slate-700/50 text-slate-400 hover:text-white hover:border-slate-600'
                          )}
                        >
                          {ROLE_LABELS[role]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-700/50 bg-slate-800/30">
                  <div className="flex items-center gap-2">
                    <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-500 flex items-center justify-center">
                      <LinkIcon className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white">邀请链接</h3>
                      <p className="text-xs text-slate-400">通过链接邀请成员</p>
                    </div>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-3 text-xs font-mono text-slate-300 truncate">
                      https://vizcollab.app/invite/{projectId}
                    </div>
                    <button
                      onClick={handleCopyInvite}
                      className={cn(
                        'h-11 w-11 shrink-0 rounded-xl flex items-center justify-center transition-all',
                        inviteCopied
                          ? 'bg-emerald-500/20 border border-emerald-500/50 text-emerald-400'
                          : 'bg-slate-800 border border-slate-700 text-slate-400 hover:text-white hover:border-accent-500/50'
                      )}
                    >
                      {inviteCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 mt-3">
                    链接有效期 7 天，任何人通过链接加入自动获得访客权限
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2">
              <div className="rounded-3xl border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-700/50 bg-slate-800/30 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
                      <Users className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white">项目成员</h3>
                      <p className="text-xs text-slate-400">共 {members.length} 位成员</p>
                    </div>
                  </div>
                </div>
                <div className="p-5">
                  <div className="grid grid-cols-4 md:grid-cols-3 sm:grid-cols-2 xs:grid-cols-1 gap-4">
                    {members.map(member => (
                      <div
                        key={member.id}
                        className="group relative rounded-2xl border border-slate-700/50 bg-slate-800/30 p-4 hover:bg-slate-800/60 hover:border-slate-600/60 transition-all"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <UserAvatar
                            name={member.name}
                            role={member.role}
                            size="lg"
                            online={member.online}
                            showTooltip={false}
                            colorIndex={member.colorIndex}
                          />
                          {member.id !== '1' && (
                            <div className="relative">
                              <button
                                onClick={() => setOpenRoleMenu(openRoleMenu === member.id ? null : member.id)}
                                className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-white hover:bg-slate-700/60 transition-all opacity-0 group-hover:opacity-100"
                              >
                                <MoreVertical className="h-4 w-4" />
                              </button>
                              {openRoleMenu === member.id && (
                                <>
                                  <div
                                    className="fixed inset-0 z-40"
                                    onClick={() => setOpenRoleMenu(null)}
                                  />
                                  <div className="absolute right-0 top-9 z-50 w-36 rounded-xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden py-1 animate-in fade-in zoom-in-95 duration-150">
                                    {(['admin', 'designer', 'reviewer', 'guest'] as UserRole[]).map(role => (
                                      <button
                                        key={role}
                                        onClick={() => handleChangeRole(member.id, role)}
                                        className={cn(
                                          'w-full flex items-center gap-2 px-3 py-2 text-xs transition-colors',
                                          member.role === role
                                            ? 'bg-accent-500/15 text-accent-300'
                                            : 'text-slate-300 hover:bg-slate-800'
                                        )}
                                      >
                                        {member.role === role && <Check className="h-3.5 w-3.5" />}
                                        <span className={member.role === role ? '' : 'ml-5.5'}>
                                          {ROLE_LABELS[role]}
                                        </span>
                                      </button>
                                    ))}
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="mb-2">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <h4 className="text-sm font-bold text-white truncate">{member.name}</h4>
                            {member.id === '1' && (
                              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                            )}
                          </div>
                          <p className="text-xs text-slate-500 truncate">{member.email}</p>
                        </div>

                        <div className="mb-3">
                          <RoleBadge role={member.role} size="sm" />
                        </div>

                        <div className="flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-700/40">
                          <span>
                            <Clock className="h-3 w-3 inline mr-1" />
                            {formatRelativeTime(member.lastActive)}
                          </span>
                          {member.id !== '1' && (
                            <button
                              onClick={() => handleRemoveMember(member.id)}
                              className="flex items-center gap-1 text-rose-400 hover:text-rose-300 transition-colors opacity-0 group-hover:opacity-100"
                              title="移除成员"
                            >
                              <Trash2 className="h-3 w-3" />
                              移除
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-700/50 bg-slate-900/60 backdrop-blur-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-700/50 bg-slate-800/30">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center">
                    <BookOpen className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">权限矩阵配置</h3>
                    <p className="text-sm text-slate-400">勾选各角色对应的功能权限</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {([
                    { key: 'standard', label: '标准协作' },
                    { key: 'strict', label: '严格审批' },
                    { key: 'open', label: '开放模式' },
                  ] as const).map(preset => (
                    <button
                      key={preset.key}
                      onClick={() => handlePresetChange(preset.key)}
                      className={cn(
                        'px-4 py-2 rounded-xl text-xs font-semibold transition-all border',
                        presetName === preset.key
                          ? 'bg-gradient-to-r from-accent-600 to-emerald-500 border-transparent text-white shadow-lg shadow-accent-500/20'
                          : 'bg-slate-800/50 border-slate-700/50 text-slate-400 hover:text-white hover:border-slate-600'
                      )}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="sticky top-0 z-10 bg-slate-900/95 backdrop-blur-sm">
                  <tr className="border-b border-slate-700/50">
                    <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-400 sticky left-0 bg-slate-900/95 backdrop-blur-sm min-w-[200px]">
                      功能模块
                    </th>
                    {(['admin', 'designer', 'reviewer', 'guest'] as UserRole[]).map(role => (
                      <th key={role} className="px-4 py-4 text-center">
                        <div className="flex justify-center">
                          <RoleBadge role={role} size="sm" />
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PERMISSION_GROUPS.flatMap((group, gi) => [
                    <tr key={`group-${gi}`} className="bg-slate-800/20">
                      <td
                        colSpan={5}
                        className="px-6 py-3 sticky left-0 bg-slate-800/20"
                      >
                        <div className="flex items-center gap-2">
                          <group.icon className="h-4 w-4 text-accent-400" />
                          <span className="text-xs font-bold uppercase tracking-wider text-accent-400">
                            {group.name}
                          </span>
                        </div>
                      </td>
                    </tr>,
                    ...group.permissions.map(perm => (
                      <tr
                        key={perm.key}
                        className="border-b border-slate-700/30 hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="px-6 py-3.5 text-sm text-slate-300 sticky left-0 bg-slate-900/80 backdrop-blur-sm">
                          <span className="ml-6">{perm.label}</span>
                        </td>
                        {(['admin', 'designer', 'reviewer', 'guest'] as UserRole[]).map(role => (
                          <td key={role} className="px-4 py-3.5">
                            <div className="flex justify-center">
                              <CustomCheckbox
                                checked={permissionMatrix[perm.key]?.[role] ?? false}
                                onChange={() => togglePermission(perm.key, role)}
                                disabled={role === 'admin' && perm.key !== 'viewLogs'}
                              />
                            </div>
                          </td>
                        ))}
                      </tr>
                    ))
                  ])}
                </tbody>
              </table>
            </div>

            <div className="px-6 py-4 border-t border-slate-700/50 flex items-center justify-between bg-slate-800/30">
              <div className="text-xs text-slate-500">
                提示：管理员默认拥有所有权限，灰色选项不可修改
              </div>
              <button
                onClick={handleSavePermissions}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-accent-600 to-emerald-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-accent-500/25 transition-all hover:shadow-xl hover:shadow-accent-500/30"
              >
                <Save className="h-4 w-4" />
                保存配置
              </button>
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/15 backdrop-blur-md px-5 py-3 shadow-2xl">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <span className="text-sm font-semibold text-emerald-300">{toast}</span>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
