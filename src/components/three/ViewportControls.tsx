import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Grid3X3,
  Maximize,
  Minimize,
  Sun,
  Factory,
  Trees,
  Layers,
  Sparkles,
  Wind,
  Ghost,
  Spline,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useSceneCanvas, ViewPreset, MaterialPreset, LightingMode } from './SceneCanvas';

interface ViewportControlsProps {
  className?: string;
}

const VIEW_PRESETS: Array<{ key: ViewPreset; label: string; icon: string }> = [
  { key: 'front', label: '正视', icon: '⬜' },
  { key: 'side', label: '侧视', icon: '▭' },
  { key: 'top', label: '俯视', icon: '⬚' },
  { key: 'iso', label: '等轴', icon: '◆' },
];

const MATERIAL_PRESETS: Array<{
  key: MaterialPreset;
  label: string;
  icon: React.ReactNode;
  color: string;
}> = [
  { key: 'metallic', label: '金属', icon: <Sparkles size={14} />, color: '#60a5fa' },
  { key: 'matte', label: '磨砂', icon: <Wind size={14} />, color: '#a78bfa' },
  { key: 'transparent', label: '透明', icon: <Ghost size={14} />, color: '#34d399' },
  { key: 'wireframe', label: '线框', icon: <Spline size={14} />, color: '#fbbf24' },
];

const LIGHTING_MODES: Array<{
  key: LightingMode;
  label: string;
  icon: React.ReactNode;
  color: string;
}> = [
  { key: 'studio', label: 'Studio', icon: <Sun size={14} />, color: '#fbbf24' },
  { key: 'factory', label: '工厂', icon: <Factory size={14} />, color: '#94a3b8' },
  { key: 'outdoor', label: '户外', icon: <Trees size={14} />, color: '#34d399' },
];

const ViewportControls: React.FC<ViewportControlsProps> = ({ className = '' }) => {
  const {
    gridVisible,
    setGridVisible,
    materialPreset,
    setMaterialPreset,
    lightingMode,
    setLightingMode,
    applyViewPreset,
  } = useSceneCanvas();

  const [isExpanded, setIsExpanded] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showMaterials, setShowMaterials] = useState(false);
  const [showLighting, setShowLighting] = useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const baseBtnStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: '7px 11px',
    borderRadius: 8,
    border: '1px solid rgba(100, 116, 139, 0.25)',
    background: 'linear-gradient(180deg, rgba(30, 34, 46, 0.95) 0%, rgba(22, 26, 36, 0.95) 100%)',
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all 0.18s ease',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    whiteSpace: 'nowrap',
  };

  const activeBtnStyle = (color: string): React.CSSProperties => ({
    ...baseBtnStyle,
    borderColor: `${color}80`,
    background: `linear-gradient(180deg, ${color}22 0%, ${color}11 100%)`,
    color: color,
    boxShadow: `0 0 12px ${color}22`,
  });

  const btnHoverStyle = (isActive: boolean, color: string): React.CSSProperties => ({
    ...(isActive ? activeBtnStyle(color) : baseBtnStyle),
    ...(!isActive && {
      ':hover': {
        borderColor: `${color}60`,
        color: color,
        background: `linear-gradient(180deg, ${color}11 0%, rgba(22, 26, 36, 0.95) 100%)`,
      },
    }),
  });

  return (
    <div
      style={{
        position: 'absolute',
        top: 16,
        right: 16,
        zIndex: 100,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        pointerEvents: 'auto',
        ...(className ? {} : {}),
      }}
      className={className}
    >
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(22, 26, 36, 0.92), rgba(15, 19, 26, 0.88))',
          border: '1px solid rgba(100, 116, 139, 0.2)',
          borderRadius: 14,
          padding: isExpanded ? 12 : 8,
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.35), 0 2px 8px rgba(0, 0, 0, 0.2)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          minWidth: 280,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: isExpanded ? 10 : 0,
            cursor: 'pointer',
            userSelect: 'none',
          }}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={16} color="#60a5fa" />
            <span style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>视口控制</span>
          </div>
          {isExpanded ? (
            <ChevronUp size={16} color="#94a3b8" />
          ) : (
            <ChevronDown size={16} color="#94a3b8" />
          )}
        </div>

        {isExpanded && (
          <>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div>
                <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 6, fontWeight: 500 }}>
                  视角预设
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {VIEW_PRESETS.map((preset) => (
                    <button
                      key={preset.key}
                      onClick={(e) => {
                        e.stopPropagation();
                        applyViewPreset(preset.key);
                      }}
                      style={baseBtnStyle}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#60a5fa60';
                        e.currentTarget.style.color = '#60a5fa';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(100, 116, 139, 0.25)';
                        e.currentTarget.style.color = '#cbd5e1';
                      }}
                    >
                      <span style={{ fontSize: 11 }}>{preset.icon}</span>
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 6, fontWeight: 500 }}>
                  显示
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setGridVisible(!gridVisible);
                    }}
                    style={gridVisible ? activeBtnStyle('#60a5fa') : baseBtnStyle}
                    onMouseEnter={(e) => {
                      if (!gridVisible) {
                        e.currentTarget.style.borderColor = '#60a5fa60';
                        e.currentTarget.style.color = '#60a5fa';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!gridVisible) {
                        e.currentTarget.style.borderColor = 'rgba(100, 116, 139, 0.25)';
                        e.currentTarget.style.color = '#cbd5e1';
                      }
                    }}
                  >
                    {gridVisible ? <Grid3X3 size={14} /> : <EyeOff size={14} />}
                    网格
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFullscreen();
                    }}
                    style={baseBtnStyle}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = '#a78bfa60';
                      e.currentTarget.style.color = '#a78bfa';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(100, 116, 139, 0.25)';
                      e.currentTarget.style.color = '#cbd5e1';
                    }}
                  >
                    {isFullscreen ? <Minimize size={14} /> : <Maximize size={14} />}
                    全屏
                  </button>
                </div>
              </div>

              <div
                onClick={(e) => e.stopPropagation()}
                onMouseEnter={() => setShowMaterials(true)}
                onMouseLeave={() => setShowMaterials(false)}
                style={{ position: 'relative' }}
              >
                <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 6, fontWeight: 500 }}>
                  材质预设
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {MATERIAL_PRESETS.map((preset) => (
                    <button
                      key={preset.key}
                      onClick={() => setMaterialPreset(preset.key)}
                      style={
                        materialPreset === preset.key
                          ? activeBtnStyle(preset.color)
                          : baseBtnStyle
                      }
                      onMouseEnter={(e) => {
                        if (materialPreset !== preset.key) {
                          e.currentTarget.style.borderColor = `${preset.color}60`;
                          e.currentTarget.style.color = preset.color;
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (materialPreset !== preset.key) {
                          e.currentTarget.style.borderColor = 'rgba(100, 116, 139, 0.25)';
                          e.currentTarget.style.color = '#cbd5e1';
                        }
                      }}
                    >
                      {preset.icon}
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div
                onClick={(e) => e.stopPropagation()}
                onMouseEnter={() => setShowLighting(true)}
                onMouseLeave={() => setShowLighting(false)}
                style={{ position: 'relative' }}
              >
                <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 6, fontWeight: 500 }}>
                  光照模式
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {LIGHTING_MODES.map((mode) => (
                    <button
                      key={mode.key}
                      onClick={() => setLightingMode(mode.key)}
                      style={
                        lightingMode === mode.key
                          ? activeBtnStyle(mode.color)
                          : baseBtnStyle
                      }
                      onMouseEnter={(e) => {
                        if (lightingMode !== mode.key) {
                          e.currentTarget.style.borderColor = `${mode.color}60`;
                          e.currentTarget.style.color = mode.color;
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (lightingMode !== mode.key) {
                          e.currentTarget.style.borderColor = 'rgba(100, 116, 139, 0.25)';
                          e.currentTarget.style.color = '#cbd5e1';
                        }
                      }}
                    >
                      {mode.icon}
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ViewportControls;
