import { Vector3 } from 'three';
import { Singularity, SingularityType, SpectralResult, StabilityType, SimulationState, EquilibriumPoint } from '../types';
import { nanoid } from 'nanoid';

/**
 * Calculates the local 3D velocity vector at point 'pos'.
 */
export const getVelocity = (pos: Vector3, singularities: Singularity[]): Vector3 => {
  const result = new Vector3(0, 0, 0);
  const temp = new Vector3();

  singularities.forEach((s) => {
    temp.subVectors(pos, s.position);
    const distSq = temp.lengthSq();
    const w = s.weight;
    
    const attenuation = Math.exp(-distSq / 50);

    switch (s.type) {
      case SingularityType.ELLIPTIC: {
        const rotation = new Vector3(-temp.y, temp.x, temp.z * 0.1).multiplyScalar(2.0);
        const radial = temp.clone().multiplyScalar(-w * 0.15);
        result.add(rotation.add(radial).multiplyScalar(attenuation));
        break;
      }
      case SingularityType.HYPERBOLIC: {
        const saddle = new Vector3(temp.x * w, temp.y * w, -temp.z * w * 2.5);
        result.add(saddle.multiplyScalar(attenuation));
        break;
      }
      case SingularityType.PARABOLIC:
      case SingularityType.POINT: {
        const strength = -w * 8.0 / (distSq + 0.8);
        result.add(temp.multiplyScalar(strength));
        break;
      }
    }
  });

  // Dissipative global damping ensures system stability and prevents divergence to infinity
  result.add(pos.clone().multiplyScalar(-0.015));
  return result;
};

export const rk4Step = (pos: Vector3, singularities: Singularity[], dt: number): Vector3 => {
  const k1 = getVelocity(pos, singularities);
  const k2 = getVelocity(pos.clone().add(k1.clone().multiplyScalar(dt / 2)), singularities);
  const k3 = getVelocity(pos.clone().add(k2.clone().multiplyScalar(dt / 2)), singularities);
  const k4 = getVelocity(pos.clone().add(k3.clone().multiplyScalar(dt)), singularities);

  const delta = k1.add(k2.multiplyScalar(2)).add(k3.multiplyScalar(2)).add(k4).multiplyScalar(dt / 6);
  return pos.clone().add(delta);
};

export const getJacobian = (pos: Vector3, singularities: Singularity[]): number[][] => {
  const eps = 0.005;
  const J = Array.from({ length: 3 }, () => [0, 0, 0]);
  const axes = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];

  for (let j = 0; j < 3; j++) {
    const vPlus = getVelocity(pos.clone().add(axes[j].clone().multiplyScalar(eps)), singularities);
    const vMinus = getVelocity(pos.clone().sub(axes[j].clone().multiplyScalar(eps)), singularities);
    J[0][j] = (vPlus.x - vMinus.x) / (2 * eps);
    J[1][j] = (vPlus.y - vMinus.y) / (2 * eps);
    J[2][j] = (vPlus.z - vMinus.z) / (2 * eps);
  }
  return J;
};

export const getDeterminant = (J: number[][]): number => {
  return J[0][0] * (J[1][1] * J[2][2] - J[1][2] * J[2][1]) -
         J[0][1] * (J[1][0] * J[2][2] - J[1][2] * J[2][0]) +
         J[0][2] * (J[1][0] * J[2][1] - J[1][1] * J[2][0]);
};

export const getTrace = (J: number[][]): number => {
  return J[0][0] + J[1][1] + J[2][2];
};

const getCharacterization = (spectral: SpectralResult): string => {
  const evals = spectral.eigenvalues;
  const hasPos = evals.some(e => e > 0.05);
  const hasNeg = evals.some(e => e < -0.05);
  const isSpiral = spectral.stability === StabilityType.ELLIPTIC;

  if (isSpiral) return "Spiral";
  if (hasPos && hasNeg) return "Saddle";
  if (hasPos) return "Source";
  if (hasNeg) return "Sink";
  return "Stable Center";
};

export const analyzeSpectral = (pos: Vector3, singularities: Singularity[]): SpectralResult => {
  const J = getJacobian(pos, singularities);
  const evals = [J[0][0], J[1][1], J[2][2]];
  
  const hasPos = evals.some(e => e > 0.01);
  const hasNeg = evals.some(e => e < -0.01);
  
  let stability = StabilityType.PARABOLIC;
  if (hasPos && hasNeg) stability = StabilityType.HYPERBOLIC;
  else if (Math.abs(J[0][1] - J[1][0]) > 0.5) stability = StabilityType.ELLIPTIC;

  return {
    eigenvalues: evals,
    imaginaryParts: [0, 0, 0],
    stability
  };
};

export const findEquilibrium = (seed: Vector3, singularities: Singularity[], maxIter = 15): Vector3 | null => {
  let curr = seed.clone();
  for (let i = 0; i < maxIter; i++) {
    const v = getVelocity(curr, singularities);
    if (v.length() < 1e-4) return curr;

    const J = getJacobian(curr, singularities);
    const det = getDeterminant(J);

    if (Math.abs(det) < 1e-9) return null;

    const invJ = [
      [(J[1][1]*J[2][2] - J[1][2]*J[2][1])/det, (J[0][2]*J[2][1] - J[0][1]*J[2][2])/det, (J[0][1]*J[1][2] - J[0][2]*J[1][1])/det],
      [(J[1][2]*J[2][0] - J[1][0]*J[2][2])/det, (J[0][0]*J[2][2] - J[0][2]*J[2][0])/det, (J[0][2]*J[1][0] - J[0][0]*J[1][2])/det],
      [(J[1][0]*J[2][1] - J[1][1]*J[2][0])/det, (J[0][1]*J[2][0] - J[0][0]*J[2][1])/det, (J[0][0]*J[1][1] - J[0][1]*J[1][0])/det]
    ];

    const dx = invJ[0][0]*v.x + invJ[0][1]*v.y + invJ[0][2]*v.z;
    const dy = invJ[1][0]*v.x + invJ[1][1]*v.y + invJ[1][2]*v.z;
    const dz = invJ[2][0]*v.x + invJ[2][1]*v.y + invJ[2][2]*v.z;

    curr.x -= dx;
    curr.y -= dy;
    curr.z -= dz;

    if (curr.length() > 30) return null;
  }
  return null;
};

export const scanAllEquilibria = (singularities: Singularity[]): EquilibriumPoint[] => {
  const seeds: Vector3[] = [];
  singularities.forEach(s => seeds.push(s.position.clone()));
  for(let i=0; i<singularities.length; i++) {
    for(let j=i+1; j<singularities.length; j++) {
      seeds.push(singularities[i].position.clone().add(singularities[j].position).multiplyScalar(0.5));
    }
  }

  const found: EquilibriumPoint[] = [];
  seeds.forEach(seed => {
    const eqPos = findEquilibrium(seed, singularities);
    if (eqPos) {
      // CRITICAL FIX: Ensure we are not accidentally picking up a primary generator
      const isGenerator = singularities.some(s => s.position.distanceTo(eqPos) < 0.25);
      if (isGenerator) return;

      if (!found.some(f => f.position.distanceTo(eqPos) < 0.1)) {
        const spectral = analyzeSpectral(eqPos, singularities);
        found.push({
          id: nanoid(),
          position: eqPos,
          type: spectral.stability,
          spectral
        });
      }
    }
  });
  return found;
};

const getCharLabels = (singularities: Singularity[], equilibria: EquilibriumPoint[]) => {
  const typeToChar = (type: SingularityType): string => {
    switch (type) {
      case SingularityType.ELLIPTIC: return 'E';
      case SingularityType.HYPERBOLIC: return 'H';
      case SingularityType.PARABOLIC: return 'P';
      case SingularityType.POINT: return 'N';
      default: return 'G';
    }
  };

  const counters: Record<string, number> = { E: 0, H: 0, P: 0, N: 0, I: 0 };
  
  const gens = singularities.map(s => {
    const char = typeToChar(s.type);
    counters[char]++;
    return { ...s, label: `${char}_{${counters[char]}}` };
  });

  const inds = equilibria.map(e => {
    counters.I++;
    return { ...e, label: `I_{${counters.I}}` };
  });

  return { gens, inds };
};

export const generateTikZ = (singularities: Singularity[], equilibria: EquilibriumPoint[] = []): string => {
  const { gens, inds } = getCharLabels(singularities, equilibria);

  let tikz = `% TikZ Block: 3D Dynamical System Phase Portrait\n`;
  tikz += `% Exported from Aetheric Manifold Voyager\n\n`;
  tikz += `\\begin{figure}[h!]\n`;
  tikz += `  \\centering\n`;
  tikz += `  \\begin{tikzpicture}[x=0.5cm, y=0.5cm, z=0.3cm, >=stealth]\n`;
  tikz += `    % Axis Setup\n`;
  tikz += `    \\draw[->, gray!30] (-12,0,0) -- (12,0,0) node[right] {$x$};\n`;
  tikz += `    \\draw[->, gray!30] (0,-12,0) -- (0,12,0) node[above] {$y$};\n`;
  tikz += `    \\draw[->, gray!30] (0,0,-8) -- (0,0,8) node[below] {$z$};\n\n`;

  tikz += `    % Generators (Primary fixed points)\n`;
  gens.forEach(s => {
    let color = 'black';
    if (s.type === SingularityType.ELLIPTIC) color = 'red!90!black';
    else if (s.type === SingularityType.PARABOLIC || s.type === SingularityType.POINT) color = 'green!80!black';
    else if (s.type === SingularityType.HYPERBOLIC) color = 'blue!90!black';
    tikz += `    \\fill[${color}] (${s.position.x.toFixed(2)}, ${s.position.y.toFixed(2)}, ${s.position.z.toFixed(2)}) circle (3pt) node[anchor=south, font=\\tiny] {$${s.label}$};\n`;
  });

  tikz += `\n    % Induced Equilibrium Points (Secondary fixed points)\n`;
  inds.forEach(e => {
    let color = 'black';
    if (e.type === StabilityType.ELLIPTIC) color = 'red!60';
    else if (e.type === StabilityType.PARABOLIC) color = 'green!60';
    else if (e.type === StabilityType.HYPERBOLIC) color = 'blue!60';
    tikz += `    \\draw[${color}, ultra thin] (${e.position.x.toFixed(2)}, ${e.position.y.toFixed(2)}, ${e.position.z.toFixed(2)}) +(-2pt,-2pt) -- +(2pt,2pt) +(-2pt,2pt) -- +(2pt,-2pt) node[anchor=north, font=\\tiny] {$${e.label}$};\n`;
  });

  tikz += `  \\end{tikzpicture}\n`;
  tikz += `  \\caption{Manifold dynamics phase portrait including induced equilibria.}\n`;
  tikz += `\\end{figure}\n\n`;

  tikz += `% Stability Appendix: Linearized Flow Tensors\n`;
  tikz += `\\begin{table}[h!]\n`;
  tikz += `  \\centering\n`;
  tikz += `  \\scriptsize\n`;
  tikz += `  \\begin{tabular}{l c c c c l}\n`;
  tikz += `    \\textbf{ID} & \\textbf{Position} $\\vec{p}$ & \\textbf{Jacobian} $J$ & $\\text{Tr}(J)$ & $|J|$ & \\textbf{Type} \\\\ \\hline\n`;

  const allPoints = [
    ...gens.map(m => ({...m, spectral: analyzeSpectral(m.position, singularities)})), 
    ...inds
  ];
  
  allPoints.forEach(p => {
    const J = getJacobian(p.position, singularities);
    const tr = getTrace(J);
    const det = getDeterminant(J);
    const posVec = `(${p.position.x.toFixed(1)}, ${p.position.y.toFixed(1)}, ${p.position.z.toFixed(1)})`;
    const jacMat = `\\begin{psmallmatrix} ${J[0][0].toFixed(2)} & ${J[0][1].toFixed(2)} & ${J[0][2].toFixed(2)} \\\\ ${J[1][0].toFixed(2)} & ${J[1][1].toFixed(2)} & ${J[1][2].toFixed(2)} \\\\ ${J[2][0].toFixed(2)} & ${J[2][1].toFixed(2)} & ${J[2][2].toFixed(2)} \\end{psmallmatrix}`;
    const char = getCharacterization(p.spectral);
    tikz += `    $${p.label}$ & $${posVec}$ & $${jacMat}$ & ${tr.toFixed(3)} & ${det.toFixed(3)} & ${char} \\\\\n`;
  });

  tikz += `    \\hline\n`;
  tikz += `  \\end{tabular}\n`;
  tikz += `  \\caption{Local spectral characteristics for all detected equilibria.}\n`;
  tikz += `\\end{table}`;

  return tikz;
};

export const generateUniverseXML = (state: SimulationState): string => {
  const { gens, inds } = getCharLabels(state.singularities, state.equilibria);
  
  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<Universe particles="${state.particleCount}">\n`;
  
  gens.forEach(s => {
    const J = getJacobian(s.position, state.singularities);
    const spec = analyzeSpectral(s.position, state.singularities);
    xml += `  <Generator name="${s.label.replace(/[{}]/g, '')}" type="${typeToCode(s.type)}" weight="${s.weight.toFixed(3)}" x="${s.position.x.toFixed(3)}" y="${s.position.y.toFixed(3)}" z="${s.position.z.toFixed(3)}">\n`;
    xml += `    <Spectral character="${getCharacterization(spec)}" det="${getDeterminant(J).toFixed(4)}" trace="${getTrace(J).toFixed(4)}">\n`;
    xml += `      <Jacobian flattened="${J.flat().map(v => v.toFixed(6)).join(',')}" />\n`;
    xml += `    </Spectral>\n`;
    xml += `  </Generator>\n`;
  });

  inds.forEach(e => {
    const J = getJacobian(e.position, state.singularities);
    xml += `  <InducedNode name="${e.label.replace(/[{}]/g, '')}" x="${e.position.x.toFixed(3)}" y="${e.position.y.toFixed(3)}" z="${e.position.z.toFixed(3)}" character="${getCharacterization(e.spectral)}">\n`;
    xml += `    <Spectral det="${getDeterminant(J).toFixed(4)}" trace="${getTrace(J).toFixed(4)}">\n`;
    xml += `      <Jacobian flattened="${J.flat().map(v => v.toFixed(6)).join(',')}" />\n`;
    xml += `    </Spectral>\n`;
    xml += `  </InducedNode>\n`;
  });

  xml += `</Universe>`;
  return xml;
};

const typeToCode = (type: SingularityType): string => {
  if (type === SingularityType.ELLIPTIC) return 'elli';
  if (type === SingularityType.HYPERBOLIC) return 'hype';
  if (type === SingularityType.PARABOLIC) return 'para';
  return 'node';
};

const codeToType = (code: string): SingularityType => {
  const normalized = code.toLowerCase();
  if (normalized === 'elli') return SingularityType.ELLIPTIC;
  if (normalized === 'hype' || normalized === 'hyper') return SingularityType.HYPERBOLIC;
  if (normalized === 'para') return SingularityType.PARABOLIC;
  return SingularityType.POINT;
};

export const parseUniverseXML = (xmlString: string): Partial<SimulationState> | null => {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlString, 'application/xml');
    const universe = doc.querySelector('Universe');
    if (!universe) throw new Error('No Universe tag found');

    const particles = parseInt(universe.getAttribute('particles') || '15000');
    const generators = universe.querySelectorAll('Generator');
    const singularities: Singularity[] = [];

    generators.forEach(g => {
      const typeCode = g.getAttribute('type') || 'node';
      const weight = parseFloat(g.getAttribute('weight') || '1.0');
      
      let x = 0, y = 0, z = 0;
      if (g.hasAttribute('x')) {
        x = parseFloat(g.getAttribute('x') || '0');
        y = parseFloat(g.getAttribute('y') || '0');
        z = parseFloat(g.getAttribute('z') || '0');
      } else if (g.hasAttribute('r')) {
        const r = Math.min(25, Math.abs(parseFloat(g.getAttribute('r') || '0')));
        const p = parseFloat(g.getAttribute('p') || '0'); 
        const t = parseFloat(g.getAttribute('t') || '0'); 
        const pRad = p * (Math.PI / 180);
        const tRad = t * (Math.PI / 180);
        x = r * Math.cos(tRad) * Math.cos(pRad);
        y = r * Math.cos(tRad) * Math.sin(pRad);
        z = r * Math.sin(tRad);
      }

      singularities.push({
        id: nanoid(),
        type: codeToType(typeCode),
        position: new Vector3(x, y, z),
        weight: weight,
        params: {}
      });
    });

    return { particleCount: particles, singularities };
  } catch (err) {
    console.error('XML Parse Error:', err);
    return null;
  }
};
