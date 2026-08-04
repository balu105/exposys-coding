import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../redux/authSlice';
import { analyticsAPI } from '../../services/api';
import {
  Users,
  ClipboardList,
  BookOpen,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Plus,
  Monitor,
  Activity,
  ShieldCheck,
  Building,
  Briefcase,
  Coins,
  Cpu,
  Layers,
  Settings,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

function StatCard({ icon: Icon, label, value, change, color, to, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="metric-card group cursor-pointer"
    >
      <div className="flex items-start justify-between gap-3">
        <div className={`w-11 h-11 rounded-xl ${color} flex items-center justify-center`}>
          <Icon className="w-5 h-5" />
        </div>
        {change !== undefined && (
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${change >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
            {change >= 0 ? '+' : ''}{change}%
          </span>
        )}
      </div>
      <p className="text-3xl font-display font-extrabold text-slate-950 mt-4">{value ?? '-'}</p>
      <p className="text-sm text-slate-500 font-semibold mt-0.5">{label}</p>
      {to && <Link to={to} className="absolute inset-0 opacity-0" aria-label={label} />}
    </motion.div>
  );
}

function MiniMetric({ icon: Icon, label, value, tone }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white/75 p-4">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
        <span className={`w-8 h-8 rounded-lg ${tone} flex items-center justify-center`}>
          <Icon className="w-4 h-4" />
        </span>
        {label}
      </div>
      <p className="mt-3 text-2xl font-display font-extrabold text-slate-950">{value}</p>
    </div>
  );
}

export default function AdminDashboard() {
  const { data } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => analyticsAPI.getDashboardStats().then(r => r.data),
    refetchInterval: 30000,
  });

  const stats = [
    { icon: Users, label: 'Total Candidates', value: data?.total_candidates, change: data?.candidate_growth, color: 'bg-blue-100 text-blue-600', to: '/admin/candidates', delay: 0.08 },
    { icon: ClipboardList, label: 'Active Tests', value: data?.active_tests, color: 'bg-cyan-100 text-cyan-700', to: '/admin/tests', delay: 0.12 },
    { icon: BookOpen, label: 'Total Questions', value: data?.total_questions, color: 'bg-emerald-100 text-emerald-700', to: '/admin/questions/coding', delay: 0.16 },
    { icon: AlertTriangle, label: 'Flagged Activities', value: data?.flagged_activities, color: 'bg-red-100 text-red-600', to: '/admin/reports', delay: 0.2 },
  ];

  const submissionData = data?.submission_chart || [
    { day: 'Mon', accepted: 45, wrong: 18, error: 5 },
    { day: 'Tue', accepted: 72, wrong: 24, error: 8 },
    { day: 'Wed', accepted: 38, wrong: 15, error: 3 },
    { day: 'Thu', accepted: 91, wrong: 31, error: 12 },
    { day: 'Fri', accepted: 64, wrong: 22, error: 6 },
    { day: 'Sat', accepted: 28, wrong: 10, error: 2 },
    { day: 'Sun', accepted: 15, wrong: 6, error: 1 },
  ];

  const scoreData = data?.score_distribution || [
    { range: '0-20', count: 8 },
    { range: '21-40', count: 15 },
    { range: '41-60', count: 34 },
    { range: '61-80', count: 28 },
    { range: '81-100', count: 15 },
  ];

  const riskData = data?.risk_distribution || [
    { name: 'Low Risk', value: 68 },
    { name: 'Medium Risk', value: 18 },
    { name: 'High Risk', value: 9 },
    { name: 'Critical Risk', value: 5 },
  ];

  const totalRuns = submissionData.reduce((sum, item) => sum + item.accepted + item.wrong + item.error, 0);
  const acceptedRuns = submissionData.reduce((sum, item) => sum + item.accepted, 0);
  const acceptanceRate = totalRuns ? Math.round((acceptedRuns / totalRuns) * 100) : 0;
  const RISK_COLORS = ['#10B981', '#F59E0B', '#F97316', '#EF4444'];

  return (
    <div className="space-y-7">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-cyan-700">SecureCode Control Center</p>
          <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-950 mt-1">Admin Dashboard</h1>
          <p className="text-slate-500 text-sm mt-2">Live assessment operations, question quality, and proctoring health.</p>
        </div>
        <div className="flex gap-3">
          <Link to="/admin/questions/coding/new" className="btn-secondary text-sm">
            <Plus className="w-4 h-4" /> Add Question
          </Link>
          <Link to="/admin/tests/create" className="btn-primary text-sm">
            <Plus className="w-4 h-4" /> Create Test
          </Link>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1.35fr_0.65fr] gap-5">
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="panel-surface p-5 md:p-6 overflow-hidden relative"
        >
          <div className="absolute -right-20 -top-20 h-48 w-48 rounded-full bg-cyan-200/30 blur-3xl" />
          <div className="relative">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="section-title">Operations Overview</h2>
                <p className="section-subtitle mt-1">A quick read on platform throughput and system readiness.</p>
              </div>
              <span className="badge-success">Live</span>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <MiniMetric icon={Activity} label="7 day runs" value={totalRuns} tone="bg-blue-100 text-blue-700" />
              <MiniMetric icon={ShieldCheck} label="Accepted" value={`${acceptanceRate}%`} tone="bg-emerald-100 text-emerald-700" />
              <MiniMetric icon={Monitor} label="Refresh" value="30s" tone="bg-cyan-100 text-cyan-700" />
            </div>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="panel-surface p-5 md:p-6"
        >
          <h2 className="section-title">Priority Queue</h2>
          <p className="section-subtitle mt-1">Focus areas for admins.</p>
          <div className="mt-5 space-y-3">
            <Link to="/admin/reports" className="flex items-center gap-3 rounded-xl border border-red-100 bg-red-50/80 p-3 hover:bg-red-50 transition-colors">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900">{data?.flagged_activities ?? 0} activities need review</p>
                <p className="text-xs font-semibold text-red-600">Open reports</p>
              </div>
              <ArrowRight className="w-4 h-4 ml-auto text-red-500" />
            </Link>
            <Link to="/admin/tests" className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white/75 p-3 hover:bg-white transition-colors">
              <ClipboardList className="w-5 h-5 text-cyan-700" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900">{data?.active_tests ?? 0} active tests</p>
                <p className="text-xs font-semibold text-slate-500">Manage schedule and access</p>
              </div>
              <ArrowRight className="w-4 h-4 ml-auto text-slate-400" />
            </Link>
          </div>
        </motion.section>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(s => <StatCard key={s.label} {...s} />)}
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <section className="lg:col-span-2 panel-surface p-5 md:p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="section-title flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" /> Submissions
              </h3>
              <p className="section-subtitle mt-1">Accepted, wrong answer, and runtime errors over the last 7 days.</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={submissionData} barSize={18} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="accepted" fill="#2563EB" radius={[5, 5, 0, 0]} name="Accepted" />
              <Bar dataKey="wrong" fill="#F59E0B" radius={[5, 5, 0, 0]} name="Wrong" />
              <Bar dataKey="error" fill="#EF4444" radius={[5, 5, 0, 0]} name="Error" />
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section className="panel-surface p-5 md:p-6">
          <h3 className="section-title flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" /> Risk Distribution
          </h3>
          <p className="section-subtitle mt-1 mb-5">Proctoring risk split across candidates.</p>
          <ResponsiveContainer width="100%" height={225}>
            <PieChart>
              <Pie data={riskData} cx="50%" cy="50%" innerRadius={58} outerRadius={88} dataKey="value" paddingAngle={3}>
                {riskData.map((_, i) => <Cell key={i} fill={RISK_COLORS[i]} />)}
              </Pie>
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </section>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <section className="panel-surface p-5 md:p-6">
          <h3 className="section-title">Score Distribution</h3>
          <p className="section-subtitle mt-1 mb-5">Candidate performance bands for recent assessments.</p>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={scoreData} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: 12 }} />
              <Bar dataKey="count" fill="#06B6D4" radius={[5, 5, 0, 0]} name="Candidates" />
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section className="panel-surface p-5 md:p-6">
          <h3 className="section-title">Quick Actions</h3>
          <p className="section-subtitle mt-1 mb-5">High-frequency admin tasks, grouped for fast access.</p>
          <div className="grid sm:grid-cols-2 gap-3">
            {[
              { to: '/admin/tests/create', icon: Plus, label: 'Create Test', caption: 'Build an assessment', color: 'text-blue-700 bg-blue-50 border-blue-100' },
              { to: '/admin/questions/coding/new', icon: BookOpen, label: 'Add Question', caption: 'Grow the bank', color: 'text-emerald-700 bg-emerald-50 border-emerald-100' },
              { to: '/admin/monitor/live', icon: Monitor, label: 'Live Monitor', caption: 'Watch sessions', color: 'text-red-700 bg-red-50 border-red-100' },
              { to: '/admin/reports', icon: TrendingUp, label: 'View Reports', caption: 'Analyze results', color: 'text-cyan-700 bg-cyan-50 border-cyan-100' },
            ].map(({ to, icon: Icon, label, caption, color }) => (
              <Link key={to} to={to} className={`flex items-center gap-3 p-4 rounded-xl border hover:shadow-card transition-all ${color}`}>
                <Icon className="w-5 h-5 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-sm font-extrabold text-slate-800">{label}</span>
                  <span className="block text-xs font-semibold text-slate-500">{caption}</span>
                </span>
                <ArrowRight className="w-4 h-4 ml-auto text-slate-400" />
              </Link>
            ))}
          </div>

          {data?.recent_flags?.length > 0 && (
            <div className="mt-5 pt-5 border-t border-slate-200">
              <p className="text-xs font-extrabold text-slate-500 uppercase tracking-wide mb-3">Recent Flags</p>
              {data.recent_flags.slice(0, 3).map(f => (
                <div key={f.id} className="flex items-center gap-2 py-2 border-b border-slate-100 last:border-0">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                  <span className="text-xs text-slate-700 truncate">{f.user_name}</span>
                  <span className={`ml-auto text-xs font-bold ${f.suspicion_score >= 75 ? 'text-red-600' : 'text-amber-600'}`}>
                    {f.suspicion_score}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
