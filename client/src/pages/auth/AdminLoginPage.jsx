import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import { Shield, Mail, Lock, Eye, EyeOff, AlertTriangle, Play, Code2 } from 'lucide-react';
import { setCredentials } from '../../redux/authSlice';
import { authAPI } from '../../services/api';
import toast from 'react-hot-toast';

export default function AdminLoginPage() {
  const dispatch  = useDispatch();
  const navigate  = useNavigate();
  const [form, setForm]       = useState({ email: '', password: '' });
  const [showPass, setShowPass]= useState(false);
  const [loading, setLoading]  = useState(false);
  const [attempts, setAttempts]= useState(0);

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!form.email || !form.password) { toast.error('All fields required'); return; }
    setLoading(true);
    try {
      const { data } = await authAPI.adminLogin({ ...form, portal: 'super_admin' });
      dispatch(setCredentials({ user: data.user, token: data.token, role: data.user.role || 'admin', tenantType: data.user.tenant_type }));
      toast.success('Admin authenticated successfully');
      navigate('/admin/dashboard');
    } catch (err) {
      setAttempts(a => a + 1);
      toast.error(err.response?.data?.message || 'Invalid admin credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-grid-pattern opacity-30" />
      <div className="absolute top-0 left-0 right-0 h-1 bg-blue-violet" />

      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }} className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-violet shadow-glow mb-4">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-display font-bold text-slate-900">Admin Portal</h1>
          <p className="text-slate-500 text-sm mt-1">SecureCode Platform — Secure Access Only</p>
        </div>

        {attempts >= 3 && (
          <div className="alert-warn mb-4">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Multiple failed attempts. This activity is being logged.</span>
          </div>
        )}

        <div className="glass-card p-8 shadow-lift border-2 border-primary-100">
          {/* Demo Credentials Helper */}
          <div className="mb-6 p-4 rounded-xl border border-indigo-105 dark:border-indigo-955 bg-indigo-50/50 dark:bg-indigo-955/20 text-left">
            <p className="text-xs font-bold text-indigo-750 dark:text-indigo-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5" />
              Demo Admin Credentials
            </p>
            <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400 font-mono">
              <p>Email: <span className="font-bold text-slate-800 dark:text-slate-200 select-all">admin@securecode.com</span></p>
              <p>Password: <span className="font-bold text-slate-800 dark:text-slate-200 select-all">Admin@123</span></p>
            </div>
            <button 
              type="button"
              onClick={() => setForm({ email: 'admin@securecode.com', password: 'Admin@123' })}
              className="mt-3 w-full py-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition duration-150 flex items-center justify-center gap-1"
            >
              <Play className="w-3 h-3 fill-current" /> Auto-fill Credentials
            </button>
          </div>

          <div className="flex items-center gap-2 mb-6 p-3 bg-amber-50 border border-amber-200 rounded-xl">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <p className="text-xs text-amber-700 font-medium">This portal is for authorized administrators only. Unauthorized access is prohibited.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="input-label">Admin Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input id="admin-email" type="email" placeholder="admin@securecode.com" value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  className="input-field pl-10"
                />
              </div>
            </div>
            <div>
              <label className="input-label">Admin Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input id="admin-password" type={showPass ? 'text' : 'password'} placeholder="Enter admin password" value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  className="input-field pl-10 pr-10"
                />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button id="admin-login-submit" type="submit" disabled={loading} className="btn-primary w-full justify-center py-3.5">
              {loading ? <span className="spinner" /> : <><Shield className="w-5 h-5" /> Authenticate</>}
            </button>
          </form>
          <div className="divider" />
          <div className="text-center text-xs text-slate-450 space-y-2">
            <p>Looking for other portals?</p>
            <div className="flex justify-center gap-2 flex-wrap">
              <Link to="/login" className="hover:text-indigo-650 font-bold border border-slate-200 rounded px-2.5 py-1 transition-colors">
                Candidate Login
              </Link>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 mt-6">
          <Link to="/" className="hover:text-slate-600 transition-colors">← Back to platform</Link>
        </p>
      </motion.div>
    </div>
  );
}
