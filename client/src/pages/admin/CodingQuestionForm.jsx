import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { questionAPI } from '../../services/api';
import { Save, ArrowLeft, Plus, Trash2, Code2 } from 'lucide-react';
import toast from 'react-hot-toast';

const LANGUAGES = ['python', 'javascript', 'cpp', 'c', 'java'];
const DIFFICULTIES = ['easy', 'medium', 'hard'];
const TAGS_SUGGESTIONS = ['arrays','strings','dp','graphs','trees','sorting','binary-search','math','greedy','backtracking','stack','queue','hash-map','two-pointers','sliding-window'];

const EMPTY_TEST_CASE = { input: '', expected_output: '', is_hidden: false };

export default function CodingQuestionForm() {
  const { id }  = useParams();
  const navigate= useNavigate();
  const qc      = useQueryClient();
  const isEdit  = !!id;

  const [form, setForm] = useState({
    title: '', description: '', constraints: '', input_format: '',
    output_format: '', sample_input: '', sample_output: '', explanation: '',
    difficulty: 'medium', tags: [], time_limit_ms: 2000, memory_limit_mb: 256,
    starter_code: {}, hidden_test_cases: [{ ...EMPTY_TEST_CASE, is_hidden: true }],
    type: 'coding'
  });
  const [tagInput, setTagInput] = useState('');
  const [activeTab, setActiveTab] = useState('basics');

  const { data: questionData, isLoading } = useQuery({
    queryKey: ['question-coding', id],
    queryFn: () => questionAPI.getById(id).then(r => r.data),
    enabled: isEdit,
  });

  useEffect(() => {
    if (questionData?.question) {
      const q = questionData.question;
      setTimeout(() => setForm({ 
        ...q,
        type: 'coding',
        starter_code: q.starter_code || {},
        hidden_test_cases: Array.isArray(q.hidden_test_cases) ? q.hidden_test_cases : [{ ...EMPTY_TEST_CASE, is_hidden: true }]
      }), 0);
    }
  }, [questionData]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const saveMutation = useMutation({
    mutationFn: (data) => isEdit ? questionAPI.update(id, data) : questionAPI.create(data),
    onSuccess: () => {
      qc.invalidateQueries(['questions-coding']);
      toast.success(isEdit ? 'Coding challenge updated!' : 'Coding challenge created!');
      navigate('/admin/questions/coding');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Save failed'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      toast.error('Title and description are required');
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

  const addTestCase = () => {
    set('hidden_test_cases', [...form.hidden_test_cases, { ...EMPTY_TEST_CASE, is_hidden: true }]);
  };

  const updateTestCase = (i, k, v) => {
    const tc = [...form.hidden_test_cases];
    tc[i] = { ...tc[i], [k]: v };
    set('hidden_test_cases', tc);
  };

  const removeTestCase = (i) => {
    set('hidden_test_cases', form.hidden_test_cases.filter((_, idx) => idx !== i));
  };

  const TABS = [
    { id: 'basics',     label: 'Basic Info'    },
    { id: 'io',         label: 'I/O & Examples'},
    { id: 'testcases',  label: 'Test Cases'    },
    { id: 'code',       label: 'Starter Code'  },
  ];

  if (isLoading) return <div className="flex justify-center py-20"><div className="spinner text-primary-600 w-10 h-10" /></div>;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/admin/questions/coding')} className="p-2 rounded-lg hover:bg-surface-100 text-slate-500 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900">
            {isEdit ? 'Edit Coding Question' : 'Add New Coding Question'}
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">Fill in the coding challenge details below</p>
        </div>
        <button onClick={handleSubmit} disabled={saveMutation.isPending} className="btn-primary text-sm ml-auto">
          {saveMutation.isPending 
            ? <span className="spinner" /> 
            : <><Save className="w-4 h-4" />{isEdit ? 'Save Changes' : 'Create Question'}</>}
        </button>
      </div>

      {/* Tab nav */}
      <div className="flex gap-1 border-b border-slate-200">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`px-5 py-3 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === t.id ? 'border-primary-500 text-primary-700' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}>{t.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* ── Basics ── */}
        {activeTab === 'basics' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
            <div className="glass-card p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Question Type</label>
                  <div className="py-2.5 px-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold capitalize text-slate-600">
                    Coding Challenge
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
                  placeholder="e.g. Two Sum, Binary Search"
                  className="input-field" />
              </div>
              <div>
                <label className="input-label">Problem Description *</label>
                <textarea value={form.description} onChange={e => set('description', e.target.value)}
                  placeholder="Detailed statement..." rows={6}
                  className="input-field resize-none" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Time Limit (ms)</label>
                  <input type="number" value={form.time_limit_ms} onChange={e => set('time_limit_ms', +e.target.value)}
                    className="input-field" min="100" max="10000" />
                </div>
                <div>
                  <label className="input-label">Memory Limit (MB)</label>
                  <input type="number" value={form.memory_limit_mb} onChange={e => set('memory_limit_mb', +e.target.value)}
                    className="input-field" min="16" max="1024" />
                </div>
              </div>
              <div>
                <label className="input-label">Constraints</label>
                <textarea value={form.constraints} onChange={e => set('constraints', e.target.value)}
                  placeholder="e.g. 1 ≤ n ≤ 10⁵, -10⁹ ≤ nums[i] ≤ 10⁹" rows={3}
                  className="input-field font-mono text-sm resize-none" />
              </div>

              <div>
                <label className="input-label">Tags</label>
                <div className="flex gap-2">
                  <input value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag())}
                    placeholder="Add tag and press Enter" className="input-field flex-1" list="tag-suggestions" />
                  <button type="button" onClick={addTag} className="btn-secondary px-4">Add</button>
                </div>
                <datalist id="tag-suggestions">{TAGS_SUGGESTIONS.map(t => <option key={t} value={t} />)}</datalist>
                <div className="flex flex-wrap gap-2 mt-2">
                  {form.tags.map(t => (
                    <span key={t} className="badge-info cursor-pointer" onClick={() => set('tags', form.tags.filter(x => x !== t))}>
                      {t} ×
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ── I/O ── */}
        {activeTab === 'io' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
            <div className="glass-card p-6 space-y-5">
              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="input-label">Input Format</label>
                  <textarea value={form.input_format} onChange={e => set('input_format', e.target.value)}
                    placeholder="Describe the input format..." rows={4} className="input-field resize-none" />
                </div>
                <div>
                  <label className="input-label">Output Format</label>
                  <textarea value={form.output_format} onChange={e => set('output_format', e.target.value)}
                    placeholder="Describe the output format..." rows={4} className="input-field resize-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="input-label">Sample Input</label>
                  <textarea value={form.sample_input} onChange={e => set('sample_input', e.target.value)}
                    rows={5} className="input-field font-mono text-sm resize-none" placeholder="2 7 11 15&#10;9" />
                </div>
                <div>
                  <label className="input-label">Sample Output</label>
                  <textarea value={form.sample_output} onChange={e => set('sample_output', e.target.value)}
                    rows={5} className="input-field font-mono text-sm resize-none" placeholder="0 1" />
                </div>
              </div>
              <div>
                <label className="input-label">Explanation (optional)</label>
                <textarea value={form.explanation} onChange={e => set('explanation', e.target.value)}
                  rows={3} className="input-field resize-none" placeholder="Explain the sample I/O..." />
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Test Cases ── */}
        {activeTab === 'testcases' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            {form.hidden_test_cases.map((tc, i) => (
              <div key={i} className="glass-card p-5 space-y-3 relative">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600">Test Case {i + 1}</span>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 cursor-pointer">
                      <input type="checkbox" checked={tc.is_hidden} onChange={e => updateTestCase(i, 'is_hidden', e.target.checked)} className="rounded" />
                      Hidden
                    </label>
                    <button type="button" onClick={() => removeTestCase(i)} className="p-1 rounded hover:bg-red-50 text-slate-400 hover:text-red-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="input-label">Input</label>
                    <textarea value={tc.input} onChange={e => updateTestCase(i, 'input', e.target.value)}
                      rows={3} className="input-field font-mono text-xs resize-none" />
                  </div>
                  <div>
                    <label className="input-label">Expected Output</label>
                    <textarea value={tc.expected_output} onChange={e => updateTestCase(i, 'expected_output', e.target.value)}
                      rows={3} className="input-field font-mono text-xs resize-none" />
                  </div>
                </div>
              </div>
            ))}
            <button type="button" onClick={addTestCase} className="btn-secondary w-full justify-center">
              <Plus className="w-4 h-4" /> Add Test Case
            </button>
          </motion.div>
        )}

        {/* ── Starter Code ── */}
        {activeTab === 'code' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <div className="glass-card p-6 space-y-4">
              <p className="text-sm text-slate-500">Set default starter code for each language. Leave blank to use platform defaults.</p>
              {LANGUAGES.map(lang => (
                <div key={lang}>
                  <label className="input-label capitalize flex items-center gap-2">
                    <Code2 className="w-3.5 h-3.5 text-primary-500" /> {lang}
                  </label>
                  <textarea value={form.starter_code?.[lang] || ''} onChange={e => set('starter_code', { ...form.starter_code, [lang]: e.target.value })}
                    rows={5} className="input-field font-mono text-xs resize-none"
                    placeholder={`# ${lang} starter code...`} />
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </form>
    </div>
  );
}
