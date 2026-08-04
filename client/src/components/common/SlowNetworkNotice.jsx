import React, { useState, useEffect } from 'react';

export default function SlowNetworkNotice() {
  const [isSlow, setIsSlow] = useState(false);
  const [connectionDetails, setConnectionDetails] = useState(null);

  useEffect(() => {
    const checkConnection = () => {
      const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (conn) {
        const isConnSlow = conn.effectiveType === '2g' || conn.effectiveType === '3g' || conn.rtt > 1500;
        setIsSlow(isConnSlow);
        setConnectionDetails({
          type: conn.effectiveType,
          rtt: conn.rtt,
          saveData: conn.saveData
        });
      }
    };

    checkConnection();

    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn) {
      conn.addEventListener('change', checkConnection);
      return () => conn.removeEventListener('change', checkConnection);
    }
  }, []);

  if (!isSlow) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[9998] flex items-center gap-2.5 px-4 py-3 bg-amber-500 text-white rounded-xl shadow-lg border border-amber-600/20 animate-slide-down">
      <svg className="w-5 h-5 flex-shrink-0 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
      <div className="text-xs font-medium">
        <span className="font-bold">Slow Network Detected:</span> Your connection seems slow ({connectionDetails?.type || 'weak'} quality, RTT: {connectionDetails?.rtt || 'high'}ms). Code execution or page loading might take longer.
      </div>
      <button 
        onClick={() => setIsSlow(false)} 
        className="ml-2 hover:bg-white/20 p-1 rounded-full transition duration-150"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
