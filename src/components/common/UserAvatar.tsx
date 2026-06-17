import { useState, useRef, useEffect } from 'react';
import { cn } from '../../lib/utils';
import { getUserColor } from '../../utils/color';
import { RoleBadge } from './RoleBadge';
import type { UserRole } from '../../types';

interface UserAvatarProps {
  name: string;
  role?: UserRole;
  size?: 'sm' | 'md' | 'lg';
  online?: boolean;
  showTooltip?: boolean;
  className?: string;
  colorIndex?: number;
}

const sizeClasses: Record<
  string,
  {
    avatar: string;
    text: string;
    dot: string;
    dotOffset: string;
  }
> = {
  sm: {
    avatar: 'h-7 w-7',
    text: 'text-xs',
    dot: 'h-2 w-2',
    dotOffset: '-right-0.5 -bottom-0.5',
  },
  md: {
    avatar: 'h-9 w-9',
    text: 'text-sm',
    dot: 'h-2.5 w-2.5',
    dotOffset: '-right-0.5 -bottom-0.5',
  },
  lg: {
    avatar: 'h-12 w-12',
    text: 'text-base',
    dot: 'h-3 w-3',
    dotOffset: '-right-1 -bottom-1',
  },
};

export function UserAvatar({
  name,
  role,
  size = 'md',
  online = false,
  showTooltip = true,
  className,
  colorIndex,
}: UserAvatarProps) {
  const [showHover, setShowHover] = useState(false);
  const hoverRef = useRef<HTMLDivElement>(null);
  const sizes = sizeClasses[size];

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const color = getUserColor(colorIndex ?? (name.length * 7));

  return (
    <div
      ref={hoverRef}
      className="relative inline-block"
      onMouseEnter={() => showTooltip && setShowHover(true)}
      onMouseLeave={() => setShowHover(false)}
    >
      <div
        className={cn(
          'relative shrink-0 overflow-hidden rounded-xl font-bold text-white shadow-md transition-transform duration-200 hover:scale-105',
          sizes.avatar,
          className
        )}
        style={{ backgroundColor: color }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent" />
        <div className="relative flex h-full w-full items-center justify-center">
          <span className={cn('font-bold', sizes.text)}>{initials || 'U'}</span>
        </div>

        {online !== undefined && (
          <span
            className={cn(
              'absolute rounded-full border-2 border-white shadow-sm dark:border-slate-900',
              sizes.dot,
              sizes.dotOffset,
              online ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
            )}
          />
        )}
      </div>

      {showHover && showTooltip && (
        <div className="pointer-events-none absolute left-1/2 top-full z-50 mt-2 -translate-x-1/2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-xl animate-in fade-in zoom-in-95 duration-150 dark:border-slate-700 dark:bg-slate-800">
          <div className="text-center">
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              {name}
            </div>
            {role && (
              <div className="mt-1.5 flex justify-center">
                <RoleBadge role={role} size="sm" />
              </div>
            )}
          </div>
          <div className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-l border-t border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800" />
        </div>
      )}
    </div>
  );
}
