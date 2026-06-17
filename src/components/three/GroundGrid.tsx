import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

interface GroundGridProps {
  visible?: boolean;
  size?: number;
  divisions?: number;
}

const AxisIndicator: React.FC<{ scale?: number }> = ({ scale = 1 }) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ camera }) => {
    if (groupRef.current) {
      groupRef.current.quaternion.copy(camera.quaternion);
    }
  });

  return (
    <group ref={groupRef} scale={scale} position={[-scale * 2.2, -scale * 1.8, 0]}>
      <Html zIndexRange={[100, 0]} style={{ pointerEvents: 'none' }}>
        <div style={{ position: 'relative', width: scale * 80, height: scale * 80 }}>
          <svg
            width={scale * 80}
            height={scale * 80}
            viewBox="0 0 80 80"
            style={{ overflow: 'visible' }}
          >
            <defs>
              <marker id="arrow-red" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <polygon points="0 0, 10 3, 0 6" fill="#ff4444" />
              </marker>
              <marker id="arrow-green" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <polygon points="0 0, 10 3, 0 6" fill="#44ff44" />
              </marker>
              <marker id="arrow-blue" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <polygon points="0 0, 10 3, 0 6" fill="#4488ff" />
              </marker>
            </defs>
            <line x1="40" y1="70" x2="70" y2="50" stroke="#ff4444" strokeWidth="2.5" markerEnd="url(#arrow-red)" />
            <text x="74" y="48" fill="#ff4444" fontSize="13" fontWeight="bold" fontFamily="monospace">X</text>
            <line x1="40" y1="70" x2="40" y2="12" stroke="#44ff44" strokeWidth="2.5" markerEnd="url(#arrow-green)" />
            <text x="42" y="10" fill="#44ff44" fontSize="13" fontWeight="bold" fontFamily="monospace">Y</text>
            <line x1="40" y1="70" x2="20" y2="55" stroke="#4488ff" strokeWidth="2.5" markerEnd="url(#arrow-blue)" />
            <text x="8" y="58" fill="#4488ff" fontSize="13" fontWeight="bold" fontFamily="monospace">Z</text>
          </svg>
        </div>
      </Html>
    </group>
  );
};

const GroundGrid: React.FC<GroundGridProps> = ({ visible = true, size = 100, divisions = 100 }) => {
  const gridHelperRef = useRef<THREE.GridHelper>(null);
  const minorGridRef = useRef<THREE.GridHelper>(null);

  const mainGridMaterial = useMemo(() => {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x2a3550,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    return mat;
  }, []);

  if (!visible) return null;

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
        <planeGeometry args={[size * 2, size * 2]} />
        <primitive object={mainGridMaterial} attach="material" />
      </mesh>
      <group position={[0, 0.001, 0]}>
        {(() => {
          const grid = new THREE.GridHelper(size, divisions / 10, new THREE.Color(0x3d4f7c), new THREE.Color(0x2a3550));
          const mat = grid.material as THREE.Material;
          mat.transparent = true;
          mat.opacity = 0.45;
          return <primitive object={grid} />;
        })()}
      </group>
      <group position={[0, 0.0005, 0]}>
        {(() => {
          const grid = new THREE.GridHelper(size, divisions, new THREE.Color(0x1e2a44), new THREE.Color(0x1a2338));
          const mat = grid.material as THREE.Material;
          mat.transparent = true;
          mat.opacity = 0.25;
          return <primitive object={grid} />;
        })()}
      </group>
      <AxisIndicator scale={0.9} />
    </>
  );
};

export default GroundGrid;
