import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Boxes,
  Layers,
  Shield,
  PencilRuler,
  Eye,
  UserCircle,
  Check,
  Sparkles,
  Cpu,
  Database,
  GitBranch,
  Atom,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuthStore } from '../store/useAuthStore';
import type { UserRole } from '../types';

type RoleKey = UserRole;

interface RoleCard {
  key: RoleKey;
  name: string;
  label: string;
  description: string[];
  icon: typeof Shield;
  gradient: string;
  glow: string;
  border: string;
  defaultUser: string;
}

const ROLE_CARDS: RoleCard[] = [
  {
    key: 'admin',
    name: '管理员',
    label: 'Administrator',
    description: ['全平台管理', '系统配置', '用户权限'],
    icon: Shield,
    gradient: 'from-violet-500 via-purple-500 to-indigo-600',
    glow: 'rgba(139, 92, 246, 0.5)',
    border: 'rgba(139, 92, 246, 0.6)',
    defaultUser: '管理员账户',
  },
  {
    key: 'designer',
    name: '设计师',
    label: 'Designer',
    description: ['模型编辑', '标注协作', '版本管理'],
    icon: PencilRuler,
    gradient: 'from-cyan-500 via-blue-500 to-indigo-500',
    glow: 'rgba(6, 182, 212, 0.5)',
    border: 'rgba(6, 182, 212, 0.6)',
    defaultUser: '设计师账户',
  },
  {
    key: 'reviewer',
    name: '审核者',
    label: 'Reviewer',
    description: ['设计评审', '批注审批', '报告生成'],
    icon: Eye,
    gradient: 'from-emerald-500 via-teal-500 to-cyan-500',
    glow: 'rgba(16, 185, 129, 0.5)',
    border: 'rgba(16, 185, 129, 0.6)',
    defaultUser: '审核者账户',
  },
  {
    key: 'guest',
    name: '访客',
    label: 'Guest',
    description: ['只读浏览', '报告导出', '演示查看'],
    icon: UserCircle,
    gradient: 'from-slate-400 via-slate-500 to-slate-600',
    glow: 'rgba(148, 163, 184, 0.4)',
    border: 'rgba(148, 163, 184, 0.5)',
    defaultUser: '访客账户',
  },
];

const STACK_TAGS = [
  { icon: Atom, label: 'React 18' },
  { icon: Cpu, label: 'Three.js' },
  { icon: Database, label: 'Zustand' },
  { icon: GitBranch, label: 'TypeScript' },
];

function ParticleGrid() {
  const dots = useMemo(() => {
    const result: { x: number; y: number; delay: number; size: number }[] = [];
    const cols = 40;
    const rows = 28;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        if (Math.random() > 0.35) {
          result.push({
            x: (i / cols) * 100,
            y: (j / rows) * 100,
            delay: Math.random() * 5,
            size: Math.random() * 2 + 1,
          });
        }
      }
    }
    return result;
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {dots.map((dot, i) => (
        <div
          key={i}
          className="absolute rounded-full bg-cyan-400/20"
          style={{
            left: `${dot.x}%`,
            top: `${dot.y}%`,
            width: `${dot.size}px`,
            height: `${dot.size}px`,
            animation: `pulse-dot 4s ease-in-out ${dot.delay}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

function FloatingWireframeCube() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute opacity-20"
        style={{
          left: '12%',
          top: '20%',
          animation: 'float-cube 20s ease-in-out infinite',
        }}
      >
        <svg width="180" height="180" viewBox="0 0 200 200" className="text-cyan-400">
          <g stroke="currentColor" strokeWidth="1.2" fill="none">
            <polygon points="100,20 170,60 170,140 100,180 30,140 30,60" />
            <polyline points="30,60 100,100 170,60" />
            <polyline points="100,20 100,100 100,180" />
            <polyline points="170,140 100,100 30,140" />
          </g>
        </svg>
      </div>

      <div
        className="absolute opacity-15"
        style={{
          right: '10%',
          top: '15%',
          animation: 'float-cube 25s ease-in-out 3s infinite reverse',
        }}
      >
        <svg width="220" height="220" viewBox="0 0 200 200" className="text-purple-400">
          <g stroke="currentColor" strokeWidth="1" fill="none">
            <polygon points="100,20 170,60 170,140 100,180 30,140 30,60" />
            <polyline points="30,60 100,100 170,60" />
            <polyline points="100,20 100,100 100,180" />
            <polyline points="170,140 100,100 30,140" />
          </g>
        </svg>
      </div>

      <div
        className="absolute opacity-10"
        style={{
          left: '55%',
          bottom: '8%',
          animation: 'float-cube 22s ease-in-out 6s infinite',
        }}
      >
        <svg width="140" height="140" viewBox="0 0 200 200" className="text-emerald-400">
          <g stroke="currentColor" strokeWidth="1" fill="none">
            <polygon points="100,20 170,60 170,140 100,180 30,140 30,60" />
            <polyline points="30,60 100,100 170,60" />
            <polyline points="100,20 100,100 100,180" />
            <polyline points="170,140 100,100 30,140" />
          </g>
        </svg>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const loading = useAuthStore((s) => s.loading);

  const [selectedRole, setSelectedRole] = useState<RoleKey>('designer');
  const [username, setUsername] = useState('');
  const [remember, setRemember] = useState(true);

  useEffect(() => {
    const role = ROLE_CARDS.find((r) => r.key === selectedRole);
    if (role) setUsername(role.defaultUser);
  }, [selectedRole]);

  const handleLogin = async () => {
    await login(selectedRole, remember);
    navigate('/dashboard');
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(6,182,212,0.08),transparent_50%),radial-gradient(ellipse_at_bottom_right,rgba(139,92,246,0.08),transparent_50%),radial-gradient(ellipse_at_bottom_left,rgba(16,185,129,0.06),transparent_50%)]" />

      <ParticleGrid />
      <FloatingWireframeCube />

      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-purple-500/20 to-transparent" />

      <div className="relative z-10 w-full max-w-5xl px-6 py-10">
        <div className="mb-10 flex flex-col items-center text-center">
          <div className="group relative mb-5">
            <div className="absolute -inset-1 rounded-2xl bg-gradient-to-br from-cyan-500 via-purple-500 to-emerald-500 opacity-30 blur-lg transition-opacity duration-500 group-hover:opacity-50" />
            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 shadow-xl ring-1 ring-white/10">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-cyan-500/15 via-purple-500/10 to-emerald-500/15" />
              <div className="relative flex items-center gap-0.5">
                <Boxes className="h-8 w-8 text-cyan-400" strokeWidth={1.8} />
                <Layers className="h-5 w-5 text-purple-400 -ml-2.5 -mt-1.5" strokeWidth={2} />
              </div>
            </div>
          </div>
          <h1 className="bg-gradient-to-r from-white via-cyan-100 to-purple-200 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent md:text-5xl">
            VizCollab 3D
          </h1>
          <div className="mt-2.5 flex items-center gap-2">
            <span className="h-px w-8 bg-gradient-to-r from-transparent to-cyan-500/50" />
            <p className="text-sm font-medium tracking-widest text-slate-400">
              工 业 可 视 化 协 作 平 台
            </p>
            <span className="h-px w-8 bg-gradient-to-l from-transparent to-purple-500/50" />
          </div>
        </div>

        <div className="relative">
          <div className="absolute -inset-0.5 rounded-[28px] bg-gradient-to-br from-cyan-500/20 via-purple-500/10 to-emerald-500/20 opacity-60 blur-sm" />
          <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.03] p-8 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
            <div className="absolute inset-0 bg-gradient-to-br from-white/[0.04] via-transparent to-white/[0.02] pointer-events-none" />

            <div className="relative mb-7">
              <div className="mb-3 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-cyan-400" />
                <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                  选择您的角色身份
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {ROLE_CARDS.map((role) => {
                  const Icon = role.icon;
                  const isSelected = selectedRole === role.key;
                  return (
                    <button
                      key={role.key}
                      type="button"
                      onClick={() => setSelectedRole(role.key)}
                      className={cn(
                        'group relative flex flex-col items-stretch rounded-2xl border p-5 text-left transition-all duration-300',
                        'backdrop-blur-xl',
                        isSelected
                          ? 'border-transparent bg-white/[0.06] scale-[1.02]'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]'
                      )}
                      style={
                        isSelected
                          ? {
                              boxShadow: `0 0 0 1.5px ${role.border}, 0 8px 32px -8px ${role.glow}`,
                            }
                          : undefined
                      }
                    >
                      {isSelected && (
                        <div
                          className="absolute inset-0 rounded-2xl opacity-100 pointer-events-none"
                          style={{
                            background: `linear-gradient(135deg, ${role.glow} 0%, transparent 50%, ${role.glow} 100%)`,
                            opacity: 0.15,
                          }}
                        />
                      )}

                      <div className="relative mb-4 flex items-start justify-between">
                        <div
                          className={cn(
                            'relative flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-300',
                            isSelected ? 'scale-110' : 'group-hover:scale-105'
                          )}
                          style={{
                            background: isSelected
                              ? `linear-gradient(135deg, ${role.glow.replace('0.5', '0.25')}, transparent)`
                              : 'rgba(255,255,255,0.04)',
                          }}
                        >
                          {isSelected && (
                            <div
                              className="absolute inset-0 rounded-xl opacity-40 blur-md"
                              style={{ background: role.glow }}
                            />
                          )}
                          <Icon
                            className="relative h-6 w-6"
                            style={{
                              color: isSelected
                                ? role.border.replace('0.6', '1')
                                : '#94a3b8',
                            }}
                            strokeWidth={1.8}
                          />
                        </div>
                        {isSelected && (
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/30">
                            <Check className="h-3.5 w-3.5" strokeWidth={3} />
                          </div>
                        )}
                      </div>

                      <div className="relative">
                        <div className="flex items-baseline gap-2">
                          <span className="text-lg font-bold text-white">{role.name}</span>
                          <span className="text-[10px] font-medium tracking-wider text-slate-500 uppercase">
                            {role.label}
                          </span>
                        </div>
                        <ul className="mt-3 space-y-1.5">
                          {role.description.map((item, i) => (
                            <li key={i} className="flex items-center gap-2 text-xs text-slate-400">
                              <span
                                className="h-1 w-1 rounded-full"
                                style={{
                                  backgroundColor: isSelected
                                    ? role.border.replace('0.6', '0.8')
                                    : '#475569',
                                }}
                              />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative mb-7 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

            <div className="relative">
              <div className="mb-4">
                <label className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-400 uppercase">
                  用户名
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-slate-500">
                    <UserCircle className="h-5 w-5" />
                  </div>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="请输入用户名"
                    className={cn(
                      'w-full rounded-xl border bg-white/[0.04] py-3.5 pl-12 pr-4 text-sm text-white placeholder:text-slate-500 outline-none transition-all duration-200',
                      'border-white/10 focus:border-cyan-500/50 focus:bg-white/[0.06] focus:ring-4 focus:ring-cyan-500/10'
                    )}
                  />
                </div>
              </div>

              <label className="mb-7 flex cursor-pointer items-center gap-3 select-none">
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="peer sr-only"
                  />
                  <div className="flex h-5 w-5 items-center justify-center rounded-md border border-white/20 bg-white/[0.04] transition-all duration-200 peer-checked:border-transparent peer-checked:bg-gradient-to-br peer-checked:from-cyan-500 peer-checked:to-blue-500">
                    <Check
                      className={cn(
                        'h-3.5 w-3.5 text-white transition-transform duration-200',
                        remember ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                      )}
                      strokeWidth={3}
                    />
                  </div>
                </div>
                <span className="text-sm text-slate-400">记住身份，下次自动登录</span>
              </label>

              <button
                type="button"
                onClick={handleLogin}
                disabled={loading || !username.trim()}
                className="group relative w-full overflow-hidden rounded-xl py-4 text-base font-bold text-white shadow-lg transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-60"
                style={{
                  boxShadow: '0 8px 32px -8px rgba(6, 182, 212, 0.5)',
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 transition-all duration-500 group-hover:from-cyan-400 group-hover:via-blue-400 group-hover:to-purple-400" />
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_50%,rgba(255,255,255,0.2),transparent_40%)]" />
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_50%,rgba(255,255,255,0.15),transparent_40%)]" />
                </div>
                <div className="relative flex items-center justify-center gap-2">
                  {loading ? (
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  ) : (
                    <>
                      <span>进入协作平台</span>
                      <svg className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M5 12h14M13 5l7 7-7 7" />
                      </svg>
                    </>
                  )}
                </div>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex h-6 items-center rounded-md border border-white/10 bg-white/[0.03] px-2.5 font-mono font-semibold text-slate-400">
              v1.0.0
            </span>
            <span>© 2025 VizCollab. All rights reserved.</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {STACK_TAGS.map((tag, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-slate-400 transition-colors duration-200 hover:border-white/20 hover:text-slate-300"
              >
                <tag.icon />
                {tag.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pulse-dot {
          0%, 100% { opacity: 0.15; transform: scale(1); }
          50% { opacity: 0.7; transform: scale(1.8); }
        }
        @keyframes float-cube {
          0%, 100% { transform: translateY(0) rotate(0deg) scale(1); }
          25% { transform: translateY(-25px) rotate(6deg) scale(1.05); }
          50% { transform: translateY(-10px) rotate(-3deg) scale(1.02); }
          75% { transform: translateY(-35px) rotate(4deg) scale(1.08); }
        }
      `}</style>
    </div>
  );
}
