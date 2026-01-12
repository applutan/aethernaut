import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferAttribute as ThreeBufferAttribute, Points as ThreePoints, Vector3, AdditiveBlending } from 'three';
import { Singularity } from '../types';
import { rk4Step } from '../services/mathEngine';

interface AetherFlowProps {
  singularities: Singularity[];
  count: number;
  stepSize: number;
  isRiding: boolean;
  isPaused: boolean;
  onRideUpdate?: (pos: Vector3) => void;
}

const AetherFlow: React.FC<AetherFlowProps> = ({ singularities, count, stepSize, isRiding, isPaused, onRideUpdate }) => {
  const pointsRef = useRef<ThreePoints>(null!);
  
  // Memoize positions and colors. This only recalculates when count changes.
  const { positions, colors } = useMemo(() => {
    const p = new Float32Array(count * 3);
    const c = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // 3D Spherical Distribution
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = 15 * Math.pow(Math.random(), 1/3);
      
      p[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      p[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      p[i * 3 + 2] = r * Math.cos(phi);
      
      c[i * 3] = 0.5;
      c[i * 3 + 1] = 0.5;
      c[i * 3 + 2] = 1.0;
    }
    return { positions: p, colors: c };
  }, [count]);

  useFrame((state, delta) => {
    // Basic guards
    if (!pointsRef.current || isPaused) return;
    
    const geom = pointsRef.current.geometry;
    const posAttr = geom.attributes.position as ThreeBufferAttribute;
    const colAttr = geom.attributes.color as ThreeBufferAttribute;
    
    if (!posAttr || !colAttr) return;

    const posArr = posAttr.array as Float32Array;
    const colArr = colAttr.array as Float32Array;

    const tempPos = new Vector3();
    const dt = Math.min(delta, 0.03) * stepSize * 5;
    const currentCount = posAttr.count;

    for (let i = 0; i < currentCount; i++) {
      const idx = i * 3;
      tempPos.set(posArr[idx], posArr[idx + 1], posArr[idx + 2]);
      
      // Compute next position
      const nextPos = rk4Step(tempPos, singularities, dt);
      
      // Boundary check and NaN recovery
      if (nextPos.lengthSq() > 1600 || isNaN(nextPos.x) || isNaN(nextPos.y) || isNaN(nextPos.z)) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = 10 + Math.random() * 5;
        nextPos.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );
      }

      posArr[idx] = nextPos.x;
      posArr[idx + 1] = nextPos.y;
      posArr[idx + 2] = nextPos.z;

      // Color mapping based on velocity magnitude
      const vel = nextPos.distanceTo(tempPos) / (dt || 0.001);
      colArr[idx] = 0.1 + Math.min(vel * 1.5, 0.9);
      colArr[idx + 1] = 0.3 + (1 - Math.min(vel, 1)) * 0.4;
      colArr[idx + 2] = 0.6 + Math.min(vel * 0.5, 0.4);

      if (isRiding && i === 0) onRideUpdate?.(nextPos);
    }
    
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} key={`aether-points-${count}`}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={colors.length / 3}
          array={colors}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.08}
        vertexColors
        transparent
        opacity={0.7}
        blending={AdditiveBlending}
        depthWrite={false}
        sizeAttenuation={true}
      />
    </points>
  );
};

export default AetherFlow;