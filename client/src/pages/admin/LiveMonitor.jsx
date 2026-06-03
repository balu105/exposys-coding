import { useParams } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { proctorAPI } from '../../services/api';
import { Monitor, AlertTriangle, XCircle } from 'lucide-react';
import io from 'socket.io-client';

const RISK_COLOR = { low: 'text-emerald-600 bg-emerald-50', medium: 'text-amber-600 bg-amber-50', high: 'text-orange-600 bg-orange-50', critical: 'text-red-600 bg-red-50 animate-pulse' };

function CandidateCard({ candidate, onTerminate }) {
  const risk = candidate.risk_level || 'low';
  return (
    <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
      className={`glass-card p-4 border-2 ${risk === 'critical' ? 'border-red-300' : risk === 'high' ? 'border-orange-200' : 'border-slate-200'}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-blue-violet flex items-center justify-center">
            <span className="text-white text-xs font-bold">{candidate.full_name?.charAt(0)}</span>
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800">{candidate.full_name}</p>
            <p className="text-[10px] text-slate-400">{candidate.email}</p>
          </div>
        </div>
        <span className={`text-[10px] font-bold px-2 py-1 rounded-full capitalize ${RISK_COLOR[risk]}`}>{risk}</span>
      </div>

      {/* Suspicion bar */}
      <div className="mb-3">
        <div className="flex justify-between text-[10px] font-bold text-slate-500 mb-1">
          <span>Suspicion</span>
          <span>{candidate.suspicion_score || 0}%</span>
        </div>
        <div className="suspicion-bar">
          <div className={`suspicion-fill ${risk === 'critical' ? 'bg-red-500' : risk === 'high' ? 'bg-orange-500' : risk === 'medium' ? 'bg-amber-500' : 'bg-emerald-500'}`}
            style={{ width: `${candidate.suspicion_score || 0}%` }} />
        </div>
      </div>

      {/* Event counts */}
      <div className="grid grid-cols-3 gap-1.5 mb-3">
        {[
          { label: 'Tab',  val: candidate.tab_switches    || 0 },
          { label: 'Face', val: candidate.face_issues     || 0 },
          { label: 'Noise',val: candidate.noise_events    || 0 },
        ].map(({ label, val }) => (
          <div key={label} className={`text-center p-1.5 rounded-lg ${val > 0 ? 'bg-red-50' : 'bg-surface-50'}`}>
            <p className={`text-xs font-bold ${val > 0 ? 'text-red-600' : 'text-slate-400'}`}>{val}</p>
            <p className="text-[9px] text-slate-400">{label}</p>
          </div>
        ))}
      </div>

      {/* Status */}
      <div className="flex items-center justify-between">
        <span className={`text-[10px] font-bold flex items-center gap-1 ${candidate.is_active ? 'text-emerald-600' : 'text-slate-400'}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${candidate.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
          {candidate.is_active ? 'Active' : 'Offline'}
        </span>
        <button onClick={() => onTerminate(candidate)}
          className="text-[10px] font-bold text-red-600 hover:bg-red-50 px-2 py-1 rounded-lg transition-colors flex items-center gap-1">
          <XCircle className="w-3 h-3" /> Terminate
        </button>
      </div>
    </motion.div>
  );
}

export default function LiveMonitor() {
  const { testId } = useParams();
  const socketRef  = useRef(null);
  const [liveData, setLiveData]   = useState({});
  const [connected, setConnected] = useState(false);
  const [filter, setFilter]       = useState('all');
  const isLiveView = testId === 'live';

  const { data } = useQuery({
    queryKey: ['proctor-activities', testId],
    queryFn: () => proctorAPI.getActivities(isLiveView ? {} : { testId }).then(r => r.data),
    refetchInterval: 15000,
  });

  // WebSocket for real-time updates
  useEffect(() => {
    if (!testId) return;
    const socket = io(import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000', {
      auth: { token: localStorage.getItem('edx_token') },
    });
    socketRef.current = socket;
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', (err) => {
      console.error('LiveMonitor socket connection error:', err?.message || err);
      setConnected(false);
    });
    socket.on('proctor:update', (payload) => {
      setLiveData(prev => ({ ...prev, [payload.userId]: { ...prev[payload.userId], ...payload } }));
    });
    socket.on('candidate:online', (payload) => {
      setLiveData(prev => ({ ...prev, [payload.userId]: { ...prev[payload.userId], is_active: true, ...payload } }));
    });
    socket.on('candidate:offline', (payload) => {
      setLiveData(prev => ({ ...prev, [payload.userId]: { ...prev[payload.userId], is_active: false, ...payload } }));
    });
    socket.emit('admin:join-monitor', { testId: isLiveView ? 'live' : testId });
    return () => socket.disconnect();
  }, [testId, isLiveView]);

  const candidates = data?.activities || [];
  const merged = candidates.map(c => ({ ...c, ...(liveData[c.user_id] || {}) }));
  const filtered = filter === 'all' ? merged : merged.filter(c => c.risk_level === filter || (filter === 'flagged' && c.flagged_for_review));

  const handleTerminate = async (candidate) => {
    const actualTestId = candidate?.test_id || testId;
    if (!candidate?.user_id || !actualTestId) return;
    try {
      await proctorAPI.terminateTest(candidate.user_id, actualTestId);
    } catch { /* fire-and-forget */ }
  };

  const summary = {
    total:    merged.length,
    active:   merged.filter(c => c.is_active).length,
    flagged:  merged.filter(c => c.flagged_for_review).length,
    critical: merged.filter(c => c.risk_level === 'critical').length,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900 flex items-center gap-2">
            <Monitor className="w-6 h-6 text-red-500" /> Live Monitor
          </h1>
          <div className="flex flex-col sm:flex-row sm:items-center sm:gap-4 gap-2 mt-1">
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-red-400'}`} />
            <span className="text-xs text-slate-500 font-medium">{connected ? 'Connected — Real-time' : 'Connecting...'}</span>
            <span className="text-xs text-slate-400">{isLiveView ? 'Monitoring all active candidates across tests' : `Monitoring test ${testId}`}</span>
          </div>
        </div>
        {/* Summary cards */}
        <div className="flex gap-3">
          {[
            { label: 'Total',    val: summary.total,    color: 'bg-blue-50 text-blue-700'     },
            { label: 'Active',   val: summary.active,   color: 'bg-emerald-50 text-emerald-700'},
            { label: 'Flagged',  val: summary.flagged,  color: 'bg-amber-50 text-amber-700'   },
            { label: 'Critical', val: summary.critical, color: 'bg-red-50 text-red-700'       },
          ].map(({ label, val, color }) => (
            <div key={label} className={`px-4 py-2 rounded-xl text-center ${color} border border-current/10`}>
              <p className="text-xl font-bold">{val}</p>
              <p className="text-[10px] font-semibold">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {['all','low','medium','high','critical','flagged'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition-all ${
              filter === f ? 'bg-blue-violet text-white' : 'bg-surface-100 text-slate-600 hover:bg-surface-200'
            }`}>{f}
          </button>
        ))}
      </div>

      {/* Candidate cards grid */}
      {filtered.length > 0 ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(c => (
            <CandidateCard key={`${c.test_id}-${c.user_id}`} candidate={c} onTerminate={() => handleTerminate(c)} />
          ))}
        </div>
      ) : (
        <div className="glass-card p-16 text-center">
          <Monitor className="w-16 h-16 mx-auto mb-4 text-slate-200" />
          <h3 className="text-lg font-bold text-slate-700 mb-2">No Active Candidates</h3>
          <p className="text-sm text-slate-400">Candidates will appear here once the test starts.</p>
        </div>
      )}

      {/* Recent events log */}
      {data?.recent_events?.length > 0 && (
        <div className="glass-card p-5">
          <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" /> Recent Events
          </h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {data.recent_events.map((e, i) => (
              <div key={i} className={`flex items-center gap-3 p-3 rounded-xl text-xs ${
                e.severity === 'critical' ? 'bg-red-50 border border-red-200' :
                e.severity === 'high'    ? 'bg-orange-50 border border-orange-200' :
                'bg-surface-50 border border-slate-200'
              }`}>
                <AlertTriangle className={`w-3.5 h-3.5 shrink-0 ${e.severity === 'critical' ? 'text-red-500' : 'text-amber-500'}`} />
                <span className="font-semibold text-slate-700">{e.user_name}</span>
                <span className="text-slate-500 capitalize">{e.event_type.replace(/_/g, ' ')}</span>
                <span className="ml-auto text-slate-400">{new Date(e.timestamp).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
