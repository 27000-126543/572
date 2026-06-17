import { useState, useEffect } from 'react';
import { X, Camera, FileText, Image, Loader2, Clock } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useVersionStore } from '../../store/useVersionStore';
import { useAuthStore } from '../../store/useAuthStore';
import { formatDate } from '../../utils/format';

interface SnapshotModalProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  onSuccess?: (snapshotId: string) => void;
}

interface FormData {
  name: string;
  description: string;
}

export function SnapshotModal({ open, onClose, projectId, onSuccess }: SnapshotModalProps) {
  const createManual = useVersionStore((state) => state.createManual);
  const snapshots = useVersionStore((state) => state.snapshots);
  const loading = useVersionStore((state) => state.loading);
  const currentUser = useAuthStore((state) => state.currentUser);

  const [form, setForm] = useState<FormData>({
    name: '',
    description: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

  const projectSnapshots = snapshots.filter((s) => s.projectId === projectId);
  const lastSnapshot = projectSnapshots[projectSnapshots.length - 1];
  const thumbnail = 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=600&h=350&fit=crop';

  useEffect(() => {
    if (!open) return;
    const now = new Date();
    setForm({
      name: `手动快照 ${formatDate(now, 'short')} ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`,
      description: '',
    });
    setErrors({});
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};
    if (!form.name.trim()) {
      newErrors.name = '请输入快照名称';
    } else if (form.name.length > 100) {
      newErrors.name = '快照名称不能超过100个字符';
    }
    if (form.description.length > 1000) {
      newErrors.description = '快照描述不能超过1000个字符';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    try {
      const newSnapshot = await createManual(
        projectId,
        form.name.trim(),
        form.description.trim() || undefined
      );
      onSuccess?.(newSnapshot.id);
      onClose();
    } catch (error) {
      console.error('创建快照失败:', error);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onClose}
      />

      <div className="relative w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl animate-in fade-in zoom-in-95 slide-in-from-bottom-4 duration-300 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-br from-accent-50 to-white px-6 py-5 dark:border-slate-800 dark:from-accent-900/20 dark:to-slate-900">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-accent-500 to-emerald-500 shadow-lg shadow-accent-500/25">
              <Camera className="h-6 w-6 text-white" strokeWidth={2.5} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">创建手动快照</h2>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                保存当前场景状态，支持随时回滚
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-6 space-y-5">
          <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="relative">
              <img
                src={thumbnail}
                alt="场景预览"
                className="h-44 w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                <div>
                  <p className="text-xs text-slate-200">当前场景预览</p>
                  <p className="text-sm font-bold text-white">
                    将保存所有场景节点、拓扑关系和批注
                  </p>
                </div>
                <div className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 backdrop-blur-sm">
                  <Image className="h-3.5 w-3.5 text-white" />
                  <span className="text-xs font-medium text-white">实时预览</span>
                </div>
              </div>
            </div>
          </div>

          {lastSnapshot && (
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/50">
              <Clock className="h-5 w-5 text-slate-400" />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  上一个快照
                </p>
                <p className="text-sm font-semibold text-slate-800 truncate dark:text-slate-200">
                  {lastSnapshot.name}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {formatDate(lastSnapshot.createdAt, 'short')}
                </p>
                <p className="text-xs text-slate-400">
                  {lastSnapshot.isAuto ? '自动' : '手动'}
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <Camera className="h-4 w-4 text-accent-500" />
              快照名称 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="为这个快照起个名字，描述当前状态..."
              className={cn(
                'w-full rounded-xl border bg-white px-4 py-3 text-sm outline-none transition-all duration-200 placeholder:text-slate-400 dark:bg-slate-800 dark:text-white',
                errors.name
                  ? 'border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-500/10'
                  : 'border-slate-200 focus:border-accent-400 focus:ring-4 focus:ring-accent-500/10 dark:border-slate-700 dark:focus:border-accent-500'
              )}
            />
            {errors.name && (
              <p className="mt-1.5 text-xs text-red-500">{errors.name}</p>
            )}
          </div>

          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <FileText className="h-4 w-4 text-accent-500" />
              快照描述
            </label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="记录这次快照的重要变更、修改了哪些内容、为什么保存..."
              rows={4}
              className={cn(
                'w-full resize-none rounded-xl border bg-white px-4 py-3 text-sm outline-none transition-all duration-200 placeholder:text-slate-400 dark:bg-slate-800 dark:text-white',
                errors.description
                  ? 'border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-500/10'
                  : 'border-slate-200 focus:border-accent-400 focus:ring-4 focus:ring-accent-500/10 dark:border-slate-700 dark:focus:border-accent-500'
              )}
            />
            <div className="mt-1 flex justify-between">
              {errors.description ? (
                <p className="text-xs text-red-500">{errors.description}</p>
              ) : (
                <span />
              )}
              <span className="text-xs text-slate-400">
                {form.description.length}/1000
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-accent-200 bg-gradient-to-r from-accent-50 to-emerald-50 p-4 dark:border-accent-800/30 dark:from-accent-900/20 dark:to-emerald-900/20">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-500/10">
                <Camera className="h-4 w-4 text-accent-600 dark:text-accent-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-accent-800 dark:text-accent-300">
                  快照将包含以下内容
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-accent-700/80 dark:text-accent-400/80">
                  <li>• 所有 3D 场景节点及其位置、属性配置</li>
                  <li>• 拓扑关系网络（包含、引用、依赖等）</li>
                  <li>• 所有批注、评论和讨论内容</li>
                  <li>• 版本统计数据（变更数、新增批注等）</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/50">
          <button
            onClick={onClose}
            disabled={loading}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-all duration-200 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || !form.name.trim()}
            className="group relative flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-accent-600 to-emerald-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-accent-500/25 transition-all duration-200 hover:shadow-xl hover:shadow-accent-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Camera className="h-4 w-4" />
            )}
            {loading ? '保存中...' : '保存快照'}
          </button>
        </div>
      </div>
    </div>
  );
}
