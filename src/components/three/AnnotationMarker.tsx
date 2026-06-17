import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Billboard } from '@react-three/drei';
import * as THREE from 'three';
import type { AnnotationType } from '@/types';

export interface AnnotationMarkerProps {
  id?: string;
  position: [number, number, number];
  targetPosition?: [number, number, number];
  type: AnnotationType;
  color?: string;
  content?: string;
  onClick?: (id: string) => void;
  selected?: boolean;
}

const DEFAULT_COLORS: Record<AnnotationType, string> = {
  arrow: '#ff6b6b',
  text: '#4ecdc4',
  area: '#ffd93d',
  dimension: '#6c5ce7',
  comment: '#a29bfe',
};

const TYPE_LABELS: Record<AnnotationType, string> = {
  arrow: '→',
  text: 'T',
  area: '■',
  dimension: '⇔',
  comment: '💬',
};

const AnnotationMarker: React.FC<AnnotationMarkerProps> = ({
  id = 'annotation-1',
  position,
  targetPosition,
  type,
  color,
  content = '',
  onClick,
  selected = false,
}) => {
  const markerRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const pulseRef = useRef(0);

  const markerColor = color || DEFAULT_COLORS[type];
  const colorHex = useRef(new THREE.Color(markerColor).getHex()).current;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    pulseRef.current = (Math.sin(t * 4) + 1) / 2;
    if (markerRef.current) {
      const scale = 1 + (selected || hovered ? pulseRef.current * 0.15 : 0);
      markerRef.current.scale.setScalar(scale);
    }
  });

  const handleClick = (e: any) => {
    e.stopPropagation();
    if (onClick) onClick(id);
  };

  const renderArrowLine = () => {
    if (!targetPosition) return null;
    const start = new THREE.Vector3(...position);
    const end = new THREE.Vector3(...targetPosition);
    const direction = new THREE.Vector3().subVectors(end, start).normalize();
    const arrowLength = start.distanceTo(end);
    const arrowHelper = new THREE.ArrowHelper(direction, start, arrowLength, colorHex, 0.35, 0.18);
    return <primitive object={arrowHelper} />;
  };

  const renderDimensionLine = () => {
    if (!targetPosition) return null;
    const points = [new THREE.Vector3(...position), new THREE.Vector3(...targetPosition)];
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color: colorHex,
      linewidth: selected || hovered ? 3 : 2,
      transparent: true,
      opacity: selected || hovered ? 1 : 0.85,
    });
    const line = new THREE.Line(geometry, material);
    return <primitive object={line} />;
  };

  return (
    <group ref={markerRef} position={position}>
      {(type === 'dimension') && renderDimensionLine()}
      {(type === 'arrow' || type === 'area') && targetPosition && renderArrowLine()}
      <Billboard follow lockX={false} lockY={false} lockZ={false}>
        <group
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            setHovered(false);
            document.body.style.cursor = 'default';
          }}
          onPointerDown={handleClick}
        >
          <mesh>
            <sphereGeometry args={[0.14, 24, 24]} />
            <meshBasicMaterial
              color={colorHex}
              transparent
              opacity={selected ? 1 : 0.9}
            />
          </mesh>
          <mesh>
            <ringGeometry args={[0.16, 0.2, 32]} />
            <meshBasicMaterial
              color={colorHex}
              transparent
              opacity={(selected || hovered) ? 0.8 + pulseRef.current * 0.2 : 0.5}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh>
            <ringGeometry args={[0.24, 0.25, 32]} />
            <meshBasicMaterial
              color={colorHex}
              transparent
              opacity={(selected || hovered) ? pulseRef.current * 0.7 : 0}
              side={THREE.DoubleSide}
            />
          </mesh>
          <Html
            center
            distanceFactor={8}
            position={[0, 0.45, 0]}
            zIndexRange={[50, 0]}
            style={{ pointerEvents: 'none' }}
          >
            <div
              style={{
                background: selected || hovered
                  ? `linear-gradient(135deg, ${markerColor}dd, ${markerColor}99)`
                  : `linear-gradient(135deg, rgba(30,34,46,0.95), rgba(20,24,34,0.92))`,
                border: `1.5px solid ${markerColor}`,
                borderRadius: 10,
                padding: '8px 14px',
                fontSize: 12,
                fontWeight: 500,
                color: selected || hovered ? '#fff' : '#e2e8f0',
                boxShadow: selected
                  ? `0 0 20px ${markerColor}66, 0 4px 12px rgba(0,0,0,0.3)`
                  : '0 2px 8px rgba(0,0,0,0.25)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                whiteSpace: 'nowrap',
                maxWidth: 260,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                transform: 'translateX(-50%)',
                left: '50%',
                transition: 'all 0.2s ease',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 20,
                  height: 20,
                  borderRadius: 6,
                  background: `${markerColor}33`,
                  color: markerColor,
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                {TYPE_LABELS[type]}
              </span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {content || '标注'}
              </span>
            </div>
          </Html>
        </group>
      </Billboard>
    </group>
  );
};

export default AnnotationMarker;
