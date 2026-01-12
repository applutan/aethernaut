import React, { useState } from 'react';
import { X, Move3d, RotateCcw, Target, Zap, FileJson, Globe, Code } from 'lucide-react';

const HelpOverlay: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [tab, setTab] = useState<'controls' | 'xml'>('controls');

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-in fade-in duration-300">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700/50 rounded-3xl shadow-2xl p-8 space-y-6 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center border-b border-slate-800 pb-4 shrink-0">
          <div className="flex gap-4">
            <button 
              onClick={() => setTab('controls')}
              className={`text-lg font-bold uppercase tracking-tighter flex items-center gap-2 transition-colors ${tab === 'controls' ? 'text-white' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <Zap className={tab === 'controls' ? 'text-indigo-400' : 'text-slate-600'} /> Lab Guide
            </button>
            <button 
              onClick={() => setTab('xml')}
              className={`text-lg font-bold uppercase tracking-tighter flex items-center gap-2 transition-colors ${tab === 'xml' ? 'text-white' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <FileJson className={tab === 'xml' ? 'text-indigo-400' : 'text-slate-600'} /> XML Spectral Protocol
            </button>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full text-slate-400"><X /></button>
        </div>

        <div className="flex-1 overflow-y-auto pr-2 space-y-6">
          {tab === 'controls' ? (
            <div className="space-y-6 animate-in slide-in-from-bottom-2 duration-300">
              <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
                <div className="flex gap-4 p-4 bg-slate-800/30 rounded-2xl border border-slate-700/30">
                  <RotateCcw className="w-5 h-5 text-indigo-400 shrink-0" />
                  <p><span className="text-white font-bold">3D Rotation:</span> Left-click and drag anywhere on the canvas to rotate. Scroll to zoom.</p>
                </div>
                <div className="flex gap-4 p-4 bg-slate-800/30 rounded-2xl border border-slate-700/30">
                  <Move3d className="w-5 h-5 text-indigo-400 shrink-0" />
                  <p><span className="text-white font-bold">Depth Positioning:</span> Select a point to reveal the 3D Gizmo. Blue indicates the Z-axis (Depth).</p>
                </div>
                <div className="flex gap-4 p-4 bg-slate-800/30 rounded-2xl border border-slate-700/30">
                  <Target className="w-5 h-5 text-indigo-400 shrink-0" />
                  <p><span className="text-white font-bold">Spectral Focus:</span> Selecting a generator computes its local Jacobian and Stability type.</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6 animate-in slide-in-from-bottom-2 duration-300">
              <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl">
                <p className="text-xs text-indigo-300 leading-relaxed font-medium italic">
                  Aetheric Manifold Voyager exports a complete spectral record including local linearizations. Induced nodes are exported for analysis but ignored on import.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-[11px]">
                <div className="space-y-2 p-4 bg-slate-800/40 rounded-xl border border-slate-700/50">
                  <h4 className="font-bold text-white uppercase tracking-widest flex items-center gap-2"><Code className="w-3 h-3" /> Node Types</h4>
                  <ul className="space-y-1 text-slate-400 font-mono">
                    <li><span className="text-red-400">elli</span> : Elliptic (E)</li>
                    <li><span className="text-blue-400">hype</span> : Hyperbolic (H)</li>
                    <li><span className="text-green-400">para</span> : Parabolic (P)</li>
                    <li><span className="text-indigo-400">node</span> : Attractor (N)</li>
                  </ul>
                </div>
                <div className="space-y-2 p-4 bg-slate-800/40 rounded-xl border border-slate-700/50">
                  <h4 className="font-bold text-white uppercase tracking-widest flex items-center gap-2"><Globe className="w-3 h-3" /> Telemetry</h4>
                  <ul className="space-y-1 text-slate-400 font-mono text-[10px]">
                    <li><span className="text-white">name</span> : Synchronized with TikZ</li>
                    <li><span className="text-white">Spectral</span> : Determinant & Trace</li>
                    <li><span className="text-white">Jacobian</span> : 3x3 Flattened Matrix</li>
                  </ul>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Spectral Record Template</h4>
                <pre className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-[10px] font-mono text-indigo-300/80 leading-tight overflow-x-auto">
{`<?xml version="1.0" encoding="UTF-8"?>
<Universe particles="15000">
  <Generator name="E_1" type="elli" weight="1.5" x="5" y="3" z="0">
    <Spectral character="Spiral" det="1.42" trace="-0.04">
      <Jacobian flattened="..." />
    </Spectral>
  </Generator>
  <!-- Induced nodes are record-only -->
  <InducedNode name="I_1" x="0.5" ... />
</Universe>`}
                </pre>
              </div>
            </div>
          )}
        </div>

        <button onClick={onClose} className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2xl transition-all uppercase tracking-widest text-xs shrink-0 shadow-lg shadow-indigo-600/20">
          Acknowledge & Continue
        </button>
      </div>
    </div>
  );
};
export default HelpOverlay;