import type React from 'react';

interface CameraFeedProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
}

export default function CameraFeed({ videoRef, canvasRef }: CameraFeedProps) {
  return (
    <div className="relative h-full w-full bg-slate-900 group">
      {/* Video Feed */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="h-full w-full object-cover grayscale-[20%] group-hover:grayscale-0 transition-all duration-500"
      />
      
      {/* Hidden Canvas for face detection processing */}
      <canvas ref={canvasRef} className="hidden" />
      
      {/* Overlay Decoration */}
      <div className="absolute inset-0 border-[12px] border-black/5 pointer-events-none" />
      <div className="absolute top-2 left-2 flex gap-1">
        <div className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
        <span className="text-[8px] font-extrabold text-white uppercase tracking-widest drop-shadow-md">REC</span>
      </div>
      
      {/* Grid Pattern Overlay */}
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.03] pointer-events-none" />
    </div>
  );
}
