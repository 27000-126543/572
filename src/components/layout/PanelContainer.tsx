import { useState, useRef, useCallback, useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface PanelContainerProps {
  title: string;
  children: ReactNode;
  onClose?: () => void;
  defaultWidth?: number;
  className?: string;
  headerExtra?: ReactNode;
}

const MIN_WIDTH = 280;
const MAX_WIDTH = 480;

export function PanelContainer({
  title,
  children,
  onClose,
  defaultWidth = 360,
  className,
  headerExtra,
}: PanelContainerProps) {
  const [width, setWidth] = useState(defaultWidth);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStartX = useRef(0);
  const dragStartWidth = useRef(0);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    dragStartX.current = e.clientX;
    dragStartWidth.current = width;
  }, [width]);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = dragStartX.current - e.clientX;
      const newWidth = Math.min(
        MAX_WIDTH,
        Math.max(MIN_WIDTH, dragStartWidth.current + deltaX)
      );
      setWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative flex h-full flex-col border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900',
        className
      )}
      style={{ width: `${width}px` }}
    >
      <div
        className={cn(
          'absolute left-0 top-0 z-10 h-full w-1 -translate-x-1/2 cursor-ew-resize transition-colors duration-200',
          isDragging
            ? 'bg-primary-500 opacity-100'
            : 'opacity-0 hover:opacity-100 hover:bg-primary-300 dark:hover:bg-primary-600'
        )}
        onMouseDown={handleMouseDown}
      />

      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {title}
          </h3>
        </div>
        <div className="flex items-center gap-1">
          {headerExtra}
          {onClose && (
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {children}
      </div>
    </div>
  );
}
