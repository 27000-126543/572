import { Shield, Pencil, Eye, User } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { UserRole } from '../../types';

interface RoleBadgeProps {
  role: UserRole;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

const roleConfig: Record<
  UserRole,
  {
    label: string;
    icon: typeof Shield;
    gradient: string;
    text: string;
    border: string;
  }
> = {
  admin: {
    label: '管理员',
    icon: Shield,
    gradient: 'from-purple-500 to-indigo-600',
    text: 'text-white',
    border: 'border-purple-300/50',
  },
  designer: {
    label: '设计师',
    icon: Pencil,
    gradient: 'from-blue-500 to-cyan-500',
    text: 'text-white',
    border: 'border-blue-300/50',
  },
  reviewer: {
    label: '审阅者',
    icon: Eye,
    gradient: 'from-emerald-500 to-teal-500',
    text: 'text-white',
    border: 'border-emerald-300/50',
  },
  guest: {
    label: '访客',
    icon: User,
    gradient: 'from-slate-400 to-slate-500',
    text: 'text-white',
    border: 'border-slate-300/50',
  },
};

const sizeClasses: Record<string, { badge: string; icon: string; text: string }> = {
  sm: {
    badge: 'gap-1 px-2 py-0.5',
    icon: 'h-3 w-3',
    text: 'text-[10px]',
  },
  md: {
    badge: 'gap-1.5 px-2.5 py-1',
    icon: 'h-3.5 w-3.5',
    text: 'text-xs',
  },
  lg: {
    badge: 'gap-2 px-3 py-1.5',
    icon: 'h-4 w-4',
    text: 'text-sm',
  },
};

export function RoleBadge({
  role,
  size = 'md',
  showLabel = true,
  className,
}: RoleBadgeProps) {
  const config = roleConfig[role];
  const sizes = sizeClasses[size];
  const IconComponent = config.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-lg border bg-gradient-to-r font-medium shadow-sm backdrop-blur-sm',
        config.gradient,
        config.text,
        config.border,
        sizes.badge,
        className
      )}
    >
      <IconComponent className={cn(sizes.icon, 'shrink-0')} strokeWidth={2.5} />
      {showLabel && <span className={cn('font-semibold', sizes.text)}>{config.label}</span>}
    </span>
  );
}
