import React, { useRef, useMemo, useImperativeHandle, forwardRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { MaterialPreset } from './SceneCanvas';

export interface DemoModelProps {
  id?: string;
  selected?: boolean;
  onSelect?: (id: string | null) => void;
  materialPreset?: MaterialPreset;
  position?: [number, number, number];
}

export interface DemoModelRef {
  getGroup: () => THREE.Group | null;
}

const FINS_COUNT = 24;
const FINS_HEIGHT = 2.8;
const FINS_RADIUS_OUTER = 1.65;
const FINS_RADIUS_INNER = 1.4;
const FINS_THICKNESS = 0.06;
const FINS_Z_LENGTH = 3.2;

const buildMaterial = (preset: MaterialPreset, color: number = 0x5a7a9a): THREE.Material => {
  switch (preset) {
    case 'metallic':
      return new THREE.MeshStandardMaterial({
        color,
        metalness: 0.85,
        roughness: 0.25,
        envMapIntensity: 1.2,
      });
    case 'matte':
      return new THREE.MeshStandardMaterial({
        color,
        metalness: 0.1,
        roughness: 0.85,
      });
    case 'transparent':
      return new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0.2,
        roughness: 0.1,
        transmission: 0.85,
        transparent: true,
        opacity: 0.45,
        thickness: 0.5,
        clearcoat: 0.8,
        clearcoatRoughness: 0.1,
        ior: 1.5,
      });
    case 'wireframe':
      return new THREE.MeshBasicMaterial({
        color,
        wireframe: true,
      });
    default:
      return new THREE.MeshStandardMaterial({ color });
  }
};

const DemoModel = forwardRef<DemoModelRef, DemoModelProps>(
  ({ id = 'demo-model-1', selected = false, onSelect, materialPreset = 'metallic', position = [0, 0, 0] }, ref) => {
    const groupRef = useRef<THREE.Group>(null);
    const emissiveRef = useRef<THREE.MeshStandardMaterial | null>(null);
    const bodyMat = useMemo(() => buildMaterial(materialPreset, 0x5a7a9a), [materialPreset]);
    const capMat = useMemo(() => buildMaterial(materialPreset, 0x3d5a75), [materialPreset]);
    const shaftMat = useMemo(() => buildMaterial(materialPreset, 0x9ab2c7), [materialPreset]);
    const baseMat = useMemo(() => buildMaterial(materialPreset, 0x2e4052), [materialPreset]);
    const finMat = useMemo(() => buildMaterial(materialPreset, 0x6a8aaa), [materialPreset]);

    const highlightMat = useMemo(() => {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffaa44,
        emissive: 0xff6600,
        emissiveIntensity: 0.6,
        metalness: 0.85,
        roughness: 0.25,
        transparent: true,
        opacity: 0.0,
      });
      return mat;
    }, []);

    useImperativeHandle(ref, () => ({
      getGroup: () => groupRef.current,
    }));

    const instancedFins = useMemo(() => {
      const geometry = new THREE.BoxGeometry(FINS_THICKNESS, FINS_HEIGHT, FINS_Z_LENGTH);
      const dummy = new THREE.Object3D();
      const matrices = new Array(FINS_COUNT);
      for (let i = 0; i < FINS_COUNT; i++) {
        const angle = (i / FINS_COUNT) * Math.PI * 2;
        const radius = (FINS_RADIUS_OUTER + FINS_RADIUS_INNER) / 2;
        dummy.position.set(Math.cos(angle) * radius, FINS_HEIGHT / 2, Math.sin(angle) * radius);
        dummy.rotation.set(0, -angle + Math.PI / 2, 0);
        dummy.updateMatrix();
        matrices[i] = dummy.matrix.clone();
      }
      return { geometry, matrices };
    }, []);

    useFrame(({ clock }) => {
      const t = clock.getElapsedTime();
      if (selected) {
        const pulse = (Math.sin(t * 3) * 0.5 + 0.5) * 0.6 + 0.3;
        highlightMat.emissiveIntensity = pulse;
        highlightMat.opacity = pulse * 0.35;
      } else {
        highlightMat.emissiveIntensity = 0;
        highlightMat.opacity = 0;
      }
      if (emissiveRef.current) {
        emissiveRef.current.emissiveIntensity = selected ? (Math.sin(t * 3) * 0.5 + 0.5) * 0.5 : 0;
      }
    });

    const handlePointerDown = (e: any) => {
      e.stopPropagation();
      if (onSelect) onSelect(id);
    };

    return (
      <group ref={groupRef} position={position} onPointerDown={handlePointerDown}>
        <group position={[0, 1.8, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[FINS_RADIUS_INNER, FINS_RADIUS_INNER, 3.4, 48]} />
            <primitive object={bodyMat} attach="material" />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 0, 0]}>
            <cylinderGeometry args={[FINS_RADIUS_INNER, FINS_RADIUS_INNER, 3.42, 48]} />
            <primitive object={highlightMat} attach="material" />
          </mesh>

          <instancedMesh
            ref={(mesh) => {
              if (mesh && instancedFins) {
                for (let i = 0; i < FINS_COUNT; i++) {
                  mesh.setMatrixAt(i, instancedFins.matrices[i]);
                }
                mesh.instanceMatrix.needsUpdate = true;
              }
            }}
            args={[undefined, undefined, FINS_COUNT]}
            castShadow
            receiveShadow
          >
            <primitive object={instancedFins.geometry} attach="geometry" />
            <primitive object={finMat} attach="material" />
          </instancedMesh>

          <mesh castShadow position={[0, 0, 1.78]}>
            <torusGeometry args={[FINS_RADIUS_INNER, 0.16, 24, 48]} />
            <primitive object={capMat} attach="material" />
          </mesh>
          <mesh castShadow position={[0, 0, -1.78]}>
            <torusGeometry args={[FINS_RADIUS_INNER, 0.16, 24, 48]} />
            <primitive object={capMat} attach="material" />
          </mesh>

          <mesh castShadow position={[0, 0, 2.1]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.28, 0.32, 0.6, 32]} />
            <primitive object={capMat} attach="material" />
          </mesh>

          <mesh castShadow position={[0, 0, 2.8]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 1.4, 32]} />
            <primitive object={shaftMat} attach="material" />
          </mesh>
          <mesh castShadow position={[0, 0, -1.4]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.15, 0.15, 0.4, 32]} />
            <primitive object={shaftMat} attach="material" />
          </mesh>
        </group>

        <group position={[0, 0.3, 0]}>
          <mesh castShadow receiveShadow position={[0, 0, 0]}>
            <boxGeometry args={[3.6, 0.6, 2.4]} />
            <primitive object={baseMat} attach="material" />
          </mesh>
          <mesh castShadow receiveShadow position={[-1.5, -0.28, 0]}>
            <boxGeometry args={[0.5, 0.15, 2.6]} />
            <primitive object={baseMat} attach="material" />
          </mesh>
          <mesh castShadow receiveShadow position={[1.5, -0.28, 0]}>
            <boxGeometry args={[0.5, 0.15, 2.6]} />
            <primitive object={baseMat} attach="material" />
          </mesh>
          {[-1.3, 1.3].map((x) =>
            [-0.9, 0.9].map((z) => (
              <mesh key={`bolt-${x}-${z}`} castShadow position={[x, 0.32, z]}>
                <cylinderGeometry args={[0.08, 0.08, 0.16, 12]} />
                <primitive object={shaftMat} attach="material" />
              </mesh>
            ))
          )}
        </group>
      </group>
    );
  }
);

DemoModel.displayName = 'DemoModel';

export default DemoModel;
