import { useQuery } from '@tanstack/react-query';
import { analyticsAPI } from '../../services/api';
import { BarChart3, Download, Trophy, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';

export default function Reports() {
  const { data, isLoading } = useQuery({
    queryKey: ['reports'],
    queryFn: () => analyticsAPI.getDashboardStats().then(r => r.data),
  });

  const handleExport = async (testId) => {
    try {
      const res = await analyticsAPI.exportReport(testId);
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url;
      a.download = `report_${testId}.csv`; a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('Export failed'); }
  };

  const perfData = data?.performance_chart || [
    { name: 'Q1 Assessment', avg: 67, pass_rate: 72 },
    { name: 'Backend Test',  avg: 54, pass_rate: 61 },
    { name: 'DSA Challenge', avg: 48, pass_rate: 45 },
    { name: 'Frontend Round',avg: 71, pass_rate: 78 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-slate-900">Reports & Analytics</h1>
        <p className="text-slate-500 text-sm mt-1">Performance insights and exportable data</p>
      </div>

      {/* Performance chart */}
      <div className="glass-card p-6">
        <h3 className="font-bold text-slate-900 mb-5 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-primary-600" /> Test Performance Overview
        </h3>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={perfData} barSize={22} barGap={6}>
            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5FD" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} domain={[0, 100]} unit="%" />
            <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: 12 }} />
            <Bar dataKey="avg"       fill="#2563EB" radius={[4,4,0,0]} name="Avg Score %"   />
            <Bar dataKey="pass_rate" fill="#10B981" radius={[4,4,0,0]} name="Pass Rate %"   />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Per-test reports table */}
      <div className="glass-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-900">Test Reports</h3>
          <span className="text-xs text-slate-400">Click download to export CSV</span>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Test Name</th>
              <th>Candidates</th>
              <th>Avg Score</th>
              <th>Pass Rate</th>
              <th>Flagged</th>
              <th>Export</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 6 }).map((_, j) => (
                  <td key={j}><div className="h-4 bg-surface-100 rounded animate-pulse" /></td>
                ))}</tr>
              ))
            ) : (data?.test_reports || []).length > 0 ? (
              (data.test_reports || []).map(r => (
                <tr key={r.id}>
                  <td className="font-semibold text-slate-800">{r.title}</td>
                  <td className="text-slate-600">{r.candidate_count}</td>
                  <td>
                    <span className={`font-bold ${r.avg_score >= 60 ? 'text-emerald-600' : 'text-amber-600'}`}>{r.avg_score}%</span>
                  </td>
                  <td>
                    <span className={`font-bold ${r.pass_rate >= 60 ? 'text-emerald-600' : 'text-red-500'}`}>{r.pass_rate}%</span>
                  </td>
                  <td>
                    {r.flagged_count > 0 ? (
                      <span className="flex items-center gap-1 text-red-600 font-bold text-xs">
                        <AlertTriangle className="w-3.5 h-3.5" /> {r.flagged_count}
                      </span>
                    ) : <span className="text-emerald-500 text-xs font-bold">None</span>}
                  </td>
                  <td>
                    <button onClick={() => handleExport(r.id)}
                      className="flex items-center gap-1.5 text-xs font-bold text-primary-600 hover:bg-primary-50 px-3 py-1.5 rounded-lg transition-colors">
                      <Download className="w-3.5 h-3.5" /> CSV
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr><td colSpan={6} className="py-12 text-center text-slate-400 text-sm">No reports available yet</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Leaderboard preview */}
      {data?.leaderboard?.length > 0 && (
        <div className="glass-card p-6">
          <h3 className="font-bold text-slate-900 mb-5 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" /> Top Performers
          </h3>
          <div className="space-y-3">
            {data.leaderboard.slice(0, 10).map((c, i) => (
              <div key={c.user_id} className="flex items-center gap-4 p-3 rounded-xl bg-surface-50 border border-slate-100">
                <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                  i === 0 ? 'bg-amber-100 text-amber-700' :
                  i === 1 ? 'bg-slate-200 text-slate-600' :
                  i === 2 ? 'bg-orange-100 text-orange-700' : 'bg-surface-100 text-slate-500'
                }`}>{i + 1}</span>
                <div className="flex-1">
                  <p className="font-semibold text-slate-800 text-sm">{c.full_name}</p>
                  <p className="text-xs text-slate-400">{c.college_name}</p>
                </div>
                <span className={`text-lg font-bold ${c.score >= 80 ? 'text-emerald-600' : 'text-primary-600'}`}>{c.score}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
