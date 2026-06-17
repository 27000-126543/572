import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { LightingMode } from './SceneCanvas';

interface LightingModeConfig {
  directionalColor: number;
  directionalIntensity: number;
  ambientIntensity: number;
  pointLights: Array<{
    position: [number, number, number];
    color: number;
    intensity: number;
    distance: number;
  }>;
}

const LIGHTING_CONFIGS: Record<LightingMode, LightingModeConfig> = {
  studio: {
    directionalColor: 0xfff5e6,
    directionalIntensity: 1.2,
    ambientIntensity: 0.4,
    pointLights: [
      { position: [6, 6, 6], color: 0xffeedd, intensity: 0.5, distance: 25 },
      { position: [-6, 4, -4], color: 0xaaccff, intensity: 0.35, distance: 20 },
      { position: [0, 8, -6], color: 0xffddbb, intensity: 0.4, distance: 22 },
    ],
  },
  factory: {
    directionalColor: 0xffffff,
    directionalIntensity: 1.8,
    ambientIntensity: 0.55,
    pointLights: [
      { position: [8, 10, 0], color: 0xffffff, intensity: 1.2, distance: 35 },
      { position: [-8, 10, 0], color: 0xffffff, intensity: 1.2, distance: 35 },
      { position: [0, 10, 8], color: 0xfff8e8, intensity: 0.9, distance: 30 },
    ],
  },
  outdoor: {
    directionalColor: 0xfff8e8,
    directionalIntensity: 2.0,
    ambientIntensity: 0.5,
    pointLights: [
      { position: [-10, 8, 8], color: 0x87ceeb, intensity: 0.4, distance: 40 },
      { position: [10, 6, -8], color: 0xffd700, intensity: 0.35, distance: 35 },
      { position: [0, 4, 10], color: 0xadd8e6, intensity: 0.3, distance: 30 },
    ],
  },
};

interface LightingSetupProps {
  mode: LightingMode;
}

const LightingSetup: React.FC<LightingSetupProps> = ({ mode }) => {
  const config = useMemo(() => LIGHTING_CONFIGS[mode], [mode]);

  const directionalColorHex = useMemo(() => {
    return 0xfff5e1;
  }, []);

  return (
    <>
      <directionalLight
        color={directionalColorHex}
        intensity={config.directionalIntensity}
        position={[8, 12, 6]}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={60}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-bias={-0.0001}
        shadow-normalBias={0.02}
        shadow-type={THREE.PCFSoftShadowMap}
      />
      <ambientLight intensity={config.ambientIntensity} />
      {config.pointLights.map((light, idx) => (
        <pointLight
          key={`${mode}-${idx}`}
          position={light.position}
          color={light.color}
          intensity={light.intensity}
          distance={light.distance}
          decay={2}
          castShadow={idx === 0}
          shadow-mapSize-width={512}
          shadow-mapSize-height={512}
        />
      ))}
      <hemisphereLight args={[0x8090a0, 0x202030, 0.25]} />
    </>
  );
};

export default LightingSetup;
