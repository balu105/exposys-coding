const KEY = 'exposys_offline_db_v1';

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const seed = () => {
  const admin = { id: 'admin-1', full_name: 'Exposys Admin', email: 'admin@exposysdatalabs.com', role: 'admin' };
  const user = { id: 'user-1', full_name: 'Demo Candidate', email: 'demo@exposys.com', college_name: 'Exposys University' };
  const questions = [
    {
      id: 'q-1',
      title: 'Two Sum',
      difficulty: 'easy',
      description: 'Return indices of two numbers that add up to target.',
      sample_input: '4\n2 7 11 15\n9',
      sample_output: '0 1',
      hidden_test_cases: [{ input: '4\n1 2 3 4\n5', expected_output: '0 3', is_hidden: true }],
      starter_code: {
        python: 'def solution():\n    pass\n',
        java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        // Write your solution here\n    }\n}\n',
      },
      tags: ['array'],
      time_limit_ms: 2000,
      memory_limit_mb: 256,
      is_active: 1,
      created_at: new Date().toISOString(),
    },
  ];
  const tests = [
    {
      id: 't-1',
      title: 'Frontend Hiring Test',
      description: 'Basic coding screening',
      duration_minutes: 60,
      start_time: new Date().toISOString(),
      end_time: null,
      allowed_languages: ['python', 'javascript', 'java', 'cpp', 'c'],
      pass_score: 40,
      is_published: 1,
    },
  ];
  const assignments = [{ id: uid(), test_id: 't-1', user_id: 'user-1', status: 'pending', final_score: null, completed_at: null }];
  return {
    users: [user],
    admins: [admin],
    questions,
    tests,
    testQuestions: [{ id: uid(), test_id: 't-1', question_id: 'q-1', question_order: 1, marks: 100 }],
    assignments,
    submissions: [],
    notifications: [],
    proctorLogs: [],
  };
};

const load = () => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const s = seed();
  localStorage.setItem(KEY, JSON.stringify(s));
  return s;
};

const save = (db) => localStorage.setItem(KEY, JSON.stringify(db));

const ok = (data, status = 200) => ({ status, data });

export const handleMockRequest = async ({ method, url, data, params, headers, responseType }) => {
  const db = load();
  const path = url.replace(/^https?:\/\/[^/]+\/api/, '').replace(/^\/api/, '');
  const token = headers?.Authorization?.replace('Bearer ', '') || localStorage.getItem('edx_token');
  const role = localStorage.getItem('edx_role');
  const currentUser = role === 'admin' ? db.admins[0] : db.users[0];
  const body = typeof data === 'string' ? JSON.parse(data || '{}') : (data || {});

  if (method === 'get' && (path === '/auth/validate' || path === '/auth/admin/validate')) return ok({ valid: !!token });
  if (method === 'post' && path === '/auth/logout') return ok({ success: true });
  if (method === 'post' && path === '/auth/login') {
    return ok({ token: `mock-token-${uid()}`, user: db.users[0] });
  }
  if (method === 'post' && path === '/auth/admin/login') {
    return ok({ token: `mock-admin-${uid()}`, user: db.admins[0] });
  }
  if (method === 'post' && path === '/auth/register') {
    const user = { id: uid(), full_name: body.get?.('full_name') || 'Candidate', email: body.get?.('email') || `user-${uid()}@mail.com` };
    db.users.push(user);
    save(db);
    return ok({ success: true, user }, 201);
  }
  if (method === 'post' && (path === '/auth/forgot-password' || path === '/auth/reset-password')) return ok({ success: true });

  if (method === 'get' && path === '/candidate/tests') {
    const tests = db.assignments.filter(a => a.user_id === currentUser.id).map(a => {
      const t = db.tests.find(x => x.id === a.test_id);
      return { ...t, status: a.status, final_score: a.final_score, completed_at: a.completed_at, question_count: db.testQuestions.filter(q => q.test_id === t.id).length };
    });
    return ok({ tests });
  }
  if (method === 'get' && path.startsWith('/candidate/tests/')) {
    const id = path.split('/').pop();
    const test = db.tests.find(t => t.id === id);
    const qMap = db.testQuestions.filter(tq => tq.test_id === id).sort((a, b) => a.question_order - b.question_order);
    const questions = qMap.map(tq => ({ ...db.questions.find(q => q.id === tq.question_id) }));
    const assignment = db.assignments.find(a => a.test_id === id && a.user_id === currentUser.id);
    if (assignment && assignment.status === 'pending') assignment.status = 'in_progress';
    save(db);
    return ok({ test, questions });
  }
  if (method === 'get' && path === '/candidate/dashboard') {
    const my = db.assignments.filter(a => a.user_id === currentUser.id);
    const completed = my.filter(a => a.status === 'completed');
    const avg = completed.length ? Math.round(completed.reduce((s, x) => s + (x.final_score || 0), 0) / completed.length) : null;
    const tests = my.map(a => db.tests.find(t => t.id === a.test_id));
    return ok({
      total_tests: my.length,
      pending_tests: my.filter(a => a.status === 'pending').length,
      completed_tests: completed.length,
      avg_score: avg,
      upcoming_tests: tests.slice(0, 3),
      recent_results: completed.slice(0, 5).map(a => ({ id: a.id, title: db.tests.find(t => t.id === a.test_id)?.title, final_score: a.final_score, completed_at: a.completed_at })),
      notifications: db.notifications.slice(-5),
    });
  }
  if (method === 'get' && path === '/candidate/results') {
    const rows = db.assignments.filter(a => a.user_id === currentUser.id && a.status === 'completed').map(a => ({
      id: a.id, test_title: db.tests.find(t => t.id === a.test_id)?.title, final_score: a.final_score || 0, completed_at: a.completed_at || new Date().toISOString(), time_taken_minutes: 30, pass_score: 40,
    }));
    return ok({ results: rows });
  }
  if (method === 'get' && path === '/candidate/notifications') return ok({ notifications: db.notifications });

  if (method === 'get' && path === '/questions') {
    const list = db.questions.filter(q => q.is_active !== 0);
    return ok({ questions: list, total: list.length, page: Number(params?.page || 1) });
  }
  if (method === 'get' && path.startsWith('/questions/')) return ok({ question: db.questions.find(q => q.id === path.split('/').pop()) });
  if (method === 'post' && path === '/questions') {
    const q = { id: uid(), ...body, is_active: 1, created_at: new Date().toISOString() };
    db.questions.push(q); save(db); return ok({ question: q }, 201);
  }
  if (method === 'put' && path.startsWith('/questions/')) {
    const id = path.split('/').pop(); const i = db.questions.findIndex(q => q.id === id);
    db.questions[i] = { ...db.questions[i], ...body }; save(db); return ok({ question: db.questions[i] });
  }
  if (method === 'delete' && path.startsWith('/questions/')) {
    const id = path.split('/').pop(); const q = db.questions.find(x => x.id === id); if (q) q.is_active = 0; save(db); return ok({ success: true });
  }

  if (method === 'get' && path === '/tests') return ok({ tests: db.tests });
  if (method === 'get' && path.startsWith('/tests/admin/')) {
    const id = path.split('/').pop(); const test = db.tests.find(t => t.id === id);
    const questions = db.testQuestions.filter(x => x.test_id === id).map(x => db.questions.find(q => q.id === x.question_id));
    return ok({ test: { ...test, questions } });
  }
  if (method === 'get' && path.startsWith('/tests/') && path.endsWith('/candidates')) {
    const id = path.split('/')[2];
    const candidates = db.assignments.filter(a => a.test_id === id).map(a => ({ id: a.user_id, full_name: db.users.find(u => u.id === a.user_id)?.full_name, email: db.users.find(u => u.id === a.user_id)?.email, status: a.status }));
    return ok({ candidates });
  }
  if (method === 'post' && path === '/tests') {
    const id = uid();
    const test = { id, ...body, pass_score: body.pass_score ?? 40, is_published: 1 };
    db.tests.push(test);
    (body.questions || []).forEach((q, idx) => db.testQuestions.push({ id: uid(), test_id: id, question_id: q.id || q.question_id || q, question_order: idx + 1, marks: 100 }));
    save(db);
    return ok({ test }, 201);
  }
  if (method === 'put' && path.startsWith('/tests/')) {
    const id = path.split('/')[2];
    const i = db.tests.findIndex(t => t.id === id);
    db.tests[i] = { ...db.tests[i], ...body };
    save(db);
    return ok({ test: db.tests[i] });
  }
  if (method === 'delete' && path.startsWith('/tests/')) {
    const id = path.split('/')[2];
    db.tests = db.tests.filter(t => t.id !== id);
    db.testQuestions = db.testQuestions.filter(tq => tq.test_id !== id);
    db.assignments = db.assignments.filter(a => a.test_id !== id);
    save(db);
    return ok({ success: true });
  }
  if (method === 'post' && path.match(/^\/tests\/[^/]+\/assign$/)) {
    const id = path.split('/')[2];
    const emails = body.candidateEmails || body.emails || [];
    emails.forEach((e) => {
      const user = db.users.find(u => u.email === e.trim());
      if (user && !db.assignments.find(a => a.test_id === id && a.user_id === user.id)) db.assignments.push({ id: uid(), test_id: id, user_id: user.id, status: 'pending' });
    });
    save(db);
    return ok({ success: true });
  }

  if (method === 'post' && path === '/submissions/run') {
    const passed = Math.random() > 0.2;
    return ok({
      status: passed ? 'accepted' : 'wrong_answer',
      stdout: passed ? (body.expected || 'Accepted') : 'Output mismatch',
      stderr: '',
      test_cases_passed: passed ? 1 : 0,
      total_test_cases: 1,
      actualOutput: passed ? (body.expected || 'Accepted') : 'Wrong',
      expectedOutput: body.expected || 'Accepted',
      time: '0.04',
    });
  }
  if (method === 'post' && path === '/submissions/submit') {
    if (body.isFinal) {
      const a = db.assignments.find(x => x.test_id === body.testId && x.user_id === currentUser.id);
      if (a) {
        a.status = 'completed';
        a.final_score = 80;
        a.completed_at = new Date().toISOString();
      }
      save(db);
      return ok({ success: true, score: 80, passed: 1, total: 1, results: [] });
    }
    db.submissions.push({ id: uid(), ...body, user_id: currentUser.id, submitted_at: new Date().toISOString(), status: 'accepted', score: 100, test_cases_passed: 1, total_test_cases: 1 });
    save(db);
    return ok({ status: 'accepted', score: 100, test_cases_passed: 1, total_test_cases: 1, results: [] });
  }
  if (method === 'get' && path.startsWith('/submissions/')) {
    const [_, testId, qId] = path.split('/').slice(-3);
    const rows = db.submissions.filter(s => s.testId === testId && s.questionId === qId && s.user_id === currentUser.id);
    return ok({ submissions: rows });
  }
  if (method === 'get' && path === '/submissions') return ok({ submissions: db.submissions });

  if (method === 'post' && path === '/proctor/log') { db.proctorLogs.push({ id: uid(), ...body, timestamp: new Date().toISOString() }); save(db); return ok({ success: true }); }
  if (method === 'get' && path === '/proctor/activities') return ok({ activities: db.proctorLogs });
  if (method === 'post' && path === '/proctor/terminate') return ok({ success: true });
  if (method === 'get' && path.startsWith('/proctor/score/')) return ok({ score: 0, risk_level: 'low' });

  if (method === 'get' && path === '/analytics/dashboard') {
    return ok({
      totalCandidates: db.users.length,
      totalTests: db.tests.length,
      totalQuestions: db.questions.length,
      flaggedCandidates: 0,
      submissionsByDay: [],
      recentCandidates: db.users,
      suspiciousActivities: [],
      testReports: db.tests.map(t => ({ id: t.id, title: t.title, assigned: db.assignments.filter(a => a.test_id === t.id).length })),
    });
  }
  if (method === 'get' && path === '/analytics/performance') return ok({ results: db.assignments });
  if (method === 'get' && path.startsWith('/analytics/export/')) {
    const content = 'name,score\nDemo Candidate,80\n';
    return ok(responseType === 'blob' ? new Blob([content], { type: 'text/csv' }) : content);
  }
  if (method === 'get' && path.startsWith('/analytics/leaderboard/')) return ok({ leaderboard: [] });

  if (method === 'post' && path.startsWith('/ai/')) {
    return ok({ response: 'Offline AI mode: lightweight helper response.', hint: 'Try breaking the problem into smaller steps.' });
  }

  return ok({ message: `Mock route not implemented: ${method.toUpperCase()} ${path}` }, 200);
};
