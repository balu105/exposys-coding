import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { analyticsAPI } from '../../services/api';
import { Users, Search } from 'lucide-react';
import { useState } from 'react';

export default function CandidatesList() {
  const [search, setSearch] = useState('');
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const { data, isLoading } = useQuery({
    queryKey: ['candidates', search],
    queryFn: () => analyticsAPI.getDashboardStats().then(r => r.data),
  });

  const performanceQuery = useQuery({
    queryKey: ['candidate-performance', selectedCandidate?.id],
    queryFn: () => analyticsAPI.getPerformance({ userId: selectedCandidate.id }).then(r => r.data),
    enabled: !!selectedCandidate,
    keepPreviousData: true,
  });
  const candidates = data?.candidates || [];
  const filtered = candidates.filter(c =>
    c.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900">Candidates</h1>
          <p className="text-slate-500 text-sm mt-1">All registered candidates on the platform</p>
        </div>
      </div>
      <div className="glass-card p-4 flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or email..." className="input-field pl-10 py-2.5 text-sm" />
        </div>
      </div>
      <div className="glass-card overflow-hidden">
        <table className="data-table">
          <thead>
            <tr>
              <th>Candidate</th>
              <th>College</th>
              <th>Tests Taken</th>
              <th>Avg Score</th>
              <th>Suspicion</th>
              <th>Joined</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 7 }).map((_, j) => (
                  <td key={j}><div className="h-4 bg-surface-100 rounded animate-pulse" /></td>
                ))}</tr>
              ))
            ) : filtered.length > 0 ? filtered.map((c, i) => (
              <motion.tr key={c.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}>
                <td>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-violet flex items-center justify-center shrink-0">
                      <span className="text-white text-xs font-bold">{c.full_name?.charAt(0)}</span>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800 text-sm">{c.full_name}</p>
                      <p className="text-xs text-slate-400">{c.email}</p>
                    </div>
                  </div>
                </td>
                <td className="text-sm text-slate-600">{c.college_name || '—'}</td>
                <td className="text-sm font-semibold text-slate-800">{c.tests_taken || 0}</td>
                <td>
                  <span className={`font-bold text-sm ${(c.avg_score || 0) >= 60 ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {c.avg_score ? `${c.avg_score}%` : '—'}
                  </span>
                </td>
                <td>
                  {c.max_suspicion !== undefined ? (
                    <span className={`font-bold text-xs ${c.max_suspicion >= 75 ? 'text-red-600' : c.max_suspicion >= 40 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {c.max_suspicion}%
                    </span>
                  ) : <span className="text-slate-300">—</span>}
                </td>
                <td className="text-xs text-slate-400">{new Date(c.created_at).toLocaleDateString()}</td>
                <td>
                  <button onClick={() => setSelectedCandidate(c)}
                    className="btn-secondary text-xs px-3 py-2">
                    View Scores
                  </button>
                </td>
              </motion.tr>
            )) : (
              <tr><td colSpan={7} className="py-16 text-center">
                <Users className="w-12 h-12 mx-auto mb-3 text-slate-200" />
                <p className="text-slate-400 text-sm">No candidates found</p>
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedCandidate && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelectedCandidate(null)}>
          <div className="glass-card p-6 max-w-4xl w-full shadow-lift overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900">{selectedCandidate.full_name}</h3>
                <p className="text-slate-500 text-sm">Performance history and scores</p>
              </div>
              <button onClick={() => setSelectedCandidate(null)} className="btn-ghost text-sm">Close</button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 mb-4">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Tests Taken</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{selectedCandidate.tests_taken || 0}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Avg Score</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{selectedCandidate.avg_score ? `${selectedCandidate.avg_score}%` : '—'}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Max Suspicion</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{selectedCandidate.max_suspicion ?? '—'}%</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th>Test</th>
                    <th>Score</th>
                    <th>Status</th>
                    <th>Time Taken</th>
                    <th>Completed</th>
                  </tr>
                </thead>
                <tbody>
                  {performanceQuery.isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}>{Array.from({ length: 5 }).map((_, j) => (
                        <td key={j}><div className="h-4 bg-surface-100 rounded animate-pulse" /></td>
                      ))}</tr>
                    ))
                  ) : performanceQuery.data?.performance?.length > 0 ? performanceQuery.data.performance.map((row, i) => (
                    <tr key={i}>
                      <td className="text-sm text-slate-800">{row.test_title}</td>
                      <td className="text-sm font-semibold text-slate-800">{row.final_score ?? '—'}%</td>
                      <td className="text-sm text-slate-500">{row.status || 'pending'}</td>
                      <td className="text-sm text-slate-500">{row.time_taken_minutes ?? '—'}</td>
                      <td className="text-sm text-slate-500">{row.completed_at ? new Date(row.completed_at).toLocaleString() : '—'}</td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-500">No completed tests for this candidate yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
