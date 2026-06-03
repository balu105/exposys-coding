import { motion, AnimatePresence } from 'framer-motion';
import { Bell, AlertTriangle, Info } from 'lucide-react';

interface AlertsPanelProps {
  warnings: number;
}

export default function AlertsPanel({ warnings }: AlertsPanelProps) {
  const alertLimit = 5;
  const remaining = alertLimit - warnings;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="premium-card p-4 space-y-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-indigo-500" />
          <span className="text-xs font-bold text-slate-700 uppercase tracking-tight">Security Alerts</span>
        </div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
          {warnings}/{alertLimit} Violations
        </span>
      </div>

      <div className="space-y-2">
        {warnings === 0 ? (
          <div className="p-4 rounded-xl border-2 border-dashed border-slate-100 flex flex-col items-center justify-center text-center">
            <Info className="h-5 w-5 text-slate-200 mb-2" />
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">No alerts yet</p>
          </div>
        ) : (
          <AnimatePresence>
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`p-3 rounded-xl border flex items-start gap-3 ${warnings >= 3 ? 'bg-red-50 border-red-100 text-red-700' : 'bg-amber-50 border-amber-100 text-amber-700'}`}
            >
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase tracking-tight">
                  {warnings >= 4 ? 'Final Warning' : 'Warning Alert'}
                </p>
                <p className="text-[10px] font-medium mt-1 leading-relaxed">
                  System detected {warnings} integrity violations. Test will terminate at {alertLimit} violations.
                </p>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {warnings > 0 && (
        <p className="text-[10px] font-bold text-red-500 uppercase tracking-widest text-center">
          {remaining} attempts remaining
        </p>
      )}
    </motion.div>
  );
}
