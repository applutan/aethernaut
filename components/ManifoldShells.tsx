
import React from 'react';
import { Sphere, MeshDistortMaterial } from '@react-three/drei';
import { Singularity, SingularityType } from '../types';
import { AdditiveBlending } from 'three';

interface ManifoldShellsProps {
  singularities: Singularity[];
  visible: boolean;
}

const ManifoldShells: React.FC<ManifoldShellsProps> = ({ singularities, visible }) => {
  if (!visible) return null;

  return (
    <group>
      {singularities.map((s) => {
        let color = "#ffffff";
        if (s.type === SingularityType.ELLIPTIC) color = "#f87171"; // Red
        else if (s.type === SingularityType.PARABOLIC || s.type === SingularityType.POINT) color = "#4ade80"; // Green
        else if (s.type === SingularityType.HYPERBOLIC) color = "#60a5fa"; // Blue

        const scale = Math.abs(s.weight) * 1.2;

        return (
          <group key={s.id} position={s.position}>
            <Sphere args={[0.2, 32, 32]}>
              <meshBasicMaterial color={color} toneMapped={false} />
            </Sphere>
            
            <Sphere args={[scale, 32, 32]}>
              <MeshDistortMaterial
                color={color}
                speed={2}
                distort={0.3}
                radius={1}
                transparent
                opacity={0.15}
                blending={AdditiveBlending}
                depthWrite={false}
              />
            </Sphere>

            {(s.type === SingularityType.ELLIPTIC || s.type === SingularityType.HYPERBOLIC) && (
              <mesh rotation={[0, 0, 0]}>
                <ringGeometry args={[scale * 0.95, scale * 1.05, 64]} />
                <meshBasicMaterial color={color} transparent opacity={0.3} side={2} blending={AdditiveBlending} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
};

export default ManifoldShells;
