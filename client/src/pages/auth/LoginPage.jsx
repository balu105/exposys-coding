import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Shield, Mail, Lock, ArrowRight, Code2 } from 'lucide-react';
import { setCredentials } from '../../redux/authSlice';
import { authAPI } from '../../services/api';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const dispatch  = useDispatch();
  const navigate  = useNavigate();
  const [form, setForm]       = useState({ email: '', password: '' });
  const [showPass, setShowPass]= useState(false);
  const [loading, setLoading]  = useState(false);
  const [errors, setErrors]    = useState({});

  const validate = () => {
    const e = {};
    if (!form.email)    e.email    = 'Email is required';
    if (!form.password) e.password = 'Password is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const { data } = await authAPI.login(form);
      dispatch(setCredentials({ user: data.user, token: data.token, role: 'candidate' }));
      toast.success(`Welcome back, ${data.user.full_name}!`);
      navigate('/my-tests');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-hero-gradient flex items-center justify-center px-4 py-12 relative overflow-hidden">
      <div className="absolute top-20 left-10 w-64 h-64 bg-blue-100 rounded-full opacity-40 animate-blob blur-3xl" />
      <div className="absolute bottom-20 right-10 w-80 h-80 bg-violet-100 rounded-full opacity-30 animate-blob blur-3xl" style={{ animationDelay:'3s' }} />
      <div className="absolute inset-0 bg-grid-pattern opacity-30" />

      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
        className="relative w-full max-w-md"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-10 h-10 rounded-xl bg-blue-violet flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-gradient-blue">Exposys SecureCode</span>
          </Link>
          <h1 className="text-3xl font-display font-bold text-slate-900">Welcome back</h1>
          <p className="text-slate-500 mt-2 text-sm">Sign in to your candidate account</p>
        </div>

        <div className="glass-card p-8 shadow-lift">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label className="input-label">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input id="login-email" type="email" placeholder="you@example.com" value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  className={`input-field pl-10 ${errors.email ? 'border-red-400 focus:ring-red-100' : ''}`}
                />
              </div>
              {errors.email && <p className="input-error">{errors.email}</p>}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="input-label mb-0">Password</label>
                <Link to="/forgot-password" className="text-xs text-primary-600 font-semibold hover:text-primary-700">Forgot password?</Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input id="login-password" type={showPass ? 'text' : 'password'} placeholder="Enter your password" value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  className={`input-field pl-10 pr-10 ${errors.password ? 'border-red-400 focus:ring-red-100' : ''}`}
                />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="input-error">{errors.password}</p>}
            </div>

            <button id="login-submit" type="submit" disabled={loading} className="btn-primary w-full justify-center py-3.5 text-base">
              {loading ? <span className="spinner" /> : <><ArrowRight className="w-5 h-5" /> Sign In</>}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">
              Don't have an account?{' '}
              <Link to="/register" className="text-primary-600 font-semibold hover:text-primary-700">Create account</Link>
            </p>
          </div>

          <div className="divider" />
          <div className="text-center">
            <p className="text-xs text-slate-400 mb-3">Are you an admin?</p>
            <Link to="/admin/login" className="btn-ghost text-xs border border-slate-200 rounded-lg px-4 py-2">
              <Shield className="w-3.5 h-3.5" /> Admin Portal
            </Link>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Code2 className="w-3.5 h-3.5" />
          <span>Powered by Exposys Data Labs © 2026</span>
        </div>
      </motion.div>
    </div>
  );
}
