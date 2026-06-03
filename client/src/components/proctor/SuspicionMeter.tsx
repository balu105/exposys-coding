import { motion } from 'framer-motion';
import { ShieldAlert } from 'lucide-react';

interface SuspicionMeterProps {
  suspicion: number;
  risk: string;
}

export default function SuspicionMeter({ suspicion, risk }: SuspicionMeterProps) {
  const isHighRisk = suspicion > 70 || risk.toLowerCase() === 'high';
  const isMediumRisk = suspicion > 30 || risk.toLowerCase() === 'medium';

  const riskColor = isHighRisk ? 'text-red-600' : isMediumRisk ? 'text-amber-600' : 'text-emerald-600';
  const riskBg = isHighRisk ? 'bg-red-500' : isMediumRisk ? 'bg-amber-500' : 'bg-emerald-500';

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="premium-card p-4 space-y-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldAlert className={`h-4 w-4 ${riskColor}`} />
          <span className="text-xs font-bold text-slate-700 uppercase tracking-tight">Suspicion Meter</span>
        </div>
        <span className={`text-[10px] font-extrabold uppercase tracking-widest ${riskColor}`}>
          {risk || 'Low'} Risk
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
          <span>Integrity Score</span>
          <span>{suspicion}%</span>
        </div>
        <div className="suspicion-bar">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${suspicion}%` }}
            className={`suspicion-fill ${riskBg}`}
          />
        </div>
      </div>
      
      <p className="text-[10px] leading-relaxed text-slate-400 font-medium">
        AI is continuously analyzing your environment for any suspicious activities.
      </p>
    </motion.div>
  );
}
