
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Grid, PerspectiveCamera, TransformControls } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { Vector3, Group as ThreeGroup, AdditiveBlending } from 'three';
import { nanoid } from 'nanoid';

import { Singularity, SingularityType, StabilityType, SimulationState, SpectralResult, LAB_CONFIG, EquilibriumPoint } from './types';
import { analyzeSpectral, generateTikZ, generateUniverseXML, parseUniverseXML, scanAllEquilibria } from './services/mathEngine';
import Sidebar from './components/Sidebar';
import AetherFlow from './components/AetherFlow';
import ManifoldShells from './components/ManifoldShells';
import HelpOverlay from './components/HelpOverlay';
import VideoStudio from './components/VideoStudio';

const RideFollower: React.FC<{ isActive: boolean; targetPos: Vector3 }> = ({ isActive, targetPos }) => {
  const { camera } = useThree();
  const lookAtPos = useRef(new Vector3(0, 0, 0));

  useFrame(() => {
    if (!isActive || !targetPos) return;
    const offset = new Vector3(0, 8, 12);
    const desiredPos = targetPos.clone().add(offset);
    camera.position.lerp(desiredPos, 0.05);
    lookAtPos.current.lerp(targetPos, 0.1);
    camera.lookAt(lookAtPos.current);
  });
  return null;
};

const InducedNodes: React.FC<{ equilibria: EquilibriumPoint[] }> = ({ equilibria }) => {
  return (
    <group>
      {equilibria.map(e => {
        let color = "#ffffff";
        if (e.type === StabilityType.ELLIPTIC) color = "#ff4444";
        else if (e.type === StabilityType.PARABOLIC) color = "#44ff44";
        else if (e.type === StabilityType.HYPERBOLIC) color = "#4444ff";
        
        return (
          <mesh key={e.id} position={e.position}>
            <octahedronGeometry args={[0.15, 0]} />
            <meshBasicMaterial color={color} transparent opacity={0.8} blending={AdditiveBlending} />
          </mesh>
        );
      })}
    </group>
  );
};

const SingularityController: React.FC<{
  singularity: Singularity;
  isSelected: boolean;
  isRiding: boolean;
  onSelect: (id: string) => void;
  onUpdate: (id: string, pos: Vector3) => void;
  onDraggingChanged: (isDragging: boolean) => void;
}> = ({ singularity, isSelected, isRiding, onSelect, onUpdate, onDraggingChanged }) => {
  const groupRef = useRef<ThreeGroup>(null!);

  useEffect(() => {
    if (groupRef.current && !isSelected) {
      groupRef.current.position.copy(singularity.position);
    }
  }, [singularity.position, isSelected]);

  return (
    <>
      <group ref={groupRef} position={singularity.position}>
        <mesh 
          onClick={(e: any) => { 
            e.stopPropagation(); 
            onSelect(singularity.id); 
          }}
          onPointerOver={(e) => { document.body.style.cursor = 'pointer'; }}
          onPointerOut={(e) => { document.body.style.cursor = 'auto'; }}
        >
          <sphereGeometry args={[0.6, 16, 16]} />
          <meshBasicMaterial 
            color={isSelected ? "#ffffff" : "#666666"} 
            transparent 
            opacity={0.05} 
          />
        </mesh>
      </group>
      
      {isSelected && !isRiding && (
        <TransformControls 
          object={groupRef.current}
          mode="translate"
          onMouseDown={() => onDraggingChanged(true)}
          onMouseUp={() => {
            onDraggingChanged(false);
            if (groupRef.current) {
              onUpdate(singularity.id, groupRef.current.position.clone());
            }
          }}
        />
      )}
    </>
  );
};

const App: React.FC = () => {
  const [state, setState] = useState<SimulationState>({
    singularities: [
      { id: 's1', type: SingularityType.ELLIPTIC, position: new Vector3(5, 3, 0), weight: 1.5, params: {} },
      { id: 's2', type: SingularityType.HYPERBOLIC, position: new Vector3(-5, -3, 2), weight: 1.0, params: {} },
      { id: 's3', type: SingularityType.PARABOLIC, position: new Vector3(0, 0, -4), weight: -0.8, params: {} }
    ],
    equilibria: [],
    particleCount: LAB_CONFIG.PARTICLES.DEFAULT,
    stepSize: 0.1,
    influenceRadius: 20,
    showManifolds: true,
    isRidingFlow: false,
    rideTargetId: null,
    isPaused: false
  });

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [spectral, setSpectral] = useState<SpectralResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showStudio, setShowStudio] = useState(false);
  const rideCameraPos = useRef<Vector3>(new Vector3(0, 0, 0));
  const canvasRef = useRef<HTMLCanvasElement>(null!);

  useEffect(() => {
    // Scan for induced nodes whenever generators change
    const newEqs = scanAllEquilibria(state.singularities);
    setState(prev => ({ ...prev, equilibria: newEqs }));
  }, [state.singularities]);

  useEffect(() => {
    if (selectedId) {
      const selected = state.singularities.find(s => s.id === selectedId);
      if (selected) setSpectral(analyzeSpectral(selected.position, state.singularities));
    } else setSpectral(null);
  }, [selectedId, state.singularities]);

  const handleAdd = (type: SingularityType) => {
    const lim = LAB_CONFIG.COORDS.SPAWN_LIMIT;
    const newS: Singularity = {
      id: nanoid(),
      type,
      position: new Vector3(
        (Math.random() - 0.5) * lim * 2,
        (Math.random() - 0.5) * lim * 2,
        (Math.random() - 0.5) * (lim / 2) * 2
      ),
      weight: LAB_CONFIG.WEIGHT.DEFAULT,
      params: {}
    };
    setState(prev => ({ ...prev, singularities: [...prev.singularities, newS] }));
    setSelectedId(newS.id);
  };

  const updatePosition = useCallback((id: string, pos: Vector3) => {
    const c = LAB_CONFIG.COORDS;
    const clampedPos = new Vector3(
      Math.max(c.MIN, Math.min(c.MAX, pos.x)),
      Math.max(c.MIN, Math.min(c.MAX, pos.y)),
      Math.max(c.MIN, Math.min(c.MAX, pos.z))
    );
    
    setState(prev => ({
      ...prev,
      singularities: prev.singularities.map(s => s.id === id ? { ...s, position: clampedPos } : s)
    }));
  }, []);

  const handleTikZExport = () => {
    const snippet = generateTikZ(state.singularities, state.equilibria);
    navigator.clipboard.writeText(snippet);
  };

  const handleXMLExport = () => {
    const xml = generateUniverseXML(state);
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `universe_${new Date().getTime()}.xml`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleXMLImport = (xml: string) => {
    const newStateUpdate = parseUniverseXML(xml);
    if (newStateUpdate) {
      setState(prev => ({ ...prev, ...newStateUpdate }));
      setSelectedId(null);
    } else {
      alert("Failed to parse Aetheric XML. Boundary violation detected.");
    }
  };

  return (
    <div className="relative w-full h-screen bg-[#010409] overflow-hidden font-sans">
      <Canvas 
        ref={canvasRef}
        gl={{ preserveDrawingBuffer: true }}
        dpr={[1, 2]} 
        onPointerMissed={() => setSelectedId(null)}
      >
        <PerspectiveCamera makeDefault position={[18, 12, 18]} fov={40} />
        <OrbitControls enabled={!state.isRidingFlow && !isDragging} enableRotate={true} dampingFactor={0.05} />
        
        <AetherFlow 
          key={state.particleCount}
          singularities={state.singularities} 
          count={state.particleCount} 
          stepSize={state.stepSize}
          isRiding={state.isRidingFlow}
          isPaused={state.isPaused}
          onRideUpdate={(pos) => rideCameraPos.current.copy(pos)}
        />
        
        <ManifoldShells singularities={state.singularities} visible={state.showManifolds} />
        <InducedNodes equilibria={state.equilibria} />

        {state.singularities.map((s) => (
          <SingularityController 
            key={s.id} singularity={s} isSelected={selectedId === s.id}
            isRiding={state.isRidingFlow} onSelect={setSelectedId}
            onUpdate={updatePosition} onDraggingChanged={setIsDragging}
          />
        ))}

        <Grid infiniteGrid fadeDistance={40} cellColor="#1e293b" sectionColor="#334155" position={[0, -8, 0]} />
        
        <EffectComposer enableNormalPass={false}>
          <Bloom luminanceThreshold={0.4} intensity={0.8} radius={0.3} />
        </EffectComposer>

        <RideFollower isActive={state.isRidingFlow} targetPos={rideCameraPos.current} />
      </Canvas>

      <Sidebar 
        state={state} onUpdate={(u) => setState(prev => ({ ...prev, ...u }))}
        onAdd={handleAdd} onDelete={(id) => setState(prev => ({ ...prev, singularities: prev.singularities.filter(s => s.id !== id) }))}
        onExportTikZ={handleTikZExport}
        onExportXML={handleXMLExport}
        onImportXML={handleXMLImport}
        onOpenStudio={() => setShowStudio(true)}
        spectral={spectral} selectedId={selectedId} onDeselect={() => setSelectedId(null)}
        onShowHelp={() => setShowHelp(true)}
      />

      {showHelp && <HelpOverlay onClose={() => setShowHelp(false)} />}
      
      {showStudio && (
        <VideoStudio 
          onClose={() => setShowStudio(false)} 
          canvasRef={canvasRef} 
          singularities={state.singularities} 
        />
      )}

      <div className="absolute bottom-4 right-4 text-[10px] font-mono text-slate-600 tracking-tighter uppercase pointer-events-none select-none">
        Aetheric Manifold Voyager // v2.6-SPECTRAL
      </div>
    </div>
  );
};

export default App;
