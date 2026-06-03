import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { selectCurrentUser } from '../../redux/authSlice';
import { candidateAPI } from '../../services/api';
import {
  ClipboardList, Clock, CheckCircle, Trophy, ArrowRight,
  Calendar, AlertCircle, TrendingUp, BookOpen
} from 'lucide-react';

function StatCard({ icon: Icon, label, value, color, delay }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      className="stat-card">
      <div className={`w-11 h-11 rounded-xl ${color} flex items-center justify-center`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-2xl font-display font-bold text-slate-900">{value}</p>
        <p className="text-sm text-slate-500 font-medium">{label}</p>
      </div>
      <div className={`absolute right-0 top-0 w-24 h-24 rounded-full opacity-5 ${color}`} style={{ transform: 'translate(30%,-30%)' }} />
    </motion.div>
  );
}

export default function CandidateDashboard() {
  const user = useSelector(selectCurrentUser);
  const { data, isLoading } = useQuery({
    queryKey: ['candidate-dashboard'],
    queryFn: () => candidateAPI.getDashboard().then(r => r.data),
  });

  const stats = [
    { icon: ClipboardList, label: 'Assigned Tests',   value: data?.total_tests    ?? '—', color: 'bg-blue-100 text-blue-600',    delay: 0.1 },
    { icon: Clock,         label: 'Pending Tests',    value: data?.pending_tests  ?? '—', color: 'bg-amber-100 text-amber-600',   delay: 0.2 },
    { icon: CheckCircle,   label: 'Completed Tests',  value: data?.completed_tests?? '—', color: 'bg-emerald-100 text-emerald-600',delay: 0.3 },
    { icon: Trophy,        label: 'Average Score',    value: data?.avg_score      ? `${data.avg_score}%` : '—', color: 'bg-violet-100 text-violet-600', delay: 0.4 },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900">
            Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'},{' '}
            <span className="text-gradient-blue">{user?.full_name?.split(' ')[0] || 'Candidate'}</span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">Here's an overview of your assessments and progress.</p>
        </div>
        <Link to="/my-tests" className="btn-primary text-sm">
          View All Tests <ArrowRight className="w-4 h-4" />
        </Link>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(s => <StatCard key={s.label} {...s} />)}
      </div>

      {/* Upcoming Tests */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="premium-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary-600" /> Upcoming Tests
            </h2>
            <Link to="/my-tests" className="text-xs text-primary-600 font-semibold hover:text-primary-700">View all</Link>
          </div>
          {isLoading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-16 bg-surface-100 rounded-xl animate-pulse" />)}
            </div>
          ) : data?.upcoming_tests?.length > 0 ? (
            <div className="space-y-3">
              {data.upcoming_tests.map(t => (
                <div key={t.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100 hover:border-primary-200 transition-colors">
                  <div>
                    <p className="font-semibold text-slate-800 text-sm">{t.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {t.duration_minutes} min · {new Date(t.start_time).toLocaleDateString()}
                    </p>
                  </div>
                  <Link to={`/test/${t.id}`} className="btn-primary text-xs py-2 px-4">
                    Start <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 text-slate-400">
              <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No upcoming tests assigned</p>
            </div>
          )}
        </div>

        {/* Recent Results */}
        <div className="premium-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-600" /> Recent Results
            </h2>
            <Link to="/results" className="text-xs text-primary-600 font-semibold hover:text-primary-700">View all</Link>
          </div>
          {isLoading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-16 bg-surface-100 rounded-xl animate-pulse" />)}
            </div>
          ) : data?.recent_results?.length > 0 ? (
            <div className="space-y-3">
              {data.recent_results.map(r => (
                <div key={r.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <div>
                    <p className="font-semibold text-slate-800 text-sm">{r.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{new Date(r.completed_at).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-lg font-bold ${r.final_score >= 70 ? 'text-emerald-600' : r.final_score >= 40 ? 'text-amber-600' : 'text-red-500'}`}>
                      {r.final_score}%
                    </p>
                    <span className={r.final_score >= 40 ? 'badge-success' : 'badge-warn'}>
                      {r.final_score >= 40 ? 'Passed' : 'Failed'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 text-slate-400">
              <Trophy className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No results yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Notifications */}
      {data?.notifications?.length > 0 && (
        <div className="premium-card p-6">
          <h2 className="font-display font-bold text-slate-900 flex items-center gap-2 mb-4">
            <AlertCircle className="w-5 h-5 text-amber-600" /> Notifications
          </h2>
          <div className="space-y-2">
            {data.notifications.slice(0, 5).map(n => (
              <div key={n.id} className="flex items-start gap-3 p-3 rounded-xl bg-amber-50 border border-amber-100">
                <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-800">{n.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{n.message}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
