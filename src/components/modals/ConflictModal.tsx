import { useEffect } from 'react';
import { AlertTriangle, X, GitCompare, ShieldAlert, Clock, User } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useTaskStore } from '../../store/useTaskStore';
import { useConflictGuard } from '../../hooks/useConflictGuard';
import { formatDate } from '../../utils/format';
import type { ConflictInfo } from '../../types';

const FIELD_LABELS: Record<string, string> = {
  name: '名称',
  position: '位置',
  properties: '属性',
  type: '类型',
  modelUrl: '模型文件',
  lastEditorId: '最后编辑者',
  isLocked: '锁定状态',
  published: '发布状态',
};

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return '-';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export function ConflictModal() {
  const conflictModal = useTaskStore((state) => state.conflictModal);
  const { closeConflict, viewDifferences } = useConflictGuard();
  const conflict = conflictModal.conflict as ConflictInfo | null;

  const isOpen = conflictModal.open;

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeConflict();
    };
    document.addEventListener('keydown', handleEsc);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = '';
    };
  }, [isOpen, closeConflict]);

  if (!isOpen) return null;

  const conflictFields = conflict?.fieldsInConflict || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={closeConflict}
      />

      <div className="relative w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl animate-in fade-in zoom-in-95 slide-in-from-bottom-4 duration-300 dark:bg-slate-900">
        <div className="relative overflow-hidden bg-gradient-to-r from-red-600 via-rose-500 to-orange-500 px-6 py-5">
          <div className="absolute inset-0 opacity-20">
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white blur-3xl" />
            <div className="absolute -left-10 -bottom-10 h-32 w-32 rounded-full bg-yellow-300 blur-3xl" />
          </div>
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                <AlertTriangle className="h-6 w-6 text-white" strokeWidth={2.5} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">编辑冲突警告</h2>
                <p className="mt-0.5 text-sm text-red-100">
                  检测到场景存在编辑冲突，请确认如何处理
                </p>
              </div>
            </div>
            <button
              onClick={closeConflict}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition-all duration-200 hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-6">
          {conflict && (
            <div className="mb-5">
              <div className="mb-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  冲突场景
                </p>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  场景节点
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  ID: {conflict.sceneId}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl border-2 border-primary-300 bg-gradient-to-br from-primary-50 to-white p-4 dark:border-primary-700 dark:from-primary-900/30 dark:to-slate-900">
                  <div className="mb-3 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-500">
                      <User className="h-4 w-4 text-white" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-primary-600 dark:text-primary-400">
                        我的修改
                      </p>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        当前用户
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <Clock className="h-3 w-3" />
                    当前版本
                  </div>
                </div>

                <div className="rounded-2xl border-2 border-rose-300 bg-gradient-to-br from-rose-50 to-white p-4 dark:border-rose-700 dark:from-rose-900/30 dark:to-slate-900">
                  <div className="mb-3 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500">
                      <User className="h-4 w-4 text-white" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                        对方修改
                      </p>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {conflict.theirChange.editorName}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <Clock className="h-3 w-3" />
                    {formatDate(conflict.theirChange.editTime, 'medium')}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                冲突字段
                <span className="ml-2 inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700 dark:bg-red-900/30 dark:text-red-400">
                  {conflictFields.length} 个
                </span>
              </p>
            </div>

            <div className="space-y-3">
              {conflictFields.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-600 dark:text-slate-400">
                  暂无具体冲突字段详情
                </div>
              ) : (
                conflictFields.map((field, idx) => (
                  <div
                    key={idx}
                    className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700"
                  >
                    <div className="flex items-center gap-2 border-b border-slate-100 bg-gradient-to-r from-amber-50 to-orange-50 px-4 py-2.5 dark:border-slate-700 dark:from-amber-900/20 dark:to-orange-900/20">
                      <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      <span className="text-sm font-bold text-amber-800 dark:text-amber-300">
                        {FIELD_LABELS[field] || field}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 divide-x divide-slate-100 dark:divide-slate-700">
                      <div className="p-3">
                        <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-primary-500">
                          我的值
                        </p>
                        <p className="font-mono text-xs text-slate-700 break-all dark:text-slate-300">
                          {formatValue(conflict?.yourChange?.[field as keyof typeof conflict.yourChange])}
                        </p>
                      </div>
                      <div className="p-3 bg-rose-50/50 dark:bg-rose-900/10">
                        <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-rose-500">
                          对方值
                        </p>
                        <p className="font-mono text-xs text-slate-700 break-all dark:text-slate-300">
                          {formatValue(conflict?.theirChange?.data?.[field as keyof typeof conflict.theirChange.data])}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/50">
          <button
            onClick={closeConflict}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-all duration-200 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            取消
          </button>
          <button
            onClick={viewDifferences}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-all duration-200 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <GitCompare className="h-4 w-4" />
            查看差异
          </button>
          <button
            onClick={closeConflict}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-600 to-accent-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-500/25 transition-all duration-200 hover:shadow-xl hover:shadow-primary-500/35"
          >
            <ShieldAlert className="h-4 w-4" />
            返回编辑调整
          </button>
        </div>

        <div className="border-t border-red-100 bg-gradient-to-r from-red-50 to-orange-50 px-6 py-3 dark:border-red-900/30 dark:from-red-900/20 dark:to-orange-900/20">
          <p className="flex items-start gap-2 text-xs text-red-700 dark:text-red-300">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              <strong>协作保护：</strong>检测到对方已有未确认的修改，当前无法直接保存。请返回编辑界面调整内容后再次提交，或与对方沟通协调。对方的编辑内容已被保护，不会被覆盖。
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
