import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { testAPI, questionAPI } from '../../services/api';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { Save, ArrowLeft, Clock, Users, Shield, UploadCloud, FileText, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const LANGUAGES = ['python', 'javascript', 'cpp', 'c', 'java'];

export default function CreateTest() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const isEdit = Boolean(editId);
  const qc = useQueryClient();
  const [form, setForm] = useState({
    title: '', description: '', duration_minutes: 60,
    allowed_languages: ['python', 'javascript'],
    start_time: '', end_time: '', proctoring_enabled: true,
    is_published: true, pass_score: 40, instructions: '',
    question_ids: [], candidate_emails: '', candidate_csv: null,
    mcq_duration_minutes: 0, coding_duration_minutes: 60,
  });
  const [fileName, setFileName] = useState('');
  const [parsing, setParsing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [totalRows, setTotalRows] = useState(0);
  const [extractedCount, setExtractedCount] = useState(0);
  const [invalidCount, setInvalidCount] = useState(0);
  const [duplicateCount, setDuplicateCount] = useState(0);
  const [invalidRows, setInvalidRows] = useState([]);
  const [previewRows, setPreviewRows] = useState([]);
  const processingRef = useRef({});
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const updateSectionMinutes = (k, val) => {
    setForm(f => {
      const next = { ...f, [k]: val };
      next.duration_minutes = (next.mcq_duration_minutes || 0) + (next.coding_duration_minutes || 0);
      return next;
    });
  };

  // --- CSV/XLSX parsing and extraction -------------------------------------------------
  const EMAIL_HEADER_KEYS = new Set([
    'email','emailaddress','e-mail','emailaddress','email_id','student_email','personal_email','mail','mail_id','emailaddress'
  ].map(k => k.replace(/[^a-z0-9]/g, '').toLowerCase()));

  const normalizeHeader = (h = '') => String(h || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const isValidEmail = (s = '') => {
    const v = String(s || '').trim();
    if (!v) return false;
    // simple email regex, adequate for validation here
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  };

  const resetParseState = () => {
    setParsing(false); setProgress(0); setTotalRows(0);
    setExtractedCount(0); setInvalidCount(0); setDuplicateCount(0);
    setInvalidRows([]); setPreviewRows([]); processingRef.current = {};
  };

  const mergeWithManual = (extractedEmails) => {
    const manual = (form.candidate_emails || '').split(',').map(s => s.trim()).filter(Boolean);
    const all = [...manual, ...extractedEmails];
    const uniq = Array.from(new Set(all.map(e => e.toLowerCase())));
    return uniq;
  };

  const handleFileChange = (file) => {
    resetParseState();
    if (!file) {
      setForm(f => ({ ...f, candidate_csv: null }));
      setFileName('');
      return;
    }

    // Validate size (max 50MB default) and type
    const MAX_SIZE = 50 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      toast.error('File too large. Max 50MB supported.');
      return;
    }

    const name = file.name || '';
    setFileName(name);
    const ext = name.split('.').pop().toLowerCase();
    if (ext === 'csv' || file.type === 'text/csv') {
      setForm(f => ({ ...f, candidate_csv: file }));
      parseCsvFile(file);
    } else if (ext === 'xls' || ext === 'xlsx' || file.type.includes('sheet')) {
      parseXlsxFile(file);
    } else {
      toast.error('Invalid file format. Upload CSV or Excel (.xls, .xlsx)');
    }
  };

  const parseCsvFile = (file) => {
    setParsing(true);
    const emails = [];
    const invalids = [];
    const seen = new Set();
    let rowsParsed = 0;
    let previewCount = 0;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      worker: true,
      step: function(result) {
        rowsParsed += 1;
        const row = result.data;
        if (rowsParsed % 1000 === 0) setProgress(prev => Math.min(100, prev + 0.5));

        // detect email column dynamically
        let emailVal = '';
        for (const key of Object.keys(row)) {
          const nk = normalizeHeader(key);
          if (EMAIL_HEADER_KEYS.has(nk) || nk.includes('email')) {
            emailVal = row[key];
            break;
          }
        }

        // Fallback: search all values of this row for a valid email if no emailVal was found
        if (!emailVal) {
          for (const val of Object.values(row)) {
            if (isValidEmail(val)) {
              emailVal = val;
              break;
            }
          }
        }

        if (isValidEmail(emailVal)) {
          const lower = emailVal.trim().toLowerCase();
          if (!seen.has(lower)) {
            seen.add(lower); emails.push(lower);
          } else {
            // duplicate
          }
        } else {
          invalids.push(row);
        }

        // collect preview rows up to 50
        if (previewCount < 50 && Object.keys(row).length) {
          setPreviewRows(prev => prev.length < 50 ? [...prev, row] : prev);
          previewCount += 1;
        }
      },
      complete: function(results) {
        console.log('Detected Headers:', results.meta.fields);
        console.log('Rows Parsed:', rowsParsed);
        console.log('Extracted Emails:', emails.slice(0, 20));
        setParsing(false);
        setTotalRows(rowsParsed);
        setExtractedCount(emails.length);
        setInvalidCount(invalids.length);
        setDuplicateCount(Math.max(0, rowsParsed - invalids.length - emails.length));
        setInvalidRows(invalids.slice(0, 100));

        const merged = mergeWithManual(emails);
        setForm(f => ({ ...f, candidate_emails: merged.join(', ') }));
        console.log('Unique Emails:', merged.length);
        toast.success(`Parsed ${rowsParsed} rows, extracted ${emails.length} emails`);
      },
      error: function(err) {
        console.error('Parsing error', err);
        setParsing(false);
        toast.error('Failed to parse CSV file');
      }
    });
  };

  const parseXlsxFile = async (file) => {
    setParsing(true);
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const json = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      console.log('Detected Headers:', Object.keys(json[0] || {}));

      const csv = Papa.unparse(json);
      const csvFile = new File([csv], file.name.replace(/\.(xls|xlsx)$/i, '.csv'), { type: 'text/csv;charset=utf-8' });
      setForm(f => ({ ...f, candidate_csv: csvFile }));

      const emails = [];
      const invalids = [];
      const seen = new Set();
      let rowsParsed = 0;
      let previewCount = 0;

      // process in async batches to avoid blocking UI
      const BATCH = 1000;
      for (let i = 0; i < json.length; i += BATCH) {
        const batch = json.slice(i, i + BATCH);
        for (const row of batch) {
          rowsParsed += 1;
          let emailVal = '';
          for (const key of Object.keys(row)) {
            const nk = normalizeHeader(key);
            if (EMAIL_HEADER_KEYS.has(nk) || nk.includes('email')) { emailVal = row[key]; break; }
          }

          // Fallback: search all values of this row for a valid email if no emailVal was found
          if (!emailVal) {
            for (const val of Object.values(row)) {
              if (isValidEmail(val)) {
                emailVal = val;
                break;
              }
            }
          }

          if (isValidEmail(emailVal)) {
            const lower = emailVal.trim().toLowerCase();
            if (!seen.has(lower)) { seen.add(lower); emails.push(lower); }
          } else { invalids.push(row); }
          if (previewCount < 50) { setPreviewRows(prev => prev.length < 50 ? [...prev, row] : prev); previewCount += 1; }
        }
        setProgress(Math.min(100, Math.round((i / json.length) * 100)));
        // yield
        // eslint-disable-next-line no-await-in-loop
        await new Promise(r => setTimeout(r, 0));
      }

      setTotalRows(rowsParsed);
      setExtractedCount(emails.length);
      setInvalidCount(invalids.length);
      setDuplicateCount(Math.max(0, rowsParsed - invalids.length - emails.length));
      setInvalidRows(invalids.slice(0, 100));
      const merged = mergeWithManual(emails);
      setForm(f => ({ ...f, candidate_emails: merged.join(', ') }));
      console.log('Rows Parsed:', rowsParsed);
      console.log('Extracted Emails:', emails.slice(0, 20));
      console.log('Unique Emails:', merged.length);
      toast.success(`Parsed ${rowsParsed} rows, extracted ${emails.length} emails`);
    } catch (err) {
      console.error('XLSX parse error', err);
      toast.error('Failed to parse Excel file');
    } finally { setParsing(false); setProgress(100); }
  };

  const toggleLang = (lang) => {
    set('allowed_languages',
      form.allowed_languages.includes(lang)
        ? form.allowed_languages.filter(l => l !== lang)
        : [...form.allowed_languages, lang]
    );
  };

  const toggleQuestion = (qid) => {
    set('question_ids',
      form.question_ids.includes(qid)
        ? form.question_ids.filter(id => id !== qid)
        : [...form.question_ids, qid]
    );
  };

  const normalizePreviewField = (row, candidates = []) => {
    const keys = Object.keys(row || {});
    const getBy = (variants) => {
      for (const k of keys) {
        const nk = normalizeHeader(k);
        for (const v of variants) if (nk.includes(v)) return row[k];
      }
      return '';
    };
    return {
      name: getBy(['name','fullnam','firstname','lastname']) || '',
      email: getBy(['email','emailaddress','mail','mailid']) || '',
      college: getBy(['college','institution','school']) || '',
      phone: getBy(['phone','mobile','contact']) || '',
    };
  };

  const downloadInvalidCsv = () => {
    if (!invalidRows || invalidRows.length === 0) { toast('No invalid rows to download'); return; }
    try {
      const csv = Papa.unparse(invalidRows);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `invalid_rows_${Date.now()}.csv`; document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    } catch (e) { console.error(e); toast.error('Failed to prepare invalid CSV'); }
  };

  const clearFile = () => { setForm(f => ({ ...f, candidate_csv: null })); setFileName(''); resetParseState(); };

  const { data: qData, isLoading: qLoading } = useQuery({
    queryKey: ['questions-all'],
    queryFn: () => questionAPI.getAll({ page: 1, limit: 1000 }).then(r => r.data),
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
        const payload = { ...data };
        delete payload.candidate_csv;
        
        // Format start_time and end_time to ISO format to avoid timezone shifting
        if (payload.start_time) {
          const d = new Date(payload.start_time);
          if (!Number.isNaN(d.getTime())) {
            payload.start_time = d.toISOString();
          }
        } else {
          payload.start_time = null;
        }
        
        if (payload.end_time) {
          const d = new Date(payload.end_time);
          if (!Number.isNaN(d.getTime())) {
            payload.end_time = d.toISOString();
          }
        } else {
          payload.end_time = null;
        }

        const result = isEdit ? await testAPI.update(editId, payload) : await testAPI.create(payload);
      const testId = result.data?.test?.id ?? editId;

        if (data.candidate_csv instanceof File && testId) {
          const formData = new FormData();
          formData.append('file', data.candidate_csv);
          await testAPI.assignCsv(testId, formData);
        }

      return result;
    },
    onSuccess: () => {
      qc.invalidateQueries(['tests']);
      toast.success(isEdit ? 'Test updated successfully!' : 'Test created successfully!');
      navigate('/admin/tests');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Creation failed'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    if (form.question_ids.length === 0) { toast.error('Select at least one question'); return; }
    createMutation.mutate(form);
  };

  const formatDateTimeLocal = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 16);
  };

  const { data: editData, isLoading: editLoading } = useQuery({
    queryKey: ['admin-test', editId],
    queryFn: () => testAPI.getAdminById(editId).then(r => r.data),
    enabled: isEdit,
  });

  useEffect(() => {
    if (isEdit && editData?.test) {
      const { test, questions } = editData;
      setForm({
        title: test.title || '',
        description: test.description || '',
        duration_minutes: test.duration_minutes || 60,
        allowed_languages: test.allowed_languages || ['python', 'javascript'],
        start_time: formatDateTimeLocal(test.start_time),
        end_time: formatDateTimeLocal(test.end_time),
        proctoring_enabled: test.proctoring_enabled !== false,
        is_published: test.is_published || false,
        pass_score: test.pass_score ?? 40,
        instructions: test.instructions || '',
        question_ids: questions.map(q => q.question_id || q.id),
        candidate_emails: '',
        mcq_duration_minutes: test.mcq_duration_minutes || 0,
        coding_duration_minutes: test.coding_duration_minutes || 60,
      });
    }
  }, [isEdit, editData]);

  const questions = qData?.questions || [];

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/admin/tests')} className="p-2 rounded-lg hover:bg-surface-100 text-slate-500">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900">{isEdit ? 'Edit Test' : 'Create New Test'}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {isEdit ? 'Update your coding assessment configuration' : 'Configure a new coding assessment'}
          </p>
        </div>
        <button onClick={handleSubmit} disabled={createMutation.isPending} className="btn-primary text-sm ml-auto">
          {createMutation.isPending ? <span className="spinner" /> : <><Save className="w-4 h-4" /> {isEdit ? 'Update Test' : 'Create Test'}</>}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Basic Info */}
        <div className="glass-card p-6 space-y-5">
          <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider text-primary-600">Test Details</h3>
          <div>
            <label className="input-label">Test Title *</label>
            <input value={form.title} onChange={e => set('title', e.target.value)}
              placeholder="e.g. Frontend Engineer Assessment Q2 2026" className="input-field" />
          </div>
          <div>
            <label className="input-label">Description</label>
            <textarea value={form.description} onChange={e => set('description', e.target.value)}
              rows={3} placeholder="Brief description of this assessment..." className="input-field resize-none" />
          </div>
          <div>
            <label className="input-label">Instructions for Candidates</label>
            <textarea value={form.instructions} onChange={e => set('instructions', e.target.value)}
              rows={3} placeholder="Read all questions carefully. You have only one attempt..." className="input-field resize-none" />
          </div>
        </div>

        {/* Time & Scoring */}
        <div className="glass-card p-6 space-y-5">
          <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider text-primary-600 flex items-center gap-2">
            <Clock className="w-4 h-4" /> Timing & Scoring
          </h3>
          <div className="grid grid-cols-4 gap-4">
            <div>
              <label className="input-label">Section 1: MCQ (mins)</label>
              <input type="number" value={form.mcq_duration_minutes} onChange={e => updateSectionMinutes('mcq_duration_minutes', +e.target.value)}
                min="0" max="180" className="input-field" />
            </div>
            <div>
              <label className="input-label">Section 2: Coding (mins)</label>
              <input type="number" value={form.coding_duration_minutes} onChange={e => updateSectionMinutes('coding_duration_minutes', +e.target.value)}
                min="0" max="360" className="input-field" />
            </div>
            <div>
              <label className="input-label">Total Duration (mins)</label>
              <input type="number" value={form.duration_minutes} disabled className="input-field bg-slate-50 cursor-not-allowed text-slate-500 font-semibold" />
            </div>
            <div>
              <label className="input-label">Pass Score (%)</label>
              <input type="number" value={form.pass_score} onChange={e => set('pass_score', +e.target.value)}
                min="0" max="100" className="input-field" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">Start Time (optional)</label>
              <input type="datetime-local" value={form.start_time} onChange={e => set('start_time', e.target.value)}
                className="input-field" />
            </div>
            <div>
              <label className="input-label">End Time (optional)</label>
              <input type="datetime-local" value={form.end_time} onChange={e => set('end_time', e.target.value)}
                className="input-field" />
            </div>
          </div>
        </div>

        {/* Languages & Proctoring */}
        <div className="glass-card p-6 space-y-5">
          <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider text-primary-600 flex items-center gap-2">
            <Shield className="w-4 h-4" /> Languages & Security
          </h3>
          <div>
            <label className="input-label">Allowed Languages</label>
            <div className="flex gap-2 flex-wrap">
              {LANGUAGES.map(lang => (
                <button key={lang} type="button" onClick={() => toggleLang(lang)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border-2 transition-all ${
                    form.allowed_languages.includes(lang)
                      ? 'bg-blue-violet text-white border-transparent'
                      : 'border-slate-200 text-slate-600 hover:border-primary-300'
                  }`}>{lang}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between p-4 bg-surface-50 rounded-xl border border-slate-200">
            <div>
              <p className="font-semibold text-slate-800 text-sm">AI Proctoring</p>
              <p className="text-xs text-slate-400 mt-0.5">Enable camera monitoring, tab switch detection, and face detection</p>
            </div>
            <button type="button" onClick={() => set('proctoring_enabled', !form.proctoring_enabled)}
              className={`relative w-12 h-6 rounded-full transition-colors ${form.proctoring_enabled ? 'bg-primary-500' : 'bg-slate-300'}`}>
              <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${form.proctoring_enabled ? 'left-6' : 'left-0.5'}`} />
            </button>
          </div>
          <div className="flex items-center justify-between p-4 bg-surface-50 rounded-xl border border-slate-200">
            <div>
              <p className="font-semibold text-slate-800 text-sm">Published</p>
              <p className="text-xs text-slate-400 mt-0.5">Make this test visible to assigned candidates</p>
            </div>
            <button type="button" onClick={() => set('is_published', !form.is_published)}
              className={`relative w-12 h-6 rounded-full transition-colors ${form.is_published ? 'bg-emerald-500' : 'bg-slate-300'}`}>
              <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${form.is_published ? 'left-6' : 'left-0.5'}`} />
            </button>
          </div>
        </div>

        {/* Question Selection */}
        <div className="glass-card p-6 space-y-6">
          <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider text-primary-600 border-b border-slate-100 pb-3">
            Question Selection
          </h3>

          {/* Debug Info */}
          <div className="text-xs font-mono text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            <strong>Debug Info:</strong> Loaded={(!qLoading).toString()} | Total={questions.length} | MCQs={questions.filter(q => q.type === 'mcq').length} | Codings={questions.filter(q => q.type === 'coding').length} | Types={JSON.stringify(Array.from(new Set(questions.map(q => q.type))))}
          </div>
          
          {qLoading ? (
            <div className="text-center py-8 text-slate-400">
              <div className="spinner"></div>
              <p className="text-sm mt-2">Loading questions...</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* MCQ Selection Group */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="font-semibold text-slate-800 text-sm">
                    Section 1: MCQ Questions ({form.question_ids.filter(id => questions.find(q => q.id === id)?.type === 'mcq').length} selected)
                  </h4>
                  <span className="text-xs text-slate-400">Select multiple-choice questions for Section 1</span>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto border border-slate-100 p-2 rounded-xl">
                  {questions.filter(q => q.type === 'mcq').map(q => (
                    <div key={q.id} onClick={() => toggleQuestion(q.id)}
                      className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                        form.question_ids.includes(q.id)
                          ? 'border-indigo-400 bg-indigo-50/40'
                          : 'border-slate-100 hover:border-slate-200'
                      }`}>
                      <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-all ${
                        form.question_ids.includes(q.id) ? 'bg-indigo-600 border-indigo-600' : 'border-slate-300'
                      }`}>
                        {form.question_ids.includes(q.id) && <span className="text-white text-xs">✓</span>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-850 text-xs">{q.title}</p>
                        <p className="text-[10px] text-slate-450 truncate max-w-md">{q.description}</p>
                      </div>
                      <span className={q.difficulty === 'easy' ? 'badge-easy' : q.difficulty === 'medium' ? 'badge-medium' : 'badge-hard'}>
                        {q.difficulty}
                      </span>
                    </div>
                  ))}
                  {questions.filter(q => q.type === 'mcq').length === 0 && (
                    <p className="text-xs text-slate-400 text-center py-4">No MCQ questions found in the Question Bank.</p>
                  )}
                </div>
              </div>

              {/* Coding Selection Group */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="font-semibold text-slate-800 text-sm">
                    Section 2: Coding Challenges ({form.question_ids.filter(id => questions.find(q => q.id === id)?.type === 'coding').length} selected)
                  </h4>
                  <span className="text-xs text-slate-400">Select coding challenges for Section 2</span>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto border border-slate-100 p-2 rounded-xl">
                  {questions.filter(q => q.type === 'coding').map(q => (
                    <div key={q.id} onClick={() => toggleQuestion(q.id)}
                      className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                        form.question_ids.includes(q.id)
                          ? 'border-blue-400 bg-blue-50/40'
                          : 'border-slate-100 hover:border-slate-200'
                      }`}>
                      <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-all ${
                        form.question_ids.includes(q.id) ? 'bg-blue-600 border-blue-600' : 'border-slate-300'
                      }`}>
                        {form.question_ids.includes(q.id) && <span className="text-white text-xs">✓</span>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-850 text-xs">{q.title}</p>
                        <p className="text-[10px] text-slate-450 truncate max-w-md">{q.description}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={q.difficulty === 'easy' ? 'badge-easy' : q.difficulty === 'medium' ? 'badge-medium' : 'badge-hard'}>
                          {q.difficulty}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">{q.time_limit_ms}ms</span>
                      </div>
                    </div>
                  ))}
                  {questions.filter(q => q.type === 'coding').length === 0 && (
                    <p className="text-xs text-slate-400 text-center py-4">No Coding challenges found in the Question Bank.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Assign Candidates */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider text-primary-600 flex items-center gap-2">
            <Users className="w-4 h-4" /> Assign Candidates (optional)
          </h3>
          <div className="space-y-3">
            <label className="input-label">Candidate CSV / Excel Upload</label>
            
            <div 
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-all duration-200 cursor-pointer ${
                dragActive 
                  ? 'border-indigo-500 bg-indigo-50/30 dark:bg-indigo-950/10' 
                  : 'border-slate-300 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-700 bg-white/50 dark:bg-slate-900/50'
              }`}
              onClick={() => document.getElementById('file-upload-input').click()}
            >
              <input 
                id="file-upload-input"
                type="file" 
                accept=".csv,.xls,.xlsx,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={e => handleFileChange(e.target.files?.[0])}
                className="hidden" 
              />
              
              {!fileName ? (
                <div className="flex flex-col items-center justify-center space-y-2.5">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
                    <UploadCloud className="w-6 h-6 text-indigo-650 dark:text-indigo-400" />
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700 dark:text-slate-300 text-sm">
                      Drag and drop your candidate list here
                    </span>
                    <span className="text-slate-400 text-sm block mt-0.5">
                      or click to browse files
                    </span>
                  </div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-450 dark:text-slate-400 font-bold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                    CSV, XLS, XLSX (Max 50MB)
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center">
                  <div className="flex items-center gap-3 bg-slate-100 dark:bg-slate-800/80 px-4 py-3 rounded-xl max-w-full">
                    <div className="w-10 h-10 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="text-left min-w-0">
                      <p className="text-xs font-semibold text-slate-750 dark:text-slate-350 truncate max-w-xs">{fileName}</p>
                      <p className="text-[10px] text-slate-450">Ready to parse</p>
                    </div>
                    <button 
                      type="button" 
                      onClick={(e) => { e.stopPropagation(); clearFile(); }} 
                      className="p-1.5 rounded-md hover:bg-red-500/10 text-slate-450 hover:text-red-500 transition-colors duration-150"
                      title="Remove file"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {invalidRows.length > 0 && (
                    <button 
                      type="button" 
                      onClick={(e) => { e.stopPropagation(); downloadInvalidCsv(); }} 
                      className="mt-3 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                    >
                      Download invalid rows ({invalidCount})
                    </button>
                  )}
                </div>
              )}
            </div>

            {parsing && (
              <div className="mt-3">
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded h-2 overflow-hidden">
                  <div style={{ width: `${progress}%` }} className="bg-indigo-600 h-2 transition-all duration-300" />
                </div>
                <p className="text-xs text-slate-450 mt-2">Parsing... {progress}%</p>
              </div>
            )}

            <div className="grid grid-cols-4 gap-2 text-center text-xs mt-3">
              {[
                { label: 'Total Rows', val: totalRows, color: 'text-slate-750 dark:text-slate-300' },
                { label: 'Emails', val: extractedCount, color: 'text-emerald-600 dark:text-emerald-450' },
                { label: 'Invalid', val: invalidCount, color: 'text-rose-600 dark:text-rose-455' },
                { label: 'Duplicates', val: duplicateCount, color: 'text-amber-600 dark:text-amber-455' },
              ].map(({ label, val, color }) => (
                <div key={label} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/50 dark:border-slate-800/40">
                  <div className="text-[10px] text-slate-400 uppercase tracking-wider font-bold mb-0.5">{label}</div>
                  <div className={`text-base font-extrabold ${color}`}>{val}</div>
                </div>
              ))}
            </div>
            
            <p className="text-[11px] text-slate-400 mt-1.5">
              Upload a candidate listing spreadsheet including <code>email</code> columns.
            </p>
          </div>
          
          <div>
            <label className="input-label">Candidate Emails (comma-separated)</label>
            <textarea value={form.candidate_emails}
              onChange={e => set('candidate_emails', e.target.value)}
              rows={3} className="input-field resize-none"
              placeholder="john@example.com, jane@example.com, ..." />
            <p className="text-xs text-slate-400 mt-1.5">You can also assign candidates after creating the test.</p>
          </div>
          {previewRows.length > 0 && (
            <div className="mt-4">
              <h4 className="font-medium text-sm mb-2">Preview ({Math.min(previewRows.length, 100)} rows)</h4>
              <div className="overflow-x-auto border rounded-md">
                <table className="w-full text-sm">
                  <thead className="bg-surface-50 text-left">
                    <tr>
                      <th className="px-3 py-2">Name</th>
                      <th className="px-3 py-2">Email</th>
                      <th className="px-3 py-2">College</th>
                      <th className="px-3 py-2">Phone</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.slice(0, 100).map((r, i) => {
                      const p = normalizePreviewField(r);
                      return (
                        <tr key={i} className="border-t">
                          <td className="px-3 py-2">{p.name}</td>
                          <td className="px-3 py-2">{p.email}</td>
                          <td className="px-3 py-2">{p.college}</td>
                          <td className="px-3 py-2">{p.phone}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
