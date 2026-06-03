import type React from 'react';
import CameraFeed from '../proctor/CameraFeed';
import SuspicionMeter from '../proctor/SuspicionMeter';
import ActivityMonitor from '../proctor/ActivityMonitor';
import AlertsPanel from '../proctor/AlertsPanel';
import { Video, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { motion } from 'framer-motion';

interface FaceState {
  detected?: boolean;
  count?: number;
}

interface RightProctorPanelProps {
  test?: { proctoring_enabled?: boolean };
  showCamera: boolean;
  setShowCamera: (value: boolean) => void;
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  faceState: FaceState;
  suspicion: number;
  risk: string;
  warnings: number;
}

export default function RightProctorPanel({
  test,
  showCamera,
  setShowCamera,
  videoRef,
  canvasRef,
  faceState,
  suspicion,
  risk,
  warnings,
}: RightProctorPanelProps) {
  const enabled = test?.proctoring_enabled;

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Proctoring Status Card */}
      <motion.div 
        initial={{ opacity: 0, x: 10 }}
        animate={{ opacity: 1, x: 0 }}
        className="premium-card p-4 flex items-center justify-between"
      >
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Monitoring</p>
            <p className="text-sm font-bold text-slate-700">Proctoring Active</p>
          </div>
        </div>
        <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
      </motion.div>

      {/* Camera Feed Card */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="premium-card overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Video className="h-4 w-4 text-slate-500" />
            <span className="text-xs font-bold text-slate-700 uppercase tracking-tight">Camera Feed</span>
          </div>
          <button 
            onClick={() => setShowCamera(!showCamera)}
            className="p-1 rounded-lg hover:bg-slate-50 transition-colors text-slate-400"
          >
            {showCamera ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          </button>
        </div>

        <div className="p-4">
          {enabled ? (
            showCamera ? (
              <div className="proctor-video-container">
                <CameraFeed videoRef={videoRef} canvasRef={canvasRef} />
              </div>
            ) : (
              <div className="aspect-video bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 text-[10px] font-bold uppercase tracking-widest text-center px-6">
                Feed is hidden for privacy. Monitoring continues.
              </div>
            )
          ) : (
            <div className="aspect-video bg-amber-50 rounded-xl flex flex-col items-center justify-center text-amber-600 text-center px-4">
              <EyeOff className="h-6 w-6 mb-2 opacity-50" />
              <p className="text-[10px] font-bold uppercase tracking-widest">Proctoring Disabled</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* Analytics Sections */}
      {enabled && (
        <div className="space-y-4 flex-1">
          <SuspicionMeter suspicion={suspicion} risk={risk} />
          <ActivityMonitor faceState={faceState} warnings={warnings} />
          <AlertsPanel warnings={warnings} />
        </div>
      )}
    </div>
  );
}
