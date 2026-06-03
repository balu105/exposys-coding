import { Clock, Shield, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

interface TestHeaderProps {
  title: string;
  difficulty?: string;
  timer: string;
  saveStatus: string;
  onSubmitTest: () => void;
}

const difficultyBadge: Record<string, string> = {
  easy: 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-900/30',
  medium: 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 border border-amber-200/50 dark:border-amber-900/30',
  hard: 'bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-200/50 dark:border-red-900/30',
};

export default function TestHeader({
  title,
  difficulty,
  timer,
  saveStatus,
  onSubmitTest,
}: TestHeaderProps) {
  const isTimeUrgent = parseInt(timer.split(':')[0]) < 5;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md transition-colors duration-200">
      <div className="mx-auto flex max-w-[1800px] items-center justify-between gap-6 px-6 py-3">
        
        {/* Left Side: Brand Logo & Title */}
        <div className="flex items-center gap-4">
          {/* Logo inside circle container */}
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 shadow-md">
            <Shield className="h-5 w-5 text-white" />
          </div>
          <div className="hidden min-w-0 sm:block text-left">
            <h1 className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white uppercase">
              Exposys SecureCode
            </h1>
            <p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mt-0.5">
              {title || 'Assessment Platform'}
            </p>
          </div>
        </div>

        {/* Center: Live Timer & Status */}
        <div className="flex flex-1 items-center justify-center gap-3">
          <div className={`flex items-center gap-3 rounded-xl px-4 py-1.5 border transition-all duration-200 ${
            isTimeUrgent 
              ? 'bg-rose-50 dark:bg-rose-950/20 border-rose-250 dark:border-rose-900/40 text-rose-600 dark:text-rose-450 animate-pulse-soft shadow-sm shadow-rose-100 dark:shadow-none' 
              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-350'
          }`}>
            <Clock className="h-4 w-4" />
            <div className="flex flex-col text-left">
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500 leading-none">
                Time Remaining
              </span>
              <span className="text-sm font-extrabold tracking-tight leading-none mt-1">
                {timer}
              </span>
            </div>
          </div>

          {difficulty && (
            <div className={`hidden h-8 items-center justify-center px-4 rounded-xl text-[10px] font-extrabold uppercase tracking-widest md:flex ${
              difficultyBadge[difficulty.toLowerCase()] || 'bg-slate-100 text-slate-600'
            }`}>
              {difficulty}
            </div>
          )}
        </div>

        {/* Right Side: Save Status & Main Submit Button */}
        <div className="flex items-center gap-5">
          {/* Save Status indicators */}
          <div className="hidden items-center gap-2 text-xs font-semibold md:flex">
            {saveStatus === 'saving' ? (
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                <div className="h-2 w-2 animate-ping rounded-full bg-indigo-500" />
                <span>Auto-Saving...</span>
              </div>
            ) : saveStatus === 'error' ? (
              <div className="flex items-center gap-1.5 text-rose-500 dark:text-rose-400">
                <AlertCircle className="h-4 w-4" />
                <span>Save failed</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-450">
                <CheckCircle2 className="h-4 w-4" />
                <span>Progress Saved</span>
              </div>
            )}
          </div>

          {/* Submit Test Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onSubmitTest}
            className="btn-primary !px-5 !py-2 text-sm !bg-gradient-to-r !from-indigo-600 !to-indigo-700 hover:!from-indigo-700 hover:!to-indigo-800 shadow-md shadow-indigo-100 dark:shadow-none"
          >
            Submit Test
          </motion.button>
        </div>
      </div>
    </header>
  );
}
