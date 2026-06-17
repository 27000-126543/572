import { useState, useEffect, type ReactNode, type ComponentType, type SVGProps } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '../../lib/utils';
import { ProgressRing } from './ProgressRing';

interface StatCardProps {
  title: string;
  value: number;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
  trend?: {
    value: number;
    label?: string;
  };
  suffix?: string;
  prefix?: string;
  progress?: number;
  color?: 'primary' | 'accent' | 'emerald' | 'amber' | 'rose' | 'violet';
  className?: string;
  iconNode?: ReactNode;
  animated?: boolean;
}

const colorMap: Record<
  string,
  {
    iconBg: string;
    iconText: string;
    glow: string;
    trendUp: string;
    trendDown: string;
  }
> = {
  primary: {
    iconBg: 'bg-primary-100 dark:bg-primary-900/30',
    iconText: 'text-primary-600 dark:text-primary-400',
    glow: 'rgba(58, 100, 196, 0.15)',
    trendUp: 'text-primary-600 dark:text-primary-400',
    trendDown: 'text-red-600 dark:text-red-400',
  },
  accent: {
    iconBg: 'bg-accent-100 dark:bg-accent-900/30',
    iconText: 'text-accent-600 dark:text-accent-400',
    glow: 'rgba(0, 212, 170, 0.15)',
    trendUp: 'text-accent-600 dark:text-accent-400',
    trendDown: 'text-red-600 dark:text-red-400',
  },
  emerald: {
    iconBg: 'bg-emerald-100 dark:bg-emerald-900/30',
    iconText: 'text-emerald-600 dark:text-emerald-400',
    glow: 'rgba(16, 185, 129, 0.15)',
    trendUp: 'text-emerald-600 dark:text-emerald-400',
    trendDown: 'text-red-600 dark:text-red-400',
  },
  amber: {
    iconBg: 'bg-amber-100 dark:bg-amber-900/30',
    iconText: 'text-amber-600 dark:text-amber-400',
    glow: 'rgba(245, 158, 11, 0.15)',
    trendUp: 'text-amber-600 dark:text-amber-400',
    trendDown: 'text-red-600 dark:text-red-400',
  },
  rose: {
    iconBg: 'bg-rose-100 dark:bg-rose-900/30',
    iconText: 'text-rose-600 dark:text-rose-400',
    glow: 'rgba(244, 63, 94, 0.15)',
    trendUp: 'text-rose-600 dark:text-rose-400',
    trendDown: 'text-red-600 dark:text-red-400',
  },
  violet: {
    iconBg: 'bg-violet-100 dark:bg-violet-900/30',
    iconText: 'text-violet-600 dark:text-violet-400',
    glow: 'rgba(139, 92, 246, 0.15)',
    trendUp: 'text-violet-600 dark:text-violet-400',
    trendDown: 'text-red-600 dark:text-red-400',
  },
};

function useCountUp(target: number, duration = 800, animated = true) {
  const [count, setCount] = useState(animated ? 0 : target);

  useEffect(() => {
    if (!animated) {
      setCount(target);
      return;
    }

    let startTime: number | null = null;
    let animationFrame: number;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(eased * target));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    setCount(0);
    animationFrame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationFrame);
  }, [target, duration, animated]);

  return count;
}

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  suffix = '',
  prefix = '',
  progress,
  color = 'primary',
  className,
  iconNode,
  animated = true,
}: StatCardProps) {
  const colors = colorMap[color];
  const displayValue = useCountUp(value, 800, animated);

  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900',
        className
      )}
      style={{
        boxShadow: `0 1px 3px rgba(0,0,0,0.05), 0 20px 40px -20px ${colors.glow}`,
      }}
    >
      {progress !== undefined && (
        <div
          className="absolute -right-10 -top-10 transition-transform duration-500 group-hover:scale-110"
          style={{ opacity: 0.35 }}
        >
          <ProgressRing
            progress={progress}
            size={140}
            strokeWidth={8}
            color={color === 'primary' ? '#3a64c4' : color === 'accent' ? '#00d4aa' : '#10b981'}
            showLabel={false}
          />
        </div>
      )}

      <div className="relative z-10 flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {prefix}
            {displayValue.toLocaleString()}
            {suffix}
          </p>

          {trend && (
            <div className="mt-3 flex items-center gap-1.5">
              {trend.value >= 0 ? (
                <TrendingUp className={cn('h-4 w-4', colors.trendUp)} strokeWidth={2.5} />
              ) : (
                <TrendingDown className={cn('h-4 w-4', colors.trendDown)} strokeWidth={2.5} />
              )}
              <span
                className={cn(
                  'text-sm font-semibold',
                  trend.value >= 0 ? colors.trendUp : colors.trendDown
                )}
              >
                {trend.value >= 0 ? '+' : ''}
                {trend.value}%
              </span>
              {trend.label && (
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  {trend.label}
                </span>
              )}
            </div>
          )}
        </div>

        <div
          className={cn(
            'flex h-12 w-12 items-center justify-center rounded-2xl transition-all duration-300 group-hover:scale-110',
            colors.iconBg
          )}
        >
          {iconNode ?? (Icon && <Icon className={cn('h-6 w-6', colors.iconText)} strokeWidth={2} />)}
        </div>
      </div>

      {progress !== undefined && (
        <div className="relative z-10 mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out"
            style={{
              width: `${Math.min(100, Math.max(0, progress))}%`,
              background: color === 'primary'
                ? 'linear-gradient(90deg, #3a64c4, #5985e8)'
                : color === 'accent'
                ? 'linear-gradient(90deg, #00d4aa, #3cf5cc)'
                : color === 'emerald'
                ? 'linear-gradient(90deg, #10b981, #34d399)'
                : color === 'amber'
                ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                : color === 'rose'
                ? 'linear-gradient(90deg, #f43f5e, #fb7185)'
                : 'linear-gradient(90deg, #8b5cf6, #a78bfa)',
            }}
          />
        </div>
      )}
    </div>
  );
}
