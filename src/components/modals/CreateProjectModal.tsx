import { useState, useEffect } from 'react';
import { X, Plus, Folder, Users, FileText, Image, Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useProjectStore } from '../../store/useProjectStore';
import { useAuthStore } from '../../store/useAuthStore';
import { StatusBadge } from '../common/StatusBadge';
import { UserAvatar } from '../common/UserAvatar';

import type { ProjectStatus } from '../../types';
type StoreProjectStatus = ProjectStatus;

interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: (projectId: string) => void;
}

interface FormData {
  name: string;
  description: string;
  status: StoreProjectStatus;
  memberIds: string[];
  thumbnail: string;
}

const thumbnailOptions = [
  'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1518770660439-4636190af475?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1535223289827-42f1e9919769?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&h=250&fit=crop',
];

const statusOptions: { value: StoreProjectStatus; label: string }[] = [
  { value: 'draft', label: '草稿' },
  { value: 'active', label: '进行中' },
  { value: 'archived', label: '已归档' },
];

export function CreateProjectModal({ open, onClose, onSuccess }: CreateProjectModalProps) {
  const createProject = useProjectStore((state) => state.createProject);
  const loading = useProjectStore((state) => state.loading);
  const { users, fetchUsers } = useAuthStore();
  const currentUser = useAuthStore((state) => state.currentUser);

  const [form, setForm] = useState<FormData>({
    name: '',
    description: '',
    status: 'draft',
    memberIds: [],
    thumbnail: thumbnailOptions[0],
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [usersFetched, setUsersFetched] = useState(false);

  useEffect(() => {
    if (open && !usersFetched && users.length === 0) {
      fetchUsers();
      setUsersFetched(true);
    }
  }, [open, usersFetched, users.length, fetchUsers]);

  useEffect(() => {
    if (!open) return;
    setForm({
      name: '',
      description: '',
      status: 'draft',
      memberIds: currentUser ? [currentUser.id] : [],
      thumbnail: thumbnailOptions[0],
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
  }, [open, onClose, currentUser]);

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};
    if (!form.name.trim()) {
      newErrors.name = '请输入项目名称';
    } else if (form.name.length > 50) {
      newErrors.name = '项目名称不能超过50个字符';
    }
    if (form.description.length > 500) {
      newErrors.description = '项目描述不能超过500个字符';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    try {
      const newProject = await createProject({
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        ownerId: currentUser?.id || '1',
        status: form.status,
        thumbnail: form.thumbnail,
        memberIds: form.memberIds,
      });
      onSuccess?.(newProject.id);
      onClose();
    } catch (error) {
      console.error('创建项目失败:', error);
    }
  };

  const toggleMember = (userId: string) => {
    setForm((prev) => ({
      ...prev,
      memberIds: prev.memberIds.includes(userId)
        ? prev.memberIds.filter((id) => id !== userId)
        : [...prev.memberIds, userId],
    }));
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onClose}
      />

      <div className="relative w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl animate-in fade-in zoom-in-95 slide-in-from-bottom-4 duration-300 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-br from-slate-50 to-white px-6 py-5 dark:border-slate-800 dark:from-slate-800/50 dark:to-slate-900">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-accent-500 shadow-lg shadow-primary-500/25">
              <Plus className="h-6 w-6 text-white" strokeWidth={2.5} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">新建项目</h2>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                创建一个新的3D可视化协作项目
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

        <div className="max-h-[65vh] overflow-y-auto p-6 space-y-6">
          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <Folder className="h-4 w-4 text-primary-500" />
              项目名称 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="例如：智能工厂可视化、产品装配演示..."
              className={cn(
                'w-full rounded-xl border bg-white px-4 py-3 text-sm outline-none transition-all duration-200 placeholder:text-slate-400 dark:bg-slate-800 dark:text-white',
                errors.name
                  ? 'border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-500/10'
                  : 'border-slate-200 focus:border-primary-400 focus:ring-4 focus:ring-primary-500/10 dark:border-slate-700 dark:focus:border-primary-500'
              )}
            />
            {errors.name && (
              <p className="mt-1.5 text-xs text-red-500">{errors.name}</p>
            )}
          </div>

          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <FileText className="h-4 w-4 text-primary-500" />
              项目描述
            </label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="简要描述项目的目标、内容和用途..."
              rows={3}
              className={cn(
                'w-full resize-none rounded-xl border bg-white px-4 py-3 text-sm outline-none transition-all duration-200 placeholder:text-slate-400 dark:bg-slate-800 dark:text-white',
                errors.description
                  ? 'border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-500/10'
                  : 'border-slate-200 focus:border-primary-400 focus:ring-4 focus:ring-primary-500/10 dark:border-slate-700 dark:focus:border-primary-500'
              )}
            />
            <div className="mt-1 flex justify-between">
              {errors.description ? (
                <p className="text-xs text-red-500">{errors.description}</p>
              ) : (
                <span />
              )}
              <span className="text-xs text-slate-400">
                {form.description.length}/500
              </span>
            </div>
          </div>

          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
              项目状态
            </label>
            <div className="flex flex-wrap gap-2">
              {statusOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm({ ...form, status: opt.value })}
                  className={cn(
                    'rounded-xl border-2 px-4 py-2.5 transition-all duration-200',
                    form.status === opt.value
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                  )}
                >
                  <StatusBadge status={opt.value} size="md" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <Users className="h-4 w-4 text-primary-500" />
              项目成员
            </label>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50">
              {users.length === 0 ? (
                <p className="py-4 text-center text-sm text-slate-400">加载成员列表...</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {users.map((user, idx) => {
                    const isSelected = form.memberIds.includes(user.id);
                    return (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => toggleMember(user.id)}
                        className={cn(
                          'flex items-center gap-2 rounded-xl border-2 px-3 py-1.5 transition-all duration-200',
                          isSelected
                            ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                            : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:hover:border-slate-500'
                        )}
                      >
                        <UserAvatar
                          name={user.name}
                          size="sm"
                          showTooltip={false}
                          colorIndex={idx}
                        />
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                          {user.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              已选择 {form.memberIds.length} 位成员
            </p>
          </div>

          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <Image className="h-4 w-4 text-primary-500" />
              项目缩略图
            </label>
            <div className="grid grid-cols-3 gap-3">
              {thumbnailOptions.map((thumb, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setForm({ ...form, thumbnail: thumb })}
                  className={cn(
                    'group relative overflow-hidden rounded-xl border-2 transition-all duration-200',
                    form.thumbnail === thumb
                      ? 'border-primary-500 ring-4 ring-primary-500/20'
                      : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                  )}
                >
                  <img
                    src={thumb}
                    alt={`缩略图 ${idx + 1}`}
                    className="h-20 w-full object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                  {form.thumbnail === thumb && (
                    <div className="absolute inset-0 flex items-center justify-center bg-primary-500/20 backdrop-blur-[1px]">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-500 shadow-lg">
                        <Plus className="h-4 w-4 text-white rotate-45" />
                      </div>
                    </div>
                  )}
                </button>
              ))}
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
            className="group relative flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-primary-600 to-accent-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-500/25 transition-all duration-200 hover:shadow-xl hover:shadow-primary-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            {loading ? '创建中...' : '创建项目'}
          </button>
        </div>
      </div>
    </div>
  );
}
