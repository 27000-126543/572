import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Home,
  Box,
  Sparkles,
} from 'lucide-react';

export default function NotFoundPage() {
  const navigate = useNavigate();

  const particles = useMemo(() => {
    return Array.from({ length: 40 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      top: Math.random() * 100,
      size: Math.random() * 4 + 2,
      delay: Math.random() * 8,
      duration: Math.random() * 4 + 6,
      opacity: Math.random() * 0.5 + 0.1,
    }));
  }, []);

  const cubes = useMemo(() => {
    return Array.from({ length: 5 }, (_, i) => ({
      id: i,
      left: 10 + i * 20,
      top: 20 + (i % 3) * 25,
      size: 60 + (i % 3) * 30,
      rotation: i * 15,
      delay: i * 0.7,
      duration: 12 + i * 2,
      opacity: 0.06 + (i % 3) * 0.02,
    }));
  }, []);

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 flex items-center justify-center p-4">
      <style>{`
        @keyframes float-vertical {
          0%, 100% { transform: translateY(0) rotate(var(--rot, 0deg)); }
          50% { transform: translateY(-30px) rotate(calc(var(--rot, 0deg) + 180deg)); }
        }
        @keyframes particle-float {
          0% { transform: translateY(0) translateX(0) scale(1); opacity: var(--op, 0.3); }
          25% { transform: translateY(-20px) translateX(10px) scale(1.2); opacity: calc(var(--op, 0.3) * 1.5); }
          50% { transform: translateY(-40px) translateX(-5px) scale(0.8); opacity: var(--op, 0.3); }
          75% { transform: translateY(-20px) translateX(-15px) scale(1.1); opacity: calc(var(--op, 0.3) * 1.3); }
          100% { transform: translateY(0) translateX(0) scale(1); opacity: var(--op, 0.3); }
        }
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 60px rgba(0, 212, 170, 0.3), 0 0 120px rgba(58, 100, 196, 0.2); }
          50% { box-shadow: 0 0 100px rgba(0, 212, 170, 0.5), 0 0 180px rgba(58, 100, 196, 0.3); }
        }
        @keyframes text-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
        @keyframes shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        .wireframe-cube {
          animation: float-vertical var(--dur, 12s) ease-in-out infinite;
          animation-delay: var(--delay, 0s);
        }
        .particle {
          animation: particle-float var(--dur, 8s) ease-in-out infinite;
          animation-delay: var(--delay, 0s);
        }
        .card-glow {
          animation: pulse-glow 4s ease-in-out infinite;
        }
        .number-404 {
          animation: text-float 4s ease-in-out infinite;
        }
        .shimmer-text {
          background: linear-gradient(
            90deg,
            #3a64c4 0%,
            #00d4aa 25%,
            #a78bfa 50%,
            #00d4aa 75%,
            #3a64c4 100%
          );
          background-size: 200% auto;
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: shimmer 4s linear infinite;
        }
      `}</style>

      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-primary-500/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-accent-500/10 rounded-full blur-3xl translate-x-1/3 translate-y-1/3" />
        <div className="absolute top-1/2 left-1/2 w-[400px] h-[400px] bg-violet-500/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      </div>

      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {cubes.map(cube => (
          <div
            key={cube.id}
            className="wireframe-cube absolute"
            style={{
              left: `${cube.left}%`,
              top: `${cube.top}%`,
              width: `${cube.size}px`,
              height: `${cube.size}px`,
              '--rot': `${cube.rotation}deg`,
              '--dur': `${cube.duration}s`,
              '--delay': `${cube.delay}s`,
              opacity: cube.opacity,
            } as React.CSSProperties}
          >
            <div
              className="w-full h-full border-2 border-accent-400 rounded-xl"
              style={{
                transform: `perspective(600px) rotateX(25deg) rotateY(35deg)`,
                boxShadow: `inset 0 0 ${cube.size / 3}px rgba(0, 212, 170, 0.3)`,
              }}
            >
              <div
                className="absolute inset-2 border border-primary-400/60 rounded-lg"
                style={{
                  transform: `translateZ(-${cube.size / 4}px)`,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {particles.map(p => (
          <div
            key={p.id}
            className="particle absolute rounded-full bg-gradient-to-br from-accent-400 to-primary-400"
            style={{
              left: `${p.left}%`,
              top: `${p.top}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              '--dur': `${p.duration}s`,
              '--delay': `${p.delay}s`,
              '--op': p.opacity,
            } as React.CSSProperties}
          />
        ))}
      </div>

      <div className="relative z-10 w-full max-w-lg">
        <div className="glass card-glow rounded-[2.5rem] p-10 sm:p-12 text-center border border-white/10">
          <div className="number-404 mb-6">
            <div className="relative inline-block">
              <span className="absolute inset-0 text-[8rem] sm:text-[10rem] font-black leading-none select-none blur-2xl opacity-50 shimmer-text tracking-tight">
                404
              </span>
              <h1
                className="relative text-[8rem] sm:text-[10rem] font-black leading-none select-none tracking-tight"
                style={{
                  textShadow: `
                    0 1px 0 #1e3a5f,
                    0 2px 0 #182d4a,
                    0 3px 0 #0f1d32,
                    0 4px 0 #08111f,
                    0 6px 12px rgba(0, 0, 0, 0.5),
                    0 12px 24px rgba(0, 0, 0, 0.4),
                    0 20px 48px rgba(0, 0, 0, 0.3)
                  `,
                }}
              >
                <span className="shimmer-text">404</span>
              </h1>
              <div
                className="absolute -inset-4 rounded-[3rem] -z-10"
                style={{
                  background: `
                    radial-gradient(ellipse at center, rgba(0, 212, 170, 0.15) 0%, transparent 70%)
                  `,
                }}
              />
            </div>
          </div>

          <div className="mb-4 flex items-center justify-center gap-2">
            <Sparkles className="h-5 w-5 text-accent-400" />
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              迷失在虚拟空间中
            </h2>
            <Sparkles className="h-5 w-5 text-violet-400" />
          </div>

          <div className="mb-8 mx-auto max-w-sm">
            <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-700/50 backdrop-blur-sm">
              <div className="flex items-start gap-3">
                <div className="h-9 w-9 shrink-0 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center">
                  <Box className="h-5 w-5 text-rose-400" />
                </div>
                <div className="text-left">
                  <p className="text-sm text-slate-300 leading-relaxed">
                    您访问的场景节点不存在，或已被其他协作者删除
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => navigate('/dashboard')}
              className="group relative w-full sm:w-auto overflow-hidden rounded-2xl bg-gradient-to-r from-accent-600 via-emerald-500 to-teal-500 px-8 py-3.5 text-sm font-bold text-white shadow-xl shadow-accent-500/30 transition-all duration-300 hover:shadow-2xl hover:shadow-accent-500/40 hover:-translate-y-0.5"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                <Home className="h-4 w-4" />
                返回仪表盘
              </span>
              <div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700"
              />
            </button>

            <button
              onClick={() => navigate(-1)}
              className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-2xl border border-slate-700/60 bg-slate-800/50 backdrop-blur-sm px-8 py-3.5 text-sm font-bold text-slate-300 transition-all duration-300 hover:bg-slate-800 hover:border-slate-600 hover:text-white hover:-translate-y-0.5"
            >
              <ArrowLeft className="h-4 w-4" />
              返回上一页
            </button>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-700/40">
            <div className="flex items-center justify-center gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-400 animate-pulse" />
                系统运行正常
              </span>
              <span className="text-slate-700">|</span>
              <span>错误码: SCENE_NOT_FOUND_404</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
