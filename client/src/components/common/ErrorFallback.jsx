import React from 'react';

export default function ErrorFallback({ 
  error, 
  resetErrorBoundary, 
  title = "Something went wrong", 
  message = "An error occurred while loading this page. Please try again." 
}) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center bg-red-50/50 dark:bg-red-950/10 rounded-xl border border-red-100 dark:border-red-900/30 max-w-md mx-auto my-8">
      <div className="p-3.5 bg-red-100 dark:bg-red-900/40 rounded-full mb-4">
        <svg className="w-10 h-10 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </div>
      <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">{title}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">{message}</p>
      
      {error && (
        <pre className="w-full p-3 mb-6 overflow-x-auto text-xs font-mono text-left text-red-600 bg-red-50 dark:bg-red-950/20 dark:text-red-300 rounded border border-red-100/50 dark:border-red-900/20 max-h-32">
          {error.message || String(error)}
        </pre>
      )}

      {resetErrorBoundary && (
        <button
          onClick={resetErrorBoundary}
          className="px-5 py-2.5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 active:bg-red-800 rounded-lg shadow-sm transition duration-150 ease-in-out focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
        >
          Try Again
        </button>
      )}
    </div>
  );
}
