import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { testAPI } from '../../services/api';
import { Plus, Edit, Trash2, Users, Clock, Calendar, Eye, ClipboardList } from 'lucide-react';
import toast from 'react-hot-toast';
import { useState } from 'react';

export default function TestManagement() {
  const qc = useQueryClient();
  const [delId, setDelId] = useState(null);
  const [selectedTest, setSelectedTest] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['tests'],
    queryFn: () => testAPI.getAll().then(r => r.data),
  });

  const assignedQuery = useQuery({
    queryKey: ['test-assigned', selectedTest?.id],
    queryFn: () => testAPI.getAssigned(selectedTest.id).then(r => r.data),
    enabled: !!selectedTest,
    keepPreviousData: true,
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => testAPI.delete(id),
    onSuccess: () => { qc.invalidateQueries(['tests']); toast.success('Test deleted'); setDelId(null); },
    onError: () => toast.error('Delete failed'),
  });

  const tests = data?.tests || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-cyan-700">Assessment Studio</p>
          <h1 className="text-3xl font-display font-extrabold text-slate-950 mt-1">Test Management</h1>
          <p className="text-slate-500 text-sm mt-1">{tests.length} coding assessments</p>
        </div>
        <Link to="/admin/tests/create" className="btn-primary text-sm">
          <Plus className="w-4 h-4" /> Create Test
        </Link>
      </div>

      {isLoading ? (
        <div className="grid gap-4">
          {[1,2,3].map(i => <div key={i} className="h-32 bg-white rounded-2xl animate-pulse border border-slate-200" />)}
        </div>
      ) : tests.length > 0 ? (
        <div className="grid gap-4">
          {tests.map((t, i) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="panel-surface p-5 flex items-center gap-5 hover:shadow-card transition-all"
            >
              <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
                <ClipboardList className="w-6 h-6 text-primary-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-slate-900">{t.title}</p>
                  <span className={t.is_published ? 'badge-success' : 'badge-warn'}>
                    {t.is_published ? 'Published' : 'Draft'}
                  </span>
                  {t.proctoring_enabled && <span className="badge-info">AI Proctored</span>}
                </div>
                <div className="flex items-center gap-4 mt-1.5 text-xs text-slate-400 flex-wrap">
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {t.duration_minutes} min</span>
                  {t.start_time && (
                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {new Date(t.start_time).toLocaleDateString()}</span>
                  )}
                  <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {t.candidate_count || 0} assigned</span>
                  <span>{t.question_count || 0} questions</span>
                </div>
                <div className="flex gap-1 mt-2">
                  {t.allowed_languages?.map(l => <span key={l} className="badge-info text-[10px]">{l}</span>)}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => setSelectedTest(t)}
                  className="p-2 rounded-lg hover:bg-primary-50 text-slate-400 hover:text-primary-600 transition-colors" title="View assigned candidates">
                  <Users className="w-4 h-4" />
                </button>
                <Link to={`/admin/monitor/${t.id}`}
                  className="p-2 rounded-lg hover:bg-primary-50 text-slate-400 hover:text-primary-600 transition-colors" title="Monitor">
                  <Eye className="w-4 h-4" />
                </Link>
                <Link to={`/admin/tests/create?edit=${t.id}`}
                  className="p-2 rounded-lg hover:bg-primary-50 text-slate-400 hover:text-primary-600 transition-colors" title="Edit">
                  <Edit className="w-4 h-4" />
                </Link>
                <button onClick={() => setDelId(t.id)}
                  className="p-2 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors" title="Delete">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="panel-surface p-16 text-center">
          <ClipboardList className="w-16 h-16 mx-auto mb-4 text-slate-200" />
          <h3 className="text-lg font-bold text-slate-700 mb-2">No Tests Created</h3>
          <p className="text-sm text-slate-400 mb-6">Create your first coding assessment to get started.</p>
          <Link to="/admin/tests/create" className="btn-primary justify-center">
            <Plus className="w-4 h-4" /> Create First Test
          </Link>
        </div>
      )}

      {selectedTest && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelectedTest(null)}>
          <div className="panel-surface p-6 max-w-3xl w-full shadow-lift overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Assigned Candidates</h3>
                <p className="text-slate-500 text-sm">Scores for {selectedTest.title}</p>
              </div>
              <button onClick={() => setSelectedTest(null)} className="btn-ghost text-sm">Close</button>
            </div>

            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Email</th>
                    <th>College</th>
                    <th>Score</th>
                    <th>Status</th>
                    <th>Time Taken</th>
                    <th>Completed</th>
                  </tr>
                </thead>
                <tbody>
                  {assignedQuery.isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}>{Array.from({ length: 7 }).map((_, j) => (
                        <td key={j}><div className="h-4 bg-surface-100 rounded animate-pulse" /></td>
                      ))}</tr>
                    ))
                  ) : assignedQuery.data?.candidates?.length > 0 ? assignedQuery.data.candidates.map((candidate, i) => (
                    <tr key={candidate.id || i}>
                      <td className="text-sm font-semibold text-slate-800">{candidate.full_name}</td>
                      <td className="text-sm text-slate-500">{candidate.email}</td>
                      <td className="text-sm text-slate-500">{candidate.college_name || '-'}</td>
                      <td className="text-sm font-semibold text-slate-800">{candidate.score ?? '-'}{candidate.score !== null ? '%' : ''}</td>
                      <td className="text-sm text-slate-500">{candidate.status || 'pending'}</td>
                      <td className="text-sm text-slate-500">{candidate.time_taken_minutes ?? '-'}</td>
                      <td className="text-sm text-slate-500">{candidate.completed_at ? new Date(candidate.completed_at).toLocaleString() : '-'}</td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-500">No candidates assigned to this test.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {delId && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setDelId(null)}>
          <div className="panel-surface p-8 max-w-sm w-full shadow-lift text-center" onClick={e => e.stopPropagation()}>
            <Trash2 className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-900 mb-2">Delete Test?</h3>
            <p className="text-sm text-slate-500 mb-6">All submissions and assignments for this test will also be removed.</p>
            <div className="flex gap-3">
              <button onClick={() => setDelId(null)} className="btn-secondary flex-1 justify-center">Cancel</button>
              <button onClick={() => deleteMutation.mutate(delId)} className="btn-danger flex-1 justify-center">
                {deleteMutation.isPending ? <span className="spinner" /> : 'Delete Test'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
