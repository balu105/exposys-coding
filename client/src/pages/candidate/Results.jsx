import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { candidateAPI } from '../../services/api';
import { CheckCircle, XCircle, Clock, BarChart3 } from 'lucide-react';

export default function Results() {
  const { data, isLoading } = useQuery({
    queryKey: ['my-results'],
    queryFn: () => candidateAPI.getResults().then(r => r.data),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-slate-900">My Results</h1>
        <p className="text-slate-500 text-sm mt-1">Your submission history and scores</p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1,2,3].map(i => <div key={i} className="h-24 bg-white rounded-2xl animate-pulse border border-slate-200" />)}
        </div>
      ) : data?.results?.length > 0 ? (
        <div className="space-y-4">
          {data.results.map((r, i) => {
            const passed = r.final_score >= (r.pass_score || 40);
            return (
              <motion.div key={r.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                className="premium-card p-5 flex items-center gap-5"
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${passed ? 'bg-emerald-100' : 'bg-red-100'}`}>
                  {passed ? <CheckCircle className="w-6 h-6 text-emerald-600" /> : <XCircle className="w-6 h-6 text-red-500" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-slate-900">{r.test_title}</p>
                  <div className="flex items-center gap-4 mt-1 text-xs text-slate-400">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {r.time_taken_minutes ?? '—'} min taken</span>
                    <span>{r.completed_at ? new Date(r.completed_at).toLocaleDateString() : '—'}</span>
                  </div>
                  <div className="mt-2">
                    <div className="suspicion-bar w-full max-w-xs">
                      <div className={`suspicion-fill ${passed ? 'bg-emerald-500' : 'bg-red-400'}`} style={{ width: `${r.final_score}%` }} />
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className={`text-2xl font-display font-bold ${passed ? 'text-emerald-600' : 'text-red-500'}`}>{r.final_score}%</p>
                  <span className={passed ? 'badge-success' : 'badge-warn'}>{passed ? 'Passed' : 'Failed'}</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="premium-card p-16 text-center">
          <BarChart3 className="w-16 h-16 mx-auto mb-4 text-slate-200" />
          <h3 className="text-lg font-bold text-slate-700 mb-2">No Results Yet</h3>
          <p className="text-sm text-slate-400">Complete a test to see your results here.</p>
        </div>
      )}
    </div>
  );
}
