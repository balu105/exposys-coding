import axios from 'axios';
import { store } from '../redux/store';
import { logout, setToken as setTokenAction } from '../redux/authSlice';
import toast from 'react-hot-toast';
import { handleMockRequest } from './mockBackend';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const OFFLINE_MODE = import.meta.env.VITE_OFFLINE_MODE === 'true';
const API_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

if (OFFLINE_MODE) {
  api.defaults.adapter = async (config) => {
    const result = await handleMockRequest({
      method: config.method || 'get',
      url: `${config.baseURL || ''}${config.url || ''}`,
      data: config.data,
      params: config.params,
      headers: config.headers || {},
      responseType: config.responseType,
    });
    return {
      data: result.data,
      status: result.status,
      statusText: 'OK',
      headers: {},
      config,
      request: {},
    };
  };
}

// Request interceptor — attach token
api.interceptors.request.use(
  (config) => {
    const token = store.getState().auth.token;
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (err) => Promise.reject(err)
);

// Response interceptor — handle 401 / refresh
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (OFFLINE_MODE) return Promise.reject(err);
    const original = err.config;
    const requestPath = original?.url || '';
    const authEndpoints = [
      '/auth/login',
      '/auth/admin/login',
      '/auth/register',
      '/auth/refresh',
      '/auth/logout',
      '/auth/forgot-password',
      '/auth/reset-password',
    ];
    const isAuthRequest = authEndpoints.some((path) => requestPath.includes(path));

    if (err.response?.status === 401 && !original._retry && !isAuthRequest) {
      original._retry = true;
      try {
        const { data } = await axios.post(`${API_BASE}/auth/refresh`, {}, { withCredentials: true });
        if (data?.token) {
          store.dispatch(setTokenAction(data.token));
          original.headers.Authorization = `Bearer ${data.token}`;
          return api(original);
        }
      } catch {
        store.dispatch(logout());
        toast.error('Session expired. Please login again.');
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export default api;

export const checkBackendHealth = async () => {
  if (OFFLINE_MODE) return true;
  try {
    const res = await fetch(`${API_ORIGIN}/health`, { method: 'GET' });
    return res.ok;
  } catch {
    return false;
  }
};

// ── Auth ──────────────────────────────────────────────────
export const authAPI = {
  register:       (data) => api.post('/auth/register', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  login:          (data) => api.post('/auth/login', data),
  adminLogin:     (data) => api.post('/auth/admin/login', data),
  logout:         ()     => api.post('/auth/logout'),
  forgotPassword: (emailOrData) => api.post('/auth/forgot-password', typeof emailOrData === 'string' ? { email: emailOrData } : emailOrData),
  resetPassword:  (data) => api.post('/auth/reset-password', data),
  verifyEmail:    (token)=> api.get(`/auth/verify-email/${token}`),
};

// ── Candidate ─────────────────────────────────────────────
export const candidateAPI = {
  getDashboard:   ()     => api.get('/candidate/dashboard'),
  getMyTests:     ()     => api.get('/candidate/tests'),
  getTestDetails: (id)   => api.get(`/candidate/tests/${id}`),
  getResults:     ()     => api.get('/candidate/results'),
  getResult:      (id)   => api.get(`/candidate/results/${id}`),
  getNotifications:()    => api.get('/candidate/notifications'),
};

// ── Questions ─────────────────────────────────────────────
export const questionAPI = {
  getAll:    (params) => api.get('/questions', { params }),
  getById:   (id)     => api.get(`/questions/${id}`),
  create:    (data)   => api.post('/questions', data),
  update:    (id, d)  => api.put(`/questions/${id}`, d),
  delete:    (id)     => api.delete(`/questions/${id}`),
};

// ── Tests ─────────────────────────────────────────────────
export const testAPI = {
  getAll:      (params) => api.get('/tests', { params }),
  getById:     (id)     => api.get(`/tests/${id}`),
  getAdminById: (id)     => api.get(`/tests/admin/${id}`),
  create:      (data)   => api.post('/tests', data),
  update:      (id, d)  => api.put(`/tests/${id}`, d),
  delete:      (id)     => api.delete(`/tests/${id}`),
  assign:      (id, d)  => api.post(`/tests/${id}/assign`, d),
  assignCsv:   (id, formData) => api.post(`/tests/${id}/assign-csv`, formData),
  getAssigned: (id)     => api.get(`/tests/${id}/candidates`),
};

// ── Submissions ───────────────────────────────────────────
export const submissionAPI = {
  run:        (data) => api.post('/submissions/run', data),
  submit:     (data) => api.post('/submissions/submit', data),
  getHistory: (testId, qId) => api.get(`/submissions/${testId}/${qId}`),
  getAll:     (params) => api.get('/submissions', { params }),
};

// ── Proctoring ────────────────────────────────────────────
export const proctorAPI = {
  logEvent:       (data)        => api.post('/proctor/log', data),
  getScore:       (uid, tid)    => api.get(`/proctor/score/${uid}/${tid}`),
  getActivities:  (params)      => api.get('/proctor/activities', { params }),
  terminateTest:  (uid, tid)    => api.post(`/proctor/terminate`, { userId: uid, testId: tid }),
};

// ── Analytics ─────────────────────────────────────────────
export const analyticsAPI = {
  getDashboardStats: ()      => api.get('/analytics/dashboard'),
  getPerformance:    (params)=> api.get('/analytics/performance', { params }),
  exportReport:      (testId)=> api.get(`/analytics/export/${testId}`, { responseType: 'blob' }),
  getLeaderboard:    (testId)=> api.get(`/analytics/leaderboard/${testId}`),
};

export const aiAPI = {
  analyze: (data) => api.post('/ai/analyze', data),
  hint:    (data) => api.post('/ai/hint', data),
  explain: (data) => api.post('/ai/explain', data),
  detect:  (data) => api.post('/ai/detect', data),
};
