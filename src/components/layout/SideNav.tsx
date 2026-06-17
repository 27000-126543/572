import { useState, useMemo } from 'react';
import { NavLink, useLocation, useParams } from 'react-router-dom';
import {
  LayoutDashboard,
  Network,
  Box,
  Clock,
  MessageSquare,
  Shield,
  ChevronLeft,
  ChevronRight,
  Hexagon,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { usePermission } from '../../hooks/usePermission';
import { useProjectStore } from '../../store/useProjectStore';
import type { PermissionAction } from '../../utils/permission';

interface NavItem {
  key: string;
  pathTemplate: string;
  label: string;
  icon: typeof LayoutDashboard;
  permission?: PermissionAction;
  requiresProject?: boolean;
}

const navItems: NavItem[] = [
  { key: 'dashboard', pathTemplate: '/dashboard', label: '仪表盘', icon: LayoutDashboard },
  { key: 'topology', pathTemplate: '/project/{projectId}/topology', label: '拓扑管理', icon: Network, permission: 'editTopology', requiresProject: true },
  { key: 'scene', pathTemplate: '/project/{projectId}/scene/first', label: '3D协作', icon: Box, permission: 'editModel', requiresProject: true },
  { key: 'versions', pathTemplate: '/project/{projectId}/versions', label: '版本历史', icon: Clock, permission: 'createSnapshot', requiresProject: true },
  { key: 'annotations', pathTemplate: '/project/{projectId}/annotations', label: '批注中心', icon: MessageSquare, permission: 'addAnnotation', requiresProject: true },
  { key: 'permissions', pathTemplate: '/project/{projectId}/permissions', label: '权限管理', icon: Shield, permission: 'managePermission', requiresProject: true },
];

interface SideNavProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function SideNav({ collapsed, onToggle }: SideNavProps) {
  const location = useLocation();
  const { projectId: urlProjectId } = useParams<{ projectId: string }>();
  const { can } = usePermission();
  const { projects, currentProject } = useProjectStore();

  const activeProjectId = useMemo(() => {
    return urlProjectId || currentProject?.id || projects[0]?.id || '';
  }, [urlProjectId, currentProject, projects]);

  const firstSceneId = useMemo(() => {
    if (!activeProjectId) return '';
    const projectScenes = useProjectStore.getState().scenes.filter(s => s.projectId === activeProjectId);
    return projectScenes[0]?.id || '';
  }, [activeProjectId]);

  const buildPath = (item: NavItem): string => {
    if (!item.requiresProject || !activeProjectId) {
      return item.pathTemplate;
    }
    let path = item.pathTemplate.replace('{projectId}', activeProjectId);
    if (item.key === 'scene' && firstSceneId) {
      path = path.replace('/scene/first', `/scene/${firstSceneId}`);
    }
    return path;
  };

  const isNavActive = (item: NavItem): boolean => {
    if (item.key === 'dashboard') {
      return location.pathname === '/dashboard';
    }
    if (item.requiresProject && activeProjectId) {
      const basePath = `/project/${activeProjectId}/${item.key}`;
      return location.pathname.startsWith(basePath);
    }
    return false;
  };

  const visibleItems = navItems.filter(
    (item) => !item.permission || can(item.permission)
  );

  const isDisabled = (item: NavItem): boolean => {
    return item.requiresProject && !activeProjectId;
  };

  return (
    <aside
      className={cn(
        'relative flex flex-col border-r border-slate-200 bg-white transition-all duration-300 ease-in-out dark:border-slate-800 dark:bg-slate-900',
        collapsed ? 'w-16' : 'w-60'
      )}
    >
      <div
        className={cn(
          'flex h-16 items-center gap-3 border-b border-slate-200 px-4 dark:border-slate-800',
          collapsed && 'justify-center px-2'
        )}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 shadow-lg shadow-primary-500/20">
          <Hexagon className="h-5 w-5 text-white" strokeWidth={2.5} />
        </div>
        {!collapsed && (
          <div className="flex flex-col overflow-hidden">
            <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
              3D协作平台
            </span>
            <span className="truncate text-xs text-slate-500 dark:text-slate-400">
              Visual Studio
            </span>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto p-3">
        <ul className="space-y-1">
          {visibleItems.map((item) => {
            const isActive = isNavActive(item);
            const to = buildPath(item);
            const disabled = isDisabled(item);
            return (
              <li key={item.key}>
                <NavLink
                  to={disabled ? '#' : to}
                  onClick={(e) => disabled && e.preventDefault()}
                  className={cn(
                    'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200',
                    isActive
                      ? 'bg-gradient-to-r from-primary-500/15 to-accent-500/10 text-primary-700 dark:text-primary-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white',
                    collapsed && 'justify-center px-2',
                    disabled && 'opacity-40 cursor-not-allowed'
                  )}
                >
                  <item.icon
                    className={cn(
                      'h-5 w-5 shrink-0 transition-transform duration-200',
                      isActive && 'text-primary-600 dark:text-primary-400'
                    )}
                  />
                  {!collapsed && (
                    <span className="truncate">{item.label}</span>
                  )}
                  {!collapsed && isActive && (
                    <span className="ml-auto h-2 w-2 rounded-full bg-gradient-to-br from-primary-500 to-accent-500" />
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
        <button
          onClick={onToggle}
          className={cn(
            'flex w-full items-center justify-center rounded-lg py-2 text-slate-500 transition-all duration-200 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white',
            collapsed && 'rotate-180'
          )}
        >
          <ChevronLeft className="h-4 w-4" />
          {!collapsed && <span className="ml-2 text-xs">收起菜单</span>}
        </button>
      </div>
    </aside>
  );
}
