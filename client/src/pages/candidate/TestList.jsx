import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { selectCurrentUser } from '../../redux/authSlice';
import { candidateAPI } from '../../services/api';
import {
  Clock, ArrowRight, Calendar, CheckCircle,
  AlertCircle, BookOpen, Code2, Trophy
} from 'lucide-react';

import EmptyState from '../../components/common/EmptyState';

const STATUS_CONFIG = {
  pending:     { label: 'Ready to Start', cls: 'bg-blue-100 text-blue-700',    icon: Code2        },
  in_progress: { label: 'In Progress',    cls: 'bg-amber-100 text-amber-700',  icon: AlertCircle  },
  completed:   { label: 'Completed',      cls: 'bg-emerald-100 text-emerald-700', icon: CheckCircle },
  absent:      { label: 'Missed',         cls: 'bg-red-100 text-red-700',      icon: AlertCircle  },
  terminated:  { label: 'Terminated',     cls: 'bg-red-100 text-red-700',      icon: AlertCircle  },
};

export default function MyTests() {
  const user = useSelector(selectCurrentUser);
  const { data, isLoading } = useQuery({
    queryKey: ['my-tests'],
    queryFn: () => candidateAPI.getMyTests().then(r => r.data),
  });

  const tests     = data?.tests || [];
  const canStart  = (t) => t.status === 'pending' || t.status === 'in_progress';

  return (
    <div className="min-h-[calc(100vh-56px)]">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Welcome */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white rounded-full text-xs font-semibold text-slate-500 border border-slate-200 shadow-sm mb-4">
            <Code2 className="w-3.5 h-3.5 text-primary-600" />
            Coding Assessment Portal
          </div>
          <h1 className="text-3xl font-display font-bold text-slate-900">
            Welcome, <span className="text-gradient-blue">{user?.full_name?.split(' ')[0] || 'Candidate'}</span>
          </h1>
          <p className="text-slate-500 mt-2">Your assigned tests are listed below.</p>
        </motion.div>

        {/* Test cards */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-28 bg-white rounded-2xl animate-pulse border border-slate-200 shadow-card" />
            ))}
          </div>
        ) : tests.length > 0 ? (
          <div className="space-y-4">
            {tests.map((t, i) => {
              const now = new Date();
              const startTime = t.start_time ? new Date(t.start_time) : null;
              const endTime = t.end_time ? new Date(t.end_time) : null;

              const isBeforeStart = startTime && now < startTime;
              const isAfterEnd = endTime && now > endTime;
              const isWithinWindow = (!startTime || now >= startTime) && (!endTime || now <= endTime);

              // Determine status config overrides based on time
              let cfg = STATUS_CONFIG[t.status] || STATUS_CONFIG.pending;
              if (isBeforeStart) {
                cfg = {
                  label: 'Upcoming',
                  cls: 'bg-slate-100 text-slate-700 border border-slate-200',
                  icon: Calendar
                };
              } else if (isAfterEnd && (t.status === 'pending' || t.status === 'in_progress')) {
                cfg = {
                  label: 'Missed',
                  cls: 'bg-red-100 text-red-700',
                  icon: AlertCircle
                };
              }

              const Icon = cfg.icon;
              
              // Action buttons logic
              const canStartOrContinue = isWithinWindow && (t.status === 'pending' || t.status === 'in_progress');
              const canViewScore = t.status === 'completed' || t.status === 'terminated';

              return (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07 }}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex items-center justify-between gap-5 hover:shadow-md hover:border-primary-200 transition-all"
                >
                  {/* Left icon */}
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shrink-0 shadow-glow">
                    <BookOpen className="w-6 h-6 text-white" />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-slate-900 text-base">{t.title}</p>
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full ${cfg.cls}`}>
                        <Icon className="w-3 h-3" />{cfg.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-xs text-slate-400 flex-wrap">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {t.duration_minutes} min
                      </span>
                      {t.start_time && (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(t.start_time).toLocaleString()}
                        </span>
                      )}
                      {t.question_count && (
                        <span className="flex items-center gap-1">
                          <Code2 className="w-3 h-3" /> {t.question_count} question{t.question_count > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    {/* Languages */}
                    <div className="flex gap-1.5 mt-2">
                      {t.allowed_languages?.map(l => (
                        <span key={l} className="badge-info text-[10px] px-2 py-0.5 font-mono">{l}</span>
                      ))}
                    </div>
                  </div>

                  {/* CTA */}
                  <div className="shrink-0">
                    {canStartOrContinue ? (
                      <Link to={`/test/${t.id}`}
                        className="btn-primary text-sm py-2.5 px-6 whitespace-nowrap"
                      >
                        {t.status === 'in_progress' ? 'Continue' : 'Start Test'}
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    ) : canViewScore ? (
                      <Link to={`/test/${t.id}/score`}
                        className="btn-secondary text-sm py-2.5 px-5 whitespace-nowrap"
                      >
                        <Trophy className="w-4 h-4" /> View Score
                      </Link>
                    ) : isBeforeStart ? (
                      <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-bold text-slate-400 bg-slate-50 border border-slate-200 select-none">
                        Starts {startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    ) : isAfterEnd ? (
                      <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-bold text-red-400 bg-red-50/50 border border-red-100 select-none">
                        Closed / Missed
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400 font-medium">Not available</span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No Tests Assigned Yet"
            description="Your assigned coding assessments will appear here once an admin assigns them to your account."
            iconType="inbox"
          />
        )}
      </div>
    </div>
  );
}
