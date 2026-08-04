import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Trophy, CheckCircle, XCircle, Clock,
  BarChart3, ArrowRight, Home, Shield
} from 'lucide-react';
import {
  RadialBarChart, RadialBar, ResponsiveContainer,
} from 'recharts';
import { candidateAPI } from '../../services/api';
import SuccessAnimation from '../../components/common/SuccessAnimation';

export default function ScoreScreen() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { testId } = useParams();
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!state && testId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(true);
      candidateAPI.getResult(testId)
        .then((res) => setResult(res.data.result))
        .catch((err) => {
          setError(err.response?.data?.message || 'Unable to load result');
        })
        .finally(() => setLoading(false));
    }
  }, [state, testId]);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 200);
    return () => clearTimeout(t);
  }, []);

  const payload = state || result;
  const score = payload?.score ?? payload?.final_score ?? 0;
  const testTitle = payload?.testTitle ?? payload?.test_title ?? 'Coding Assessment';
  const results = payload?.results ?? [];

  const passed = payload?.passed ?? results.reduce((sum, item) => sum + Number(item.passed || 0), 0);
  const total = payload?.total ?? results.reduce((sum, item) => sum + Number(item.total || 0), 0);
  const timeTaken = payload?.timeTaken ?? payload?.time_taken_minutes ?? '—';
  const isPassed = score >= (payload?.pass_score ?? 40);

  const chartData = useMemo(() => [{ name: 'Score', value: score, fill: isPassed ? '#10B981' : '#EF4444' }], [score, isPassed]);

  return (
    <div className="min-h-screen bg-hero-gradient flex items-center justify-center p-4 relative overflow-hidden">
      {isPassed && <SuccessAnimation />}
      {/* Background blobs */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-blue-100 rounded-full opacity-20 blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-violet-100 rounded-full opacity-20 blur-3xl translate-x-1/2 translate-y-1/2" />
      <div className="absolute inset-0 bg-grid-pattern opacity-20" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative w-full max-w-2xl"
      >
        {/* Card */}
        <div className="glass-card p-8 shadow-lift">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 mb-4 px-3 py-1 bg-slate-100 rounded-full text-xs font-semibold text-slate-500">
              <Shield className="w-3.5 h-3.5" /> SecureCode
            </div>
            <h1 className="text-2xl font-display font-bold text-slate-900">{testTitle}</h1>
            <p className="text-slate-400 text-sm mt-1">Assessment Complete</p>
          </div>

          {loading ? (
            <div className="py-12 text-center">
              <div className="animate-pulse text-slate-500">Loading your score...</div>
            </div>
          ) : error ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-red-600 mb-3">{error}</p>
              <button
                type="button"
                onClick={() => navigate('/results')}
                className="btn-secondary px-4 py-2"
              >
                View full results
              </button>
            </div>
          ) : (
            <>
              {/* Score gauge + result */}
          <div className="flex flex-col sm:flex-row items-center gap-8 mb-8">
            {/* Radial chart */}
            <div className="relative w-48 h-48 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart
                  cx="50%" cy="50%"
                  innerRadius="65%" outerRadius="90%"
                  startAngle={210} endAngle={-30}
                  data={chartData}
                  barSize={14}
                >
                  <RadialBar dataKey="value" cornerRadius={8} background={{ fill: '#F1F5F9' }} />
                </RadialBarChart>
              </ResponsiveContainer>
              {/* Center text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <motion.p
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={visible ? { opacity: 1, scale: 1 } : {}}
                  transition={{ delay: 0.4, type: 'spring' }}
                  className={`text-4xl font-display font-bold ${isPassed ? 'text-emerald-600' : 'text-red-500'}`}
                >
                  {score}%
                </motion.p>
                <span className={`text-xs font-bold mt-1 px-2 py-0.5 rounded-full ${isPassed ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                  {isPassed ? 'PASSED' : 'FAILED'}
                </span>
              </div>
            </div>

            {/* Stats grid */}
            <div className="flex-1 grid grid-cols-2 gap-4 w-full">
              {[
                { icon: CheckCircle, label: 'Test Cases Passed', value: `${passed} / ${total}`, color: 'text-emerald-600 bg-emerald-50' },
                { icon: Clock,       label: 'Time Taken',        value: timeTaken,              color: 'text-blue-600 bg-blue-50'     },
                { icon: BarChart3,   label: 'Score',             value: `${score}%`,            color: isPassed ? 'text-emerald-600 bg-emerald-50' : 'text-red-600 bg-red-50' },
                { icon: Trophy,      label: 'Result',            value: isPassed ? 'Pass' : 'Fail', color: isPassed ? 'text-emerald-600 bg-emerald-50' : 'text-red-600 bg-red-50' },
              ].map(({ icon: Icon, label, value, color }, i) => (
                <motion.div
                  key={label}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.08 }}
                  className={`p-4 rounded-2xl ${color} bg-opacity-60`}
                >
                  <Icon className="w-5 h-5 mb-2 opacity-80" />
                  <p className="text-xs font-semibold opacity-70">{label}</p>
                  <p className="text-lg font-display font-bold">{value}</p>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Per-question results (if available) */}
          {results.length > 0 && (
            <div className="mb-8 space-y-4">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Question Breakdown</p>
              <div className="space-y-4">
                {results.map((r, i) => {
                  const ok = r.status === 'accepted' || r.passed === true || (Number(r.total) > 0 && Number(r.passed) === Number(r.total));
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + i * 0.06 }}
                      className={`rounded-3xl border p-4 ${ok ? 'bg-emerald-50 border-emerald-200' : r.status === 'not_attempted' ? 'bg-slate-50 border-slate-200' : 'bg-red-50 border-red-200'}`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {ok ? (
                            <CheckCircle className="w-5 h-5 text-emerald-500" />
                          ) : (
                            <XCircle className="w-5 h-5 text-red-400" />
                          )}
                          <div>
                            <p className="text-sm font-semibold text-slate-800">{r.label || `Question ${i + 1}`}</p>
                            <p className="text-xs text-slate-500">{r.max_score !== undefined ? `${r.score ?? 0}/${r.max_score} points` : 'No score data'}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.18em]">
                          {r.is_hidden && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-500">Hidden</span>}
                          <span className={`${ok ? 'text-emerald-700' : 'text-red-600'}`}>{ok ? 'Passed' : r.status === 'not_attempted' ? 'Not attempted' : 'Failed'}</span>
                          {Number.isFinite(Number(r.total)) && <span className="text-slate-500">{r.passed ?? 0}/{r.total ?? 0} cases</span>}
                        </div>
                      </div>

                      {r.results?.length > 0 && (
                        <div className="mt-4 space-y-3">
                          {r.results.map((item, j) => (
                            <div key={j} className="rounded-2xl border border-slate-200 bg-white/80 p-4 text-slate-800 shadow-sm">
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                                <span>{item.label || `Test Case ${j + 1}`}</span>
                                {item.is_hidden && <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-500">Hidden</span>}
                              </div>
                              <div className="space-y-2 text-xs font-mono leading-relaxed">
                                <div>
                                  <p className="text-[10px] uppercase tracking-[0.18em] text-slate-400 mb-1">Input</p>
                                  <pre className="whitespace-pre-wrap break-all rounded-xl bg-slate-100 p-3 text-slate-700">{item.is_hidden ? '****' : item.input ?? '(No input)'}</pre>
                                </div>
                                <div>
                                  <p className="text-[10px] uppercase tracking-[0.18em] text-slate-400 mb-1">Expected Output</p>
                                  <pre className="whitespace-pre-wrap break-all rounded-xl bg-slate-100 p-3 text-slate-700">{item.is_hidden ? '****' : item.expected_output ?? '(No expected output)'}</pre>
                                </div>
                                <div>
                                  <p className="text-[10px] uppercase tracking-[0.18em] text-slate-400 mb-1">Actual Output</p>
                                  <pre className="whitespace-pre-wrap break-all rounded-xl bg-slate-100 p-3 text-slate-700">{item.is_hidden ? '****' : item.actual_output ?? '(No output)'}</pre>
                                </div>
                                {item.error_message && (
                                  <div>
                                    <p className="text-[10px] uppercase tracking-[0.18em] text-rose-500 mb-1">Error</p>
                                    <pre className="whitespace-pre-wrap break-all rounded-xl bg-rose-50 p-3 text-rose-700">{item.error_message}</pre>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-3">
            <Link to="/my-tests"
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-surface-100 hover:bg-surface-200 rounded-xl text-sm font-semibold text-slate-700 transition-colors"
            >
              <Home className="w-4 h-4" /> My Tests
            </Link>
            <Link to="/results"
              className="flex-1 flex items-center justify-center gap-2 py-3 btn-primary text-sm"
            >
              <BarChart3 className="w-4 h-4" /> Full Results <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </>
        )}
        </div>
      </motion.div>
    </div>
  );
}
