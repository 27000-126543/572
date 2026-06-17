import { useState, type ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { SideNav } from './SideNav';
import { TopHeader } from './TopHeader';

interface AppLayoutProps {
  children: ReactNode;
  rightPanel?: ReactNode;
  className?: string;
}

export function AppLayout({ children, rightPanel, className }: AppLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [rightPanelOpen, setRightPanelOpen] = useState(!!rightPanel);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 dark:bg-slate-950">
      <SideNav collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

      <div className="flex flex-1 flex-col overflow-hidden">
        <TopHeader sidebarCollapsed={sidebarCollapsed} />

        <div className="flex flex-1 overflow-hidden">
          <main
            className={cn(
              'flex-1 overflow-auto transition-all duration-300',
              className
            )}
          >
            {children}
          </main>

          {rightPanel && rightPanelOpen && (
            <div className="animate-in slide-in-from-right duration-300">
              {rightPanel}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
