import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { testAPI, questionAPI } from '../../services/api';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { Save, ArrowLeft, Clock, Users, Shield } from 'lucide-react';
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
    is_published: false, pass_score: 40, instructions: '',
    question_ids: [], candidate_emails: '', candidate_csv: null,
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
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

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
      const csvFile = new File([csv], name.replace(/\.(xls|xlsx)$/i, '.csv'), { type: 'text/csv;charset=utf-8' });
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
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="input-label">Duration (minutes)</label>
              <input type="number" value={form.duration_minutes} onChange={e => set('duration_minutes', +e.target.value)}
                min="15" max="360" className="input-field" />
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
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider text-primary-600">
                Questions from Question Bank ({form.question_ids.length} selected)
              </h3>
              <p className="text-xs text-slate-400 mt-1">Only active questions from your question bank are available here</p>
            </div>
          </div>
          {qLoading ? (
            <div className="text-center py-8 text-slate-400">
              <div className="spinner"></div>
              <p className="text-sm mt-2">Loading questions...</p>
            </div>
          ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {questions.map(q => (
              <div key={q.id} onClick={() => toggleQuestion(q.id)}
                className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                  form.question_ids.includes(q.id)
                    ? 'border-primary-400 bg-primary-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}>
                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-all ${
                  form.question_ids.includes(q.id) ? 'bg-primary-600 border-primary-600' : 'border-slate-300'
                }`}>
                  {form.question_ids.includes(q.id) && <span className="text-white text-xs">✓</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 text-sm">{q.title}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={q.difficulty === 'easy' ? 'badge-easy' : q.difficulty === 'medium' ? 'badge-medium' : 'badge-hard'}>
                      {q.difficulty}
                    </span>
                    <span className="text-xs text-slate-400">{q.time_limit_ms}ms</span>
                  </div>
                </div>
              </div>
            ))}
            {questions.length === 0 && (
              <div className="text-center py-8 text-slate-400">
                <p className="text-sm">No questions in question bank. <a href="/admin/questions/new" className="text-primary-600 font-medium">Add some first.</a></p>
              </div>
            )}
          </div>
          )}
        </div>

        {/* Assign Candidates */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider text-primary-600 flex items-center gap-2">
            <Users className="w-4 h-4" /> Assign Candidates (optional)
          </h3>
          <div>
            <label className="input-label">Candidate CSV / Excel Upload</label>
            <input type="file" accept=".csv,.xls,.xlsx,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={e => handleFileChange(e.target.files?.[0])}
              className="input-field" />
            {fileName && (
              <div className="flex items-center gap-3 mt-2">
                <p className="text-xs text-slate-500">Selected file: {fileName}</p>
                <button type="button" onClick={clearFile} className="text-xs text-red-500">Clear</button>
                <button type="button" onClick={downloadInvalidCsv} className="text-xs text-slate-600">Download invalid rows</button>
              </div>
            )}
            {parsing && (
              <div className="mt-3">
                <div className="w-full bg-surface-100 rounded h-2 overflow-hidden">
                  <div style={{ width: `${progress}%` }} className="bg-primary-500 h-2" />
                </div>
                <p className="text-xs text-slate-400 mt-2">Parsing... {progress}%</p>
              </div>
            )}
            <div className="flex gap-3 mt-3 text-xs">
              <div className="px-2 py-1 bg-surface-50 rounded">Total rows: <strong>{totalRows}</strong></div>
              <div className="px-2 py-1 bg-surface-50 rounded">Emails: <strong>{extractedCount}</strong></div>
              <div className="px-2 py-1 bg-surface-50 rounded">Invalid: <strong>{invalidCount}</strong></div>
              <div className="px-2 py-1 bg-surface-50 rounded">Duplicates: <strong>{duplicateCount}</strong></div>
            </div>
            <p className="text-xs text-slate-400 mt-1.5">
              Upload a CSV with candidate rows including <code>email</code> and optionally <code>college_name</code>.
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
