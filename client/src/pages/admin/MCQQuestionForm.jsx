import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { questionAPI } from '../../services/api';
import { Save, ArrowLeft, Plus } from 'lucide-react';
import toast from 'react-hot-toast';

const DIFFICULTIES = ['easy', 'medium', 'hard'];
const TAGS_SUGGESTIONS = ['arrays','strings','dp','graphs','trees','sorting','binary-search','math','greedy','backtracking','stack','queue','hash-map','two-pointers','sliding-window'];

export default function MCQQuestionForm() {
  const { id }  = useParams();
  const navigate= useNavigate();
  const qc      = useQueryClient();
  const isEdit  = !!id;

  const [form, setForm] = useState({
    title: '', description: '', difficulty: 'medium', tags: [],
    type: 'mcq', options: ['', '', '', ''], correct_answer: ''
  });
  const [tagInput, setTagInput] = useState('');

  const { data: questionData, isLoading } = useQuery({
    queryKey: ['question-mcq', id],
    queryFn: () => questionAPI.getById(id).then(r => r.data),
    enabled: isEdit,
  });

  useEffect(() => {
    if (questionData?.question) {
      const q = questionData.question;
      const opts = Array.isArray(q.options) && q.options.length > 0 
        ? q.options 
        : ['', '', '', ''];
      setTimeout(() => setForm({ 
        ...q,
        type: 'mcq',
        options: opts,
        correct_answer: q.correct_answer !== undefined && q.correct_answer !== null ? String(q.correct_answer) : ''
      }), 0);
    }
  }, [questionData]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const saveMutation = useMutation({
    mutationFn: (data) => isEdit ? questionAPI.update(id, data) : questionAPI.create(data),
    onSuccess: () => {
      qc.invalidateQueries(['questions-mcq']);
      toast.success(isEdit ? 'MCQ question updated!' : 'MCQ question created!');
      navigate('/admin/questions/mcq');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Save failed'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Question title is required');
      return;
    }

    if (form.options.some(opt => !opt.trim())) {
      toast.error('Please fill in all options');
      return;
    }
    if (form.correct_answer === '') {
      toast.error('Please select the correct option');
      return;
    }

    const payload = { ...form };
    delete payload.id;
    delete payload.created_by;
    delete payload.created_at;
    delete payload.updated_at;
    delete payload.slug;
    delete payload.is_active;

    saveMutation.mutate(payload);
  };

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !form.tags.includes(t)) {
      set('tags', [...form.tags, t]);
    }
    setTagInput('');
  };

  if (isLoading) return <div className="flex justify-center py-20"><div className="spinner text-primary-600 w-10 h-10" /></div>;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/admin/questions/mcq')} className="p-2 rounded-lg hover:bg-surface-100 text-slate-500 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900">
            {isEdit ? 'Edit MCQ Question' : 'Add New MCQ Question'}
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">Fill in the MCQ details below</p>
        </div>
        <button onClick={handleSubmit} disabled={saveMutation.isPending} className="btn-primary text-sm ml-auto">
          {saveMutation.isPending 
            ? <span className="spinner" /> 
            : <><Save className="w-4 h-4" />{isEdit ? 'Save Changes' : 'Create MCQ'}</>}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
          <div className="glass-card p-6 space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="input-label">Question Type</label>
                <div className="py-2.5 px-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold capitalize text-slate-600">
                  Multiple Choice Question (MCQ)
                </div>
              </div>
              <div>
                <label className="input-label">Difficulty</label>
                <select value={form.difficulty} onChange={e => set('difficulty', e.target.value)}
                  className="input-field">
                  {DIFFICULTIES.map(d => <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="input-label">Question Title *</label>
              <input value={form.title} onChange={e => set('title', e.target.value)}
                placeholder="e.g. What is the output of this Python snippet?"
                className="input-field" />
            </div>

            <div>
              <label className="input-label">MCQ Format</label>
              <div className="flex gap-6 mt-1">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input 
                    type="radio" 
                    name="mcq_subtype" 
                    checked={form.options.length !== 2} 
                    onChange={() => {
                      set('options', ['', '', '', '']);
                      set('correct_answer', '');
                    }} 
                    className="w-4.5 h-4.5 text-primary-655 focus:ring-primary-500 border-slate-300"
                  />
                  Multiple Choice (4 Options)
                </label>
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input 
                    type="radio" 
                    name="mcq_subtype" 
                    checked={form.options.length === 2} 
                    onChange={() => {
                      set('options', ['True', 'False']);
                      set('correct_answer', '');
                    }} 
                    className="w-4.5 h-4.5 text-primary-655 focus:ring-primary-500 border-slate-300"
                  />
                  True / False
                </label>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-200">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">MCQ Options</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {form.options.map((opt, oIdx) => {
                  const isCorrect = String(form.correct_answer) === String(oIdx);
                  const isTrueFalse = form.options.length === 2;
                  return (
                    <div key={oIdx} className="flex items-center gap-4 bg-slate-50/50 p-4 rounded-xl border border-slate-100">
                      <div className="flex-1">
                        <label className="input-label mb-1">Option {String.fromCharCode(65 + oIdx)}</label>
                        {isTrueFalse ? (
                          <div className="py-2.5 px-3.5 bg-slate-100 border border-slate-200 rounded-lg text-sm font-bold text-slate-700 shadow-inner">
                            {opt}
                          </div>
                        ) : (
                          <input 
                            value={opt} 
                            onChange={e => {
                              const nextOpts = [...form.options];
                              nextOpts[oIdx] = e.target.value;
                              set('options', nextOpts);
                            }}
                            placeholder={`Enter option ${String.fromCharCode(65 + oIdx)}...`}
                            className="input-field" 
                          />
                        )}
                      </div>
                      <div className="pt-6">
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 cursor-pointer select-none">
                          <input 
                            type="radio" 
                            name="correct_answer"
                            checked={isCorrect}
                            onChange={() => set('correct_answer', String(oIdx))}
                            className="w-4.5 h-4.5 text-primary-600 focus:ring-primary-500 border-slate-350"
                          />
                          Correct
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.div>
      </form>
    </div>
  );
}
