import { motion } from 'framer-motion';
import { UserCheck, UserMinus, AlertCircle } from 'lucide-react';

interface FaceState {
  detected?: boolean;
  count?: number;
}

interface ActivityMonitorProps {
  faceState: FaceState;
  warnings: number;
}

export default function ActivityMonitor({ faceState, warnings }: ActivityMonitorProps) {
  const isPresent = faceState.detected;
  const multiFace = (faceState.count || 0) > 1;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="premium-card p-4 space-y-4"
    >
      <div className="flex items-center gap-2">
        <UserCheck className="h-4 w-4 text-indigo-500" />
        <span className="text-xs font-bold text-slate-700 uppercase tracking-tight">Live Activity</span>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
          <div className="flex items-center gap-2.5">
            {isPresent ? <UserCheck className="h-4 w-4 text-emerald-500" /> : <UserMinus className="h-4 w-4 text-red-500" />}
            <span className="text-xs font-bold text-slate-600">Face Detected</span>
          </div>
          <div className={`h-2 w-2 rounded-full ${isPresent ? 'bg-emerald-500' : 'bg-red-500'}`} />
        </div>

        <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
          <div className="flex items-center gap-2.5">
            <AlertCircle className={`h-4 w-4 ${multiFace ? 'text-red-500' : 'text-slate-400'}`} />
            <span className="text-xs font-bold text-slate-600">Multiple Persons</span>
          </div>
          <span className={`text-[10px] font-extrabold uppercase ${multiFace ? 'text-red-600' : 'text-slate-400'}`}>
            {multiFace ? 'Detected' : 'None'}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
