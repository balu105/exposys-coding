import React, { useState, useEffect } from 'react';

export default function SessionExpiredModal() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleSessionExpired = () => {
      setIsOpen(true);
    };

    window.addEventListener('session-expired', handleSessionExpired);
    return () => window.removeEventListener('session-expired', handleSessionExpired);
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 backdrop-blur-md">
      <div className="p-8 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 max-w-md w-full mx-4 text-center animate-scale-up">
        <div className="mx-auto w-16 h-16 flex items-center justify-center bg-red-50 dark:bg-red-950/20 rounded-full mb-6">
          <svg className="w-9 h-9 text-red-500 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h3 className="text-xl font-bold text-slate-800 dark:text-slate-150 mb-3">Session Expired</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
          Your secure login session has expired due to inactivity or token renewal failure. Please log in again to save your progress and continue.
        </p>
        <button
          onClick={() => {
            setIsOpen(false);
            window.location.href = '/login';
          }}
          className="w-full py-3 px-5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-lg shadow-md transition duration-150 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          Return to Login
        </button>
      </div>
    </div>
  );
}
