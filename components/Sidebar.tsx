
import React, { useState, useRef } from 'react';
import { Plus, Trash2, Camera, Info, Download, Activity, Hash, Video, Pause, Play, Check, X, HelpCircle, Save, Upload, Orbit } from 'lucide-react';
import { Singularity, SingularityType, SimulationState, SpectralResult, LAB_CONFIG } from '../types';
import { Vector3 } from 'three';
import { getJacobian } from '../services/mathEngine';

interface SidebarProps {
  state: SimulationState;
  onUpdate: (update: Partial<SimulationState>) => void;
  onAdd: (type: SingularityType) => void;
  onDelete: (id: string) => void;
  onExportTikZ: () => void;
  onExportXML: () => void;
  onImportXML: (xml: string) => void;
  onOpenStudio: () => void;
  spectral: SpectralResult | null;
  selectedId: string | null;
  onDeselect: () => void;
  onShowHelp: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  state, onUpdate, onAdd, onDelete, onExportTikZ, onExportXML, onImportXML, onOpenStudio, spectral, selectedId, onDeselect, onShowHelp 
}) => {
  const [showCopied, setShowCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectedSingularity = state.singularities.find(s => s.id === selectedId);

  const handlePositionChange = (axis: 'x' | 'y' | 'z', value: string) => {
    let num = parseFloat(value);
    if (isNaN(num)) return;
    num = Math.max(LAB_CONFIG.COORDS.MIN, Math.min(LAB_CONFIG.COORDS.MAX, num));

    const newSingularities = state.singularities.map(s => {
      if (s.id === selectedId) {
        const nextPos = s.position.clone();
        nextPos[axis] = num;
        return { ...s, position: nextPos };
      }
      return s;
    });
    onUpdate({ singularities: newSingularities });
  };

  const handleTikZClick = () => {
    onExportTikZ();
    setShowCopied(true);
    setTimeout(() => setShowCopied(false), 2000);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      onImportXML(content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const renderLinearEquation = () => {
    if (!selectedSingularity) return null;
    const J = getJacobian(selectedSingularity.position, state.singularities);
    const formatVal = (v: number) => (v >= 0 ? `+${v.toFixed(2)}` : v.toFixed(2));

    return (
      <div className="font-serif italic text-[11px] text-indigo-200/80 leading-relaxed bg-slate-950/60 p-3 rounded-lg border border-indigo-500/10">
        <div className="flex items-center gap-2 mb-2 text-indigo-400 not-italic uppercase font-sans font-bold text-[9px]">
          <Hash className="w-3 h-3" /> Local Linear Model
        </div>
        <div>ẋ ≈ {formatVal(J[0][0])}Δx {formatVal(J[0][1])}Δy {formatVal(J[0][2])}Δz</div>
        <div>ẏ ≈ {formatVal(J[1][0])}Δx {formatVal(J[1][1])}Δy {formatVal(J[1][2])}Δz</div>
        <div>ż ≈ {formatVal(J[2][0])}Δx {formatVal(J[2][1])}Δy {formatVal(J[2][2])}Δz</div>
      </div>
    );
  };

  return (
    <div className="absolute top-4 left-4 w-80 h-[calc(100vh-2rem)] flex flex-col gap-4 pointer-events-none font-sans z-10">
      <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-700/50 p-6 rounded-2xl shadow-2xl pointer-events-auto flex flex-col gap-6 overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-700/50 pb-4">
          <div className="flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${state.isPaused ? 'bg-amber-500' : 'bg-indigo-500 animate-pulse'}`} />
            <h1 className="text-lg font-bold text-white uppercase tracking-tighter">Aetheric 3D</h1>
          </div>
          <button onClick={onShowHelp} className="p-2 text-slate-400 hover:text-indigo-300 transition-colors">
            <HelpCircle className="w-5 h-5" />
          </button>
        </div>

        <button 
          onClick={() => onUpdate({ isPaused: !state.isPaused })}
          className={`w-full py-3 rounded-xl border flex items-center justify-center gap-3 font-bold uppercase tracking-widest text-[10px] transition-all ${state.isPaused ? 'bg-amber-600/20 border-amber-500/50 text-amber-300 shadow-lg shadow-amber-500/10' : 'bg-slate-800/40 border-slate-700/50 text-slate-400 hover:bg-slate-800/60'}`}
        >
          {state.isPaused ? <><Play className="w-3 h-3 fill-current" /> Resume Flow</> : <><Pause className="w-3 h-3 fill-current" /> Pause Flow</>}
        </button>

        <div className="space-y-2">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center justify-between">
            Generators
            {state.equilibria.length > 0 && (
              <span className="text-[9px] text-emerald-400 normal-case font-mono animate-in fade-in duration-500">
                <Orbit className="inline w-3 h-3 mr-1" /> {state.equilibria.length} induced nodes found
              </span>
            )}
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => onAdd(SingularityType.ELLIPTIC)} className="p-2.5 bg-slate-800/40 border border-slate-700/50 rounded-xl text-[9px] font-bold text-red-400 hover:bg-red-500/10 transition-all text-left flex items-center gap-2">
              <Plus className="w-3 h-3" /> Elliptic
            </button>
            <button onClick={() => onAdd(SingularityType.HYPERBOLIC)} className="p-2.5 bg-slate-800/40 border border-slate-700/50 rounded-xl text-[9px] font-bold text-blue-400 hover:bg-blue-500/10 transition-all text-left flex items-center gap-2">
              <Plus className="w-3 h-3" /> Hyperbolic
            </button>
            <button onClick={() => onAdd(SingularityType.PARABOLIC)} className="p-2.5 bg-slate-800/40 border border-slate-700/50 rounded-xl text-[9px] font-bold text-green-400 hover:bg-green-600/10 transition-all text-left flex items-center gap-2">
              <Plus className="w-3 h-3" /> Parabolic
            </button>
            <button onClick={() => onAdd(SingularityType.POINT)} className="p-2.5 bg-slate-800/40 border border-slate-700/50 rounded-xl text-[9px] font-bold text-indigo-400 hover:bg-indigo-600/10 transition-all text-left flex items-center gap-2">
              <Plus className="w-3 h-3" /> Node
            </button>
          </div>
        </div>

        <div className="space-y-4 pt-2 border-t border-slate-800">
           <div className="flex justify-between items-center text-[10px] font-bold uppercase text-slate-500 tracking-wider">
             <span>Particle Count</span>
             <span className="font-mono text-indigo-400">{state.particleCount.toLocaleString()}</span>
           </div>
           <input 
             type="range" min={LAB_CONFIG.PARTICLES.MIN} max={LAB_CONFIG.PARTICLES.MAX} step="1000" 
             value={state.particleCount} 
             onChange={(e) => onUpdate({ particleCount: parseInt(e.target.value) })}
             className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
           />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button 
            onClick={() => onUpdate({ showManifolds: !state.showManifolds })}
            className={`flex items-center justify-center gap-2 p-2 border transition-all rounded-lg text-[10px] font-bold uppercase ${state.showManifolds ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400' : 'bg-slate-800/40 border-slate-700/50 text-slate-400'}`}
          >
            <Info className="w-3 h-3" /> {state.showManifolds ? 'Shells On' : 'Shells Off'}
          </button>
          <button 
            onClick={() => onUpdate({ isRidingFlow: !state.isRidingFlow })}
            className={`flex items-center justify-center gap-2 p-2 border transition-all rounded-lg text-[10px] font-bold uppercase ${state.isRidingFlow ? 'bg-indigo-500 border-indigo-400 text-white' : 'bg-slate-800/40 border-slate-700/50 text-slate-400'}`}
          >
            <Camera className="w-3 h-3" /> {state.isRidingFlow ? 'Sync Ride' : 'Free Cam'}
          </button>
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-800">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Universe I/O</label>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={onExportXML} className="p-2.5 bg-slate-800/40 border border-slate-700/50 rounded-xl text-[9px] font-bold text-slate-300 hover:bg-slate-700 transition-all flex items-center justify-center gap-2">
              <Save className="w-3 h-3" /> Save XML
            </button>
            <button onClick={() => fileInputRef.current?.click()} className="p-2.5 bg-slate-800/40 border border-slate-700/50 rounded-xl text-[9px] font-bold text-slate-300 hover:bg-slate-700 transition-all flex items-center justify-center gap-2">
              <Upload className="w-3 h-3" /> Load XML
            </button>
            <input ref={fileInputRef} type="file" accept=".xml" onChange={handleFileImport} className="hidden" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2">
          <button onClick={handleTikZClick} className={`p-3 border rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${showCopied ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'bg-slate-950/50 hover:bg-slate-900 border-slate-800 text-slate-400'}`}>
            {showCopied ? <><Check className="w-3 h-3" /> Copied!</> : <><Download className="w-3 h-3" /> TikZ Code</>}
          </button>
          <button onClick={onOpenStudio} className="p-3 bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/30 rounded-xl text-[10px] font-bold text-indigo-300 uppercase tracking-widest transition-all">
            <Video className="inline w-3 h-3 mr-2" /> Studio
          </button>
        </div>
      </div>

      {selectedSingularity && (
        <div className="bg-slate-900/90 backdrop-blur-xl border border-indigo-500/30 p-6 rounded-2xl shadow-2xl pointer-events-auto animate-in slide-in-from-left duration-300 space-y-5">
          <div className="flex justify-between items-center text-white">
             <div className="flex items-center gap-2">
               <Activity className="w-4 h-4 text-indigo-400" />
               <h3 className="text-xs font-bold uppercase tracking-widest">Spectral Focus</h3>
             </div>
             <button onClick={onDeselect} className="p-1 hover:bg-slate-700 rounded transition-colors"><X className="w-4 h-4" /></button>
          </div>
          
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {['x', 'y', 'z'].map((axis) => (
                <div key={axis} className="relative group">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-600 uppercase group-focus-within:text-indigo-500 transition-colors">{axis}</span>
                  <input 
                    type="number" step="0.1"
                    min={LAB_CONFIG.COORDS.MIN}
                    max={LAB_CONFIG.COORDS.MAX}
                    value={selectedSingularity.position[axis as 'x'|'y'|'z'].toFixed(2)}
                    onChange={(e) => handlePositionChange(axis as 'x'|'y'|'z', e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded py-2 pl-6 text-[10px] font-mono text-slate-200 outline-none focus:border-indigo-500/50"
                  />
                </div>
              ))}
            </div>

            {renderLinearEquation()}

            <div className="space-y-2">
               <div className="flex justify-between text-[9px] text-slate-500 font-bold uppercase tracking-tighter">
                 <span>System Weight (W)</span>
                 <span className="text-indigo-400 font-mono">{selectedSingularity.weight.toFixed(2)}</span>
               </div>
               <input 
                  type="range" 
                  min={LAB_CONFIG.WEIGHT.MIN} 
                  max={LAB_CONFIG.WEIGHT.MAX} 
                  step="0.1" 
                  value={selectedSingularity.weight} 
                  onChange={(e) => {
                    const weight = parseFloat(e.target.value);
                    onUpdate({ singularities: state.singularities.map(s => s.id === selectedId ? { ...s, weight } : s) });
                  }}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
               />
            </div>
            
            <button onClick={() => onDelete(selectedSingularity.id)} className="w-full p-2.5 bg-red-500/5 text-red-400/80 border border-red-500/10 hover:bg-red-500/10 rounded-lg text-[9px] font-bold uppercase transition-all">
              <Trash2 className="inline w-3 h-3 mr-2" /> Expunge Singularity
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sidebar;
