import React, { useState, useRef } from 'react';
import { X, Video, Play, Square, Download, Film } from 'lucide-react';
import { Singularity } from '../types';

interface VideoStudioProps {
  onClose: () => void;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  singularities: Singularity[];
}

const VideoStudio: React.FC<VideoStudioProps> = ({ onClose, canvasRef }) => {
  const [movieName, setMovieName] = useState('MyDynamics_01');
  const [duration, setDuration] = useState(10);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const startRecording = () => {
    if (!canvasRef.current) return;
    const stream = canvasRef.current.captureStream(60);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm; codecs=vp9' });
    
    chunksRef.current = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${movieName}.webm`;
      a.click();
      window.URL.revokeObjectURL(url);
      setIsRecording(false);
      setRecordingTime(0);
    };

    mediaRecorderRef.current = recorder;
    recorder.start();
    setIsRecording(true);
    
    let elapsed = 0;
    timerRef.current = window.setInterval(() => {
      elapsed += 1;
      setRecordingTime(elapsed);
      if (elapsed >= duration) stopRecording();
    }, 1000);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (timerRef.current) clearInterval(timerRef.current);
  };

  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center bg-slate-950/40 backdrop-blur-sm pointer-events-none">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700/50 rounded-3xl shadow-2xl p-8 space-y-6 pointer-events-auto animate-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <Video className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-bold text-white uppercase tracking-tighter">Movie Studio</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 transition-colors"><X /></button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase">Movie Identity</label>
            <input 
              value={movieName}
              onChange={(e) => setMovieName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-200 outline-none focus:border-indigo-500/50 transition-all"
              placeholder="Enter name..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Target Duration (S)</label>
              <input 
                type="number"
                min="1" max="999"
                value={duration}
                onChange={(e) => setDuration(parseInt(e.target.value) || 1)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-200 outline-none"
              />
            </div>
            <div className="flex items-end">
              <div className="w-full bg-slate-800/40 border border-slate-700/50 rounded-xl px-4 py-3 text-[10px] text-slate-400 font-mono flex items-center justify-center">
                {isRecording ? `REC: ${recordingTime}s` : 'READY'}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {!isRecording ? (
            <button 
              onClick={startRecording}
              className="group relative flex items-center justify-center gap-3 p-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold uppercase tracking-widest text-xs transition-all shadow-lg shadow-indigo-500/20"
            >
              <Film className="w-4 h-4" /> Start Live High-Fidelity Capture
            </button>
          ) : (
            <button 
              onClick={stopRecording}
              className="flex items-center justify-center gap-3 p-5 bg-red-500 hover:bg-red-400 text-white rounded-2xl font-bold uppercase tracking-widest text-xs transition-all animate-pulse"
            >
              <Square className="w-4 h-4 fill-current" /> Finish Recording
            </button>
          )}
        </div>

        <p className="text-[9px] text-slate-500 text-center px-4 italic leading-tight">
          Capture high-fidelity manifold dynamics directly from the render buffer. Exports as WebM (VP9).
        </p>
      </div>
    </div>
  );
};

export default VideoStudio;