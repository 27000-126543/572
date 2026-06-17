import React, { useRef, createContext, useContext, useState, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import LightingSetup from './LightingSetup';
import GroundGrid from './GroundGrid';

export type ViewPreset = 'front' | 'side' | 'top' | 'iso';
export type MaterialPreset = 'metallic' | 'matte' | 'transparent' | 'wireframe';
export type LightingMode = 'studio' | 'factory' | 'outdoor';

interface SceneCanvasContextType {
  gridVisible: boolean;
  setGridVisible: (visible: boolean) => void;
  materialPreset: MaterialPreset;
  setMaterialPreset: (preset: MaterialPreset) => void;
  lightingMode: LightingMode;
  setLightingMode: (mode: LightingMode) => void;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  controlsRef: React.RefObject<any> | null;
  applyViewPreset: (preset: ViewPreset) => void;
}

const SceneCanvasContext = createContext<SceneCanvasContextType | null>(null);

export const useSceneCanvas = () => {
  const ctx = useContext(SceneCanvasContext);
  if (!ctx) throw new Error('useSceneCanvas must be used within SceneCanvas');
  return ctx;
};

interface SceneCanvasProps {
  children?: React.ReactNode;
}

const SceneCanvas: React.FC<SceneCanvasProps> = ({ children }) => {
  const controlsRef = useRef<any>(null);
  const [gridVisible, setGridVisible] = useState(true);
  const [materialPreset, setMaterialPreset] = useState<MaterialPreset>('metallic');
  const [lightingMode, setLightingMode] = useState<LightingMode>('studio');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const applyViewPreset = useCallback((preset: ViewPreset) => {
    if (!controlsRef.current) return;
    const controls = controlsRef.current;
    const target = new THREE.Vector3(0, 0, 0);
    controls.target.copy(target);
    switch (preset) {
      case 'front':
        controls.object.position.set(0, 2, 15);
        break;
      case 'side':
        controls.object.position.set(15, 2, 0);
        break;
      case 'top':
        controls.object.position.set(0, 15, 0.01);
        break;
      case 'iso':
        controls.object.position.set(8, 6, 10);
        break;
    }
    controls.update();
  }, []);

  const contextValue: SceneCanvasContextType = {
    gridVisible,
    setGridVisible,
    materialPreset,
    setMaterialPreset,
    lightingMode,
    setLightingMode,
    selectedId,
    setSelectedId,
    controlsRef,
    applyViewPreset,
  };

  return (
    <SceneCanvasContext.Provider value={contextValue}>
      <div style={{ width: '100%', height: '100%', position: 'relative' }}>
        <Canvas
          shadows
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: false }}
          style={{ background: 'linear-gradient(180deg, #1a1f2e 0%, #0f131a 100%)' }}
          onPointerMissed={() => setSelectedId(null)}
        >
          <PerspectiveCamera makeDefault position={[8, 6, 10]} fov={45} />
          <OrbitControls
            ref={controlsRef}
            enableDamping
            dampingFactor={0.08}
            minDistance={3}
            maxDistance={50}
            maxPolarAngle={Math.PI / 2 + 0.1}
          />
          <LightingSetup mode={lightingMode} />
          <GroundGrid visible={gridVisible} />
          {children}
          <EffectComposer multisampling={0}>
            <Bloom luminanceThreshold={0.8} luminanceSmoothing={0.9} intensity={0.3} mipmapBlur />
            <Vignette eskil={false} offset={0.1} darkness={0.65} />
          </EffectComposer>
        </Canvas>
      </div>
    </SceneCanvasContext.Provider>
  );
};

export default SceneCanvas;
