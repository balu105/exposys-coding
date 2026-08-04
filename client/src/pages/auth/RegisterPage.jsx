import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Shield, Mail, Lock, User, Phone, GraduationCap, Upload, ArrowRight } from 'lucide-react';
import { authAPI } from '../../services/api';
import toast from 'react-hot-toast';

const STEPS = ['Personal Info', 'Account Setup', 'Education'];

// Field declared outside component to satisfy react-hooks/static-components rule
function Field({ id, label, icon: Icon, type = 'text', placeholder, value, onChange, error, extra }) {
  const borderStyle = error
    ? 'border-red-400 focus:ring-red-100/50 focus:border-red-400'
    : value
      ? 'border-emerald-500 focus:ring-emerald-100/50 focus:border-emerald-500'
      : 'border-slate-200';

  return (
    <div>
      <label className="input-label">{label}</label>
      <div className="relative">
        <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input id={id} type={type} placeholder={placeholder} value={value}
          onChange={onChange}
          className={`input-field pl-10 transition duration-150 ${borderStyle} ${extra || ''}`}
        />
      </div>
      {error && <p className="input-error">{error}</p>}
    </div>
  );
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const [step, setStep]       = useState(0);
  const [loading, setLoading]  = useState(false);
  const [showPass, setShowPass]= useState(false);
  const [resume, setResume]    = useState(null);
  const [errors, setErrors]    = useState({});
  const [form, setForm] = useState({
    full_name: '', email: '', phone: '', password: '', confirm_password: '', college_name: '',
  });

  const validateOnChange = (k, v, currentForm) => {
    setErrors(prev => {
      const next = { ...prev };
      if (k === 'full_name') {
        if (!v.trim()) next.full_name = 'Full name is required';
        else delete next.full_name;
      }
      if (k === 'email') {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) next.email = 'Valid email required';
        else delete next.email;
      }
      if (k === 'phone') {
        if (!/^\d{10}$/.test(v)) next.phone = 'Valid 10-digit phone required';
        else delete next.phone;
      }
      if (k === 'password') {
        if (v.length < 8) next.password = 'Minimum 8 characters';
        else delete next.password;
        if (currentForm.confirm_password && v !== currentForm.confirm_password) {
          next.confirm_password = 'Passwords do not match';
        } else {
          delete next.confirm_password;
        }
      }
      if (k === 'confirm_password') {
        if (v !== currentForm.password) next.confirm_password = 'Passwords do not match';
        else delete next.confirm_password;
      }
      if (k === 'college_name') {
        if (!v.trim()) next.college_name = 'College name is required';
        else delete next.college_name;
      }
      return next;
    });
  };

  const set = (k, v) => {
    setForm(f => {
      const nextForm = { ...f, [k]: v };
      validateOnChange(k, v, nextForm);
      return nextForm;
    });
  };

  const validateStep = () => {
    const e = {};
    if (step === 0) {
      if (!form.full_name.trim()) e.full_name = 'Full name is required';
      if (!form.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) e.email = 'Valid email required';
      if (!form.phone.match(/^\d{10}$/)) e.phone = 'Valid 10-digit phone required';
    }
    if (step === 1) {
      if (form.password.length < 8) e.password = 'Minimum 8 characters';
      if (form.password !== form.confirm_password) e.confirm_password = 'Passwords do not match';
    }
    if (step === 2) {
      if (!form.college_name.trim()) e.college_name = 'College name is required';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => { if (validateStep()) setStep(s => s + 1); };

  const isStepValid = () => {
    if (step === 0) {
      return form.full_name && form.email && form.phone && !errors.full_name && !errors.email && !errors.phone;
    }
    if (step === 1) {
      return form.password && form.confirm_password && !errors.password && !errors.confirm_password;
    }
    if (step === 2) {
      return form.college_name && !errors.college_name;
    }
    return false;
  };

  const handleSubmit = async () => {
    if (!validateStep()) return;
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (resume) fd.append('resume', resume);
      await authAPI.register(fd);
      toast.success('Account created! Please check your email to verify.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-hero-gradient flex items-center justify-center px-4 py-12 relative overflow-hidden">
      <div className="absolute top-10 left-10 w-72 h-72 bg-blue-100 rounded-full opacity-30 animate-blob blur-3xl" />
      <div className="absolute bottom-10 right-10 w-80 h-80 bg-violet-100 rounded-full opacity-25 animate-blob blur-3xl" style={{ animationDelay: '2s' }} />
      <div className="absolute inset-0 bg-grid-pattern opacity-20" />

      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="relative w-full max-w-lg">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-10 h-10 rounded-xl bg-blue-violet flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-gradient-blue">SecureCode</span>
          </Link>
          <h1 className="text-3xl font-display font-bold text-slate-900">Create your account</h1>
          <p className="text-slate-500 mt-2 text-sm">Join thousands of candidates on the platform</p>
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${i <= step ? 'bg-blue-violet text-white' : 'bg-slate-200 text-slate-500'}`}>
                {i < step ? '✓' : i + 1}
              </div>
              {i < STEPS.length - 1 && <div className={`w-12 h-0.5 ${i < step ? 'bg-primary-500' : 'bg-slate-200'}`} />}
            </div>
          ))}
        </div>

        <div className="glass-card p-8 shadow-lift">
          <p className="text-sm font-bold text-slate-500 mb-6 uppercase tracking-wider">Step {step + 1} — {STEPS[step]}</p>

          {step === 0 && (
            <div className="space-y-4">
              <Field id="reg-name"  label="Full Name"     icon={User}  placeholder="John Doe"         value={form.full_name}    onChange={e => set('full_name', e.target.value)}    error={errors.full_name} />
              <Field id="reg-email" label="Email Address" icon={Mail}  placeholder="you@example.com"  value={form.email}        onChange={e => set('email', e.target.value)}        error={errors.email} />
              <Field id="reg-phone" label="Phone Number"  icon={Phone} placeholder="9876543210"        value={form.phone}        onChange={e => set('phone', e.target.value)}        error={errors.phone} />
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="input-label">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input id="reg-password" type={showPass ? 'text' : 'password'} placeholder="Min. 8 characters" value={form.password}
                    onChange={e => set('password', e.target.value)}
                    className={`input-field pl-10 pr-10 transition duration-150 ${errors.password ? 'border-red-400 focus:ring-red-100/50' : form.password ? 'border-emerald-500 focus:ring-emerald-100/50 focus:border-emerald-500' : 'border-slate-200'}`}
                  />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && <p className="input-error">{errors.password}</p>}
              </div>
              <div>
                <label className="input-label">Confirm Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input id="reg-confirm" type={showPass ? 'text' : 'password'} placeholder="Re-enter password" value={form.confirm_password}
                    onChange={e => set('confirm_password', e.target.value)}
                    className={`input-field pl-10 transition duration-150 ${errors.confirm_password ? 'border-red-400 focus:ring-red-100/50' : form.confirm_password ? 'border-emerald-500 focus:ring-emerald-100/50 focus:border-emerald-500' : 'border-slate-200'}`}
                  />
                </div>
                {errors.confirm_password && <p className="input-error">{errors.confirm_password}</p>}
              </div>
              <div className="p-3 bg-blue-50 rounded-xl text-xs text-blue-700 font-medium">
                Password must be at least 8 characters with letters and numbers.
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <Field id="reg-college" label="College / Institution" icon={GraduationCap} placeholder="IIT Delhi" value={form.college_name} onChange={e => set('college_name', e.target.value)} error={errors.college_name} />
              <div>
                <label className="input-label">Resume (Optional)</label>
                <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-200 rounded-xl p-6 cursor-pointer hover:border-primary-300 hover:bg-primary-50 transition-all">
                  <Upload className="w-8 h-8 text-slate-300" />
                  <span className="text-sm font-medium text-slate-600">{resume ? resume.name : 'Click to upload PDF/DOC'}</span>
                  <span className="text-xs text-slate-400">Max 5MB</span>
                  <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={e => setResume(e.target.files[0])} />
                </label>
              </div>
            </div>
          )}

          <div className="flex gap-3 mt-8">
            {step > 0 && (
              <button onClick={() => setStep(s => s - 1)} className="btn-secondary flex-1 justify-center">Back</button>
            )}
            {step < STEPS.length - 1 ? (
              <button id="reg-next" onClick={handleNext} disabled={!isStepValid()} className={`btn-primary flex-1 justify-center transition duration-150 ${!isStepValid() ? 'opacity-50 cursor-not-allowed bg-slate-400 hover:bg-slate-400 active:bg-slate-400' : ''}`}>
                Next <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button id="reg-submit" onClick={handleSubmit} disabled={!isStepValid() || loading} className={`btn-primary flex-1 justify-center transition duration-150 ${(!isStepValid() || loading) ? 'opacity-50 cursor-not-allowed bg-slate-400 hover:bg-slate-400 active:bg-slate-400' : ''}`}>
                {loading ? <span className="spinner" /> : <><ArrowRight className="w-4 h-4" /> Create Account</>}
              </button>
            )}
          </div>

          <p className="text-center text-sm text-slate-500 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-600 font-semibold hover:text-primary-700">Sign in</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
