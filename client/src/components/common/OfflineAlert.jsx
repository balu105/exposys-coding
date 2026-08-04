import React, { useState, useEffect } from 'react';

export default function OfflineAlert() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [showRestored, setShowRestored] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      setShowRestored(true);
      const timer = setTimeout(() => setShowRestored(false), 4000);
      return () => clearTimeout(timer);
    };

    const handleOffline = () => {
      setIsOffline(true);
      setShowRestored(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOffline) {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 backdrop-blur-md">
        <div className="p-8 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 max-w-md w-full mx-4 text-center animate-fade-in">
          <div className="mx-auto w-16 h-16 flex items-center justify-center bg-amber-50 dark:bg-amber-950/30 rounded-full mb-6">
            <svg className="w-9.5 h-9.5 text-amber-500 dark:text-amber-400 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 2.829a4.978 4.978 0 01-1.414-3.536 5 5 0 011.414-3.536m0 0L11.3 11.3M3 3l18 18" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-150 mb-3">No Internet Connection</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
            Your connection was lost. Please check your network settings. The application will resume automatically once connection is restored.
          </p>
          <div className="flex justify-center items-center gap-2 text-xs text-slate-400 dark:text-slate-500 font-medium">
            <div className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
            Waiting for network reconnect...
          </div>
        </div>
      </div>
    );
  }

  if (showRestored) {
    return (
      <div className="fixed bottom-6 right-6 z-[9999] flex items-center gap-3 p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/30 rounded-xl shadow-lg animate-slide-up">
        <div className="p-1.5 bg-emerald-500 rounded-full text-white">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">Connection Restored</h4>
          <p className="text-xs text-emerald-600/80 dark:text-emerald-400/80 mt-0.5">You are back online.</p>
        </div>
      </div>
    );
  }

  return null;
}
