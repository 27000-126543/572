import { cn } from '../../lib/utils';
import type { ProjectStatus } from '../../types';

interface StatusBadgeProps {
  status: ProjectStatus | string;
  size?: 'sm' | 'md' | 'lg';
  showDot?: boolean;
  className?: string;
}

const statusConfig: Record<
  string,
  {
    label: string;
    bg: string;
    text: string;
    dot: string;
    border: string;
  }
> = {
  draft: {
    label: '草稿',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    dot: 'bg-slate-400',
    border: 'border-slate-200',
  },
  active: {
    label: '进行中',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    dot: 'bg-emerald-500',
    border: 'border-emerald-200',
  },
  reviewing: {
    label: '审阅中',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    dot: 'bg-amber-500',
    border: 'border-amber-200',
  },
  published: {
    label: '已发布',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    dot: 'bg-blue-500',
    border: 'border-blue-200',
  },
  archived: {
    label: '已归档',
    bg: 'bg-slate-50',
    text: 'text-slate-500',
    dot: 'bg-slate-400',
    border: 'border-slate-200',
  },
  pending: {
    label: '待处理',
    bg: 'bg-orange-50',
    text: 'text-orange-700',
    dot: 'bg-orange-500',
    border: 'border-orange-200',
  },
  running: {
    label: '运行中',
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    dot: 'bg-indigo-500',
    border: 'border-indigo-200',
  },
  success: {
    label: '成功',
    bg: 'bg-green-50',
    text: 'text-green-700',
    dot: 'bg-green-500',
    border: 'border-green-200',
  },
  failed: {
    label: '失败',
    bg: 'bg-red-50',
    text: 'text-red-700',
    dot: 'bg-red-500',
    border: 'border-red-200',
  },
};

const sizeClasses: Record<string, { badge: string; dot: string; text: string }> = {
  sm: {
    badge: 'gap-1 px-2 py-0.5',
    dot: 'h-1.5 w-1.5',
    text: 'text-[10px]',
  },
  md: {
    badge: 'gap-1.5 px-2.5 py-1',
    dot: 'h-2 w-2',
    text: 'text-xs',
  },
  lg: {
    badge: 'gap-2 px-3 py-1.5',
    dot: 'h-2.5 w-2.5',
    text: 'text-sm',
  },
};

export function StatusBadge({
  status,
  size = 'md',
  showDot = true,
  className,
}: StatusBadgeProps) {
  const config = statusConfig[status] || statusConfig.draft;
  const sizes = sizeClasses[size];

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-lg border font-medium',
        config.bg,
        config.text,
        config.border,
        sizes.badge,
        className
      )}
    >
      {showDot && (
        <span className="relative flex shrink-0">
          <span
            className={cn(
              'absolute inline-flex h-full w-full animate-ping rounded-full opacity-75',
              config.dot,
              status === 'active' || status === 'running' ? 'opacity-40' : 'opacity-0'
            )}
          />
          <span className={cn('relative inline-flex rounded-full', config.dot, sizes.dot)} />
        </span>
      )}
      <span className={cn('font-semibold', sizes.text)}>{config.label}</span>
    </span>
  );
}
