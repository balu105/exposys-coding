import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { questionAPI } from '../../services/api';
import { Plus, Search, Edit, Trash2, Code2, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

const DIFF_OPTS = ['all', 'easy', 'medium', 'hard'];

export default function CodingQuestionBank() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [diff,   setDiff  ] = useState('all');
  const [page,   setPage  ] = useState(1);
  const [delId,  setDelId ] = useState(null);
  const PER_PAGE = 10;

  const { data, isLoading } = useQuery({
    queryKey: ['questions-coding', search, diff, page],
    queryFn: () => questionAPI.getAll({ search, difficulty: diff === 'all' ? '' : diff, type: 'coding', page, limit: PER_PAGE }).then(r => r.data),
    keepPreviousData: true,
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => questionAPI.delete(id),
    onSuccess: () => { qc.invalidateQueries(['questions-coding']); toast.success('Coding challenge deleted'); setDelId(null); },
    onError:   () => toast.error('Failed to delete'),
  });

  const questions = data?.questions || [];
  const total     = data?.total     || 0;
  const totalPages= Math.ceil(total / PER_PAGE);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-cyan-700">Assessment Challenges</p>
          <h1 className="text-3xl font-display font-extrabold text-slate-950 mt-1">Coding Bank</h1>
          <p className="text-slate-500 text-sm mt-1">{total} coding challenges - Manage your assessment code library</p>
        </div>
        <Link to="/admin/questions/coding/new" id="add-coding-btn" className="btn-primary text-sm">
          <Plus className="w-4 h-4" /> Add Coding Question
        </Link>
      </div>

      {/* Filters */}
      <div className="panel-surface p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search coding questions..." className="input-field pl-10 py-2.5 text-sm"
          />
        </div>
        <div className="flex gap-1.5">
          {DIFF_OPTS.map(d => (
            <button key={d} onClick={() => { setDiff(d); setPage(1); }}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold capitalize transition-all ${
                diff === d ? 'bg-blue-violet text-white' : 'bg-surface-100 text-slate-600 hover:bg-surface-200'
              }`}>{d}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="panel-surface overflow-hidden">
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Title</th>
              <th>Difficulty</th>
              <th>Tags</th>
              <th>Limits</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 6 }).map((_, j) => (
                    <td key={j}><div className="h-4 bg-surface-100 rounded animate-pulse" /></td>
                  ))}
                </tr>
              ))
            ) : questions.length > 0 ? (
              questions.map((q, i) => (
                <motion.tr key={q.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}>
                  <td className="text-slate-400 font-mono text-xs">{(page - 1) * PER_PAGE + i + 1}</td>
                  <td>
                    <div>
                      <p className="font-semibold text-slate-800 text-sm">{q.title}</p>
                      <p className="text-xs text-slate-400 truncate max-w-xs">{q.description?.slice(0, 80)}...</p>
                    </div>
                  </td>
                  <td>
                    <span className={
                      q.difficulty === 'easy'   ? 'badge-easy' :
                      q.difficulty === 'medium' ? 'badge-medium' : 'badge-hard'
                    }>{q.difficulty}</span>
                  </td>
                  <td>
                    <div className="flex gap-1 flex-wrap">
                      {q.tags?.slice(0, 3).map(t => <span key={t} className="badge-info">{t}</span>)}
                    </div>
                  </td>
                  <td className="font-mono text-xs text-slate-650">
                    {`${q.time_limit_ms}ms / ${q.memory_limit_mb}MB`}
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <Link to={`/admin/questions/coding/${q.id}`} className="p-1.5 rounded-lg hover:bg-primary-50 text-slate-400 hover:text-primary-600 transition-colors">
                        <Edit className="w-4 h-4" />
                      </Link>
                      <button onClick={() => setDelId(q.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="py-16 text-center">
                  <Code2 className="w-12 h-12 mx-auto mb-3 text-slate-200" />
                  <p className="text-slate-400 text-sm">No coding questions found</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-surface-50">
            <p className="text-xs text-slate-500">
              Showing {(page - 1) * PER_PAGE + 1}-{Math.min(page * PER_PAGE, total)} of {total}
            </p>
            <div className="flex gap-1.5">
              <button onClick={() => setPage(p => p - 1)} disabled={page === 1}
                className="p-1.5 rounded-lg hover:bg-white border border-slate-200 disabled:opacity-40 transition-colors">
                <ChevronLeft className="w-4 h-4 text-slate-600" />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setPage(p)}
                  className={`w-8 h-8 rounded-lg text-xs font-bold transition-colors ${p === page ? 'bg-blue-violet text-white' : 'hover:bg-white border border-slate-200 text-slate-600'}`}>
                  {p}
                </button>
              ))}
              <button onClick={() => setPage(p => p + 1)} disabled={page === totalPages}
                className="p-1.5 rounded-lg hover:bg-white border border-slate-200 disabled:opacity-40 transition-colors">
                <ChevronRight className="w-4 h-4 text-slate-600" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete confirm */}
      {delId && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setDelId(null)}>
          <div className="panel-surface p-8 max-w-sm w-full shadow-lift text-center" onClick={e => e.stopPropagation()}>
            <Trash2 className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-900 mb-2">Delete Coding Challenge?</h3>
            <p className="text-sm text-slate-500 mb-6">This action is permanent and cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDelId(null)} className="btn-secondary flex-1 justify-center">Cancel</button>
              <button onClick={() => deleteMutation.mutate(delId)} className="btn-danger flex-1 justify-center">
                {deleteMutation.isPending ? <span className="spinner" /> : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
