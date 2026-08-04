import React from 'react';

export default function LoadingSpinner({ 
  message = "Loading data...", 
  fullPage = false, 
  size = "md" 
}) {
  const sizeClasses = {
    sm: "w-6 h-6 border-2",
    md: "w-10 h-10 border-3",
    lg: "w-16 h-16 border-4"
  };

  const spinner = (
    <div className="flex flex-col items-center justify-center p-4">
      <div 
        className={`${sizeClasses[size] || sizeClasses.md} border-blue-500/20 border-t-blue-600 rounded-full animate-spin`}
        role="status"
      />
      {message && (
        <p className="mt-3 text-sm font-medium text-slate-500 dark:text-slate-400 animate-pulse">
          {message}
        </p>
      )}
    </div>
  );

  if (fullPage) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm">
        <div className="p-8 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700/60 max-w-xs w-full mx-4">
          {spinner}
        </div>
      </div>
    );
  }

  return spinner;
}
