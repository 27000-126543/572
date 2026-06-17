import { useState, useRef, useEffect } from 'react';
import {
  useLocation,
  Link,
  useNavigate,
} from 'react-router-dom';
import {
  ChevronRight,
  Search,
  Bell,
  LogOut,
  User,
  Settings,
  ChevronsUpDown,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useTaskStore } from '../../store/useTaskStore';
import { useAuthStore } from '../../store/useAuthStore';
import { usePermission } from '../../hooks/usePermission';
import type { UserRole } from '../../types';

const ROLE_LABELS: Record<UserRole, string> = {
  admin: '管理员',
  designer: '设计师',
  reviewer: '审阅者',
  guest: '访客',
};

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'admin', label: '管理员' },
  { value: 'designer', label: '设计师' },
  { value: 'reviewer', label: '审阅者' },
  { value: 'guest', label: '访客' },
];

const BREADCRUMB_MAP: Record<string, string> = {
  '/dashboard': '仪表盘',
  '/topology': '拓扑管理',
  '/collaboration': '3D协作',
  '/versions': '版本历史',
  '/annotations': '批注中心',
  '/permissions': '权限管理',
};

interface TopHeaderProps {
  sidebarCollapsed?: boolean;
}

export function TopHeader({ sidebarCollapsed }: TopHeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const tasks = useTaskStore((state) => state.tasks);
  const { currentUser, role } = usePermission();
  const login = useAuthStore((state) => state.login);
  const logout = useAuthStore((state) => state.logout);

  const [searchFocused, setSearchFocused] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const roleDropdownRef = useRef<HTMLDivElement>(null);

  const pendingTasksCount = tasks.filter(
    (t) => t.status === 'running' || t.status === 'pending'
  ).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
      if (roleDropdownRef.current && !roleDropdownRef.current.contains(e.target as Node)) {
        setRoleDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getBreadcrumbs = () => {
    const path = location.pathname;
    const crumbs: { label: string; path?: string }[] = [{ label: '首页', path: '/' }];

    for (const [prefix, label] of Object.entries(BREADCRUMB_MAP)) {
      if (path.startsWith(prefix)) {
        crumbs.push({ label, path: prefix });
        break;
      }
    }

    return crumbs;
  };

  const breadcrumbs = getBreadcrumbs();
  const currentAuthUser = useAuthStore((state) => state.currentUser);

  const handleRoleSwitch = async (newRole: UserRole) => {
    await login(newRole);
    setRoleDropdownOpen(false);
    navigate('/dashboard');
  };

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white/80 px-6 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
      <div className="flex items-center gap-2">
        <nav className="flex items-center text-sm">
          {breadcrumbs.map((crumb, index) => (
            <span key={index} className="flex items-center">
              {index > 0 && (
                <ChevronRight className="mx-1 h-4 w-4 text-slate-400" />
              )}
              {crumb.path ? (
                <Link
                  to={crumb.path}
                  className={cn(
                    'transition-colors duration-150',
                    index === breadcrumbs.length - 1
                      ? 'font-semibold text-slate-900 dark:text-white'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                  )}
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-slate-500 dark:text-slate-400">
                  {crumb.label}
                </span>
              )}
            </span>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-4">
        <div
          className={cn(
            'relative flex items-center rounded-xl border transition-all duration-200',
            searchFocused
              ? 'w-80 border-primary-300 shadow-lg shadow-primary-500/10 dark:border-primary-600'
              : 'w-64 border-slate-200 dark:border-slate-700'
          )}
        >
          <Search className="absolute left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="搜索项目、场景、批注..."
            className="w-full bg-transparent py-2 pl-10 pr-4 text-sm outline-none placeholder:text-slate-400 dark:text-white"
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
          />
        </div>

        <button className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white">
          <Bell className="h-5 w-5" />
          {pendingTasksCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-rose-500 px-1 text-xs font-bold text-white shadow-lg shadow-red-500/30">
              {pendingTasksCount > 9 ? '9+' : pendingTasksCount}
            </span>
          )}
        </button>

        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-3 rounded-xl border border-slate-200 py-1.5 pl-1.5 pr-3 transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:border-slate-600 dark:hover:bg-slate-800"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 text-sm font-bold text-white shadow-md">
              {currentUser?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="hidden flex-col items-start sm:flex">
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                {currentUser?.name || '未登录'}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {ROLE_LABELS[role]}
              </span>
            </div>
            <ChevronsUpDown className="h-4 w-4 text-slate-400" />
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-500/10 animate-in fade-in slide-in-from-top-2 duration-200 dark:border-slate-700 dark:bg-slate-800">
              <div className="border-b border-slate-100 bg-gradient-to-br from-slate-50 to-white p-4 dark:border-slate-700 dark:from-slate-800 dark:to-slate-800">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 text-lg font-bold text-white shadow-lg">
                    {currentUser?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div className="flex flex-col">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {currentUser?.name || '未登录'}
                    </span>
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                      {currentUser?.email || ''}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-2">
                <div className="relative" ref={roleDropdownRef}>
                  <button
                    onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <span className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      切换角色
                    </span>
                    <span className="flex items-center gap-1.5 text-xs font-medium text-primary-600 dark:text-primary-400">
                      {ROLE_LABELS[role]}
                      <ChevronRight className={cn('h-3.5 w-3.5 transition-transform duration-200', roleDropdownOpen && 'rotate-90')} />
                    </span>
                  </button>
                  {roleDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full z-10 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg animate-in fade-in slide-in-from-top-1 duration-150 dark:border-slate-600 dark:bg-slate-700">
                      {ROLE_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => handleRoleSwitch(opt.value)}
                          className={cn(
                            'block w-full px-4 py-2 text-left text-sm transition-colors',
                            role === opt.value
                              ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'
                              : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-600'
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">
                  <Settings className="h-4 w-4" />
                  账户设置
                </button>
              </div>

              <div className="border-t border-slate-100 p-2 dark:border-slate-700">
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  退出登录
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
