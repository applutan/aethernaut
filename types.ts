
import React from 'react';
import { Vector3 } from 'three';
import { ThreeElements } from '@react-three/fiber';

declare global {
  namespace React {
    namespace JSX {
      interface IntrinsicElements extends ThreeElements {}
    }
  }
}

/**
 * LABORATORY CALIBRATION CONSTANTS
 */
export const LAB_CONFIG = {
  COORDS: {
    MIN: -15,
    MAX: 15,
    SPAWN_LIMIT: 12
  },
  WEIGHT: {
    MIN: -10,
    MAX: 10,
    DEFAULT: 1.5
  },
  PARTICLES: {
    MIN: 1000,
    MAX: 30000,
    DEFAULT: 15000
  }
};

export enum SingularityType {
  ELLIPTIC = 'Elliptic (Spiral/Center)',
  PARABOLIC = 'Parabolic (Node)',
  HYPERBOLIC = 'Hyperbolic (Saddle)',
  POINT = 'Point Attractor/Repeller'
}

export enum StabilityType {
  STABLE = 'Stable',
  UNSTABLE = 'Unstable',
  ELLIPTIC = 'Elliptic',
  PARABOLIC = 'Parabolic',
  HYPERBOLIC = 'Hyperbolic',
  CENTER = 'Center',
  SADDLE = 'Saddle'
}

export interface Singularity {
  id: string;
  type: SingularityType;
  position: Vector3;
  weight: number;
  params: Record<string, number>;
}

export interface EquilibriumPoint {
  id: string;
  position: Vector3;
  type: StabilityType;
  spectral: SpectralResult;
}

export interface SimulationState {
  singularities: Singularity[];
  equilibria: EquilibriumPoint[];
  particleCount: number;
  stepSize: number;
  influenceRadius: number;
  showManifolds: boolean;
  isRidingFlow: boolean;
  rideTargetId: string | null;
  isPaused: boolean;
}

export interface SpectralResult {
  eigenvalues: number[]; // Approximate real parts
  imaginaryParts: number[]; // Not fully computed in simple JS, but used for classification
  stability: StabilityType;
}
