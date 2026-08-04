import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function PermissionDenied() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
      <div className="p-8 md:p-12 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800/80 max-w-lg w-full text-center">
        <div className="mx-auto w-20 h-20 flex items-center justify-center bg-red-50 dark:bg-red-950/20 rounded-full mb-6">
          <svg className="w-11 h-11 text-red-500 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-850 dark:text-slate-100 tracking-tight mb-3">
          403 - Access Denied
        </h1>
        <p className="text-base text-slate-500 dark:text-slate-400 mb-8 leading-relaxed">
          You do not have the required permissions to access this page. If you believe this is an error, please verify your credentials or contact support.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-350 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition duration-150"
          >
            Go Back
          </button>
          <button
            onClick={() => navigate('/my-tests')}
            className="px-6 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-lg shadow-sm transition duration-150"
          >
            Go to My Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
