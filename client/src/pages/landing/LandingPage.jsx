import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Shield, Code2, Eye, BarChart3, ArrowRight, Check,
  ChevronDown, Star, Zap, Lock, Users, Globe, Menu, X, Moon, Sun
} from 'lucide-react';
import { useDarkMode } from '../../hooks/useDarkMode';

const STATS = [
  { value: '50K+', label: 'Candidates Assessed' },
  { value: '98%',  label: 'Accuracy Rate'       },
  { value: '500+', label: 'Companies Trust Us'  },
  { value: '24/7', label: 'AI Monitoring'       },
];

const FEATURES = [
  { icon: Code2,    title: 'VS Code-Style IDE',       desc: 'Monaco Editor with syntax highlighting, auto-complete, and multi-language support for C, C++, Java, Python, JavaScript.', color: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400' },
  { icon: Eye,      title: 'AI Proctoring',            desc: 'Real-time face detection, multiple person alerts, phone detection, and noise monitoring using TensorFlow.js & MediaPipe.', color: 'bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400' },
  { icon: Lock,     title: 'Cheat Prevention',         desc: 'Tab-switch detection, fullscreen enforcement, copy/paste blocking, and DevTools access prevention.', color: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400' },
  { icon: BarChart3,title: 'Advanced Analytics',       desc: 'Detailed performance reports, suspicion scores, submission analytics, and exportable PDF/CSV reports.', color: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400' },
  { icon: Zap,      title: 'Instant Code Execution',   desc: 'Docker-sandboxed execution engine with time limits, memory limits, and hidden test case evaluation.', color: 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400' },
  { icon: Users,    title: 'Role-Based Access',         desc: 'Separate portals for candidates and admins. Granular permission control with secure JWT authentication.', color: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400' },
];

const TESTIMONIALS = [
  { name: 'Priya Sharma',    role: 'HR Head, TechCorp India',    rating: 5, text: 'Exposys SecureCode eliminated cheating completely. Our hiring quality improved by 40% in just 3 months.' },
  { name: 'Rahul Verma',     role: 'CTO, StartupXYZ',            rating: 5, text: 'The AI proctoring is incredibly accurate. We can now run 500-candidate tests with zero manual supervision.' },
  { name: 'Anjali Patel',    role: 'Campus Recruiter, InfoSys',   rating: 5, text: 'The platform looks enterprise-grade and candidates love the clean coding interface. Highly recommend.' },
];

const FAQS = [
  { q: 'How does the AI proctoring work?',       a: 'We use TensorFlow.js and MediaPipe directly in the browser to detect faces, multiple persons, and phone usage — no software installation needed.' },
  { q: 'Which languages are supported?',          a: 'C, C++, Java, Python, and JavaScript are supported with full syntax highlighting and auto-completion.' },
  { q: 'Is candidate data secure?',               a: 'All data is encrypted in transit (TLS) and at rest. JWT tokens with short expiry and httpOnly cookies ensure maximum security.' },
  { q: 'Can admins monitor in real-time?',        a: 'Yes. The live monitor dashboard streams candidate activity, suspicion scores, and camera feeds in real-time via WebSocket.' },
  { q: 'What happens if a candidate cheats?',     a: 'Suspicion events are logged, scored, and flagged. Admins can issue warnings or auto-terminate the test.' },
];

function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { isDark, toggle } = useDarkMode();

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-sm' : 'bg-transparent'}`}>
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 flex items-center justify-center shadow-md">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">Exposys</span>
            <span className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400 ml-1 uppercase tracking-wider">SecureCode</span>
          </div>
        </Link>
        <div className="hidden md:flex items-center gap-6">
          {['Features','Security','Testimonials','FAQ'].map(s => (
            <a key={s} href={`#${s.toLowerCase()}`} className="text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-white transition-colors py-1">{s}</a>
          ))}
        </div>
        <div className="hidden md:flex items-center gap-3">
          <button onClick={toggle} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors">
            {isDark ? <Sun className="w-4 h-4 text-yellow-500" /> : <Moon className="w-4 h-4" />}
          </button>
          <Link to="/login" className="btn-ghost text-sm">Sign In</Link>
          <Link to="/register" className="btn-primary text-sm !px-5 !py-2.5">Get Started <ArrowRight className="w-4 h-4" /></Link>
        </div>
        <button className="md:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800" onClick={() => setOpen(!open)}>
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>
      {open && (
        <div className="md:hidden bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 px-6 py-6 space-y-4 shadow-xl">
          {['Features','Security','Testimonials','FAQ'].map(s => (
            <a key={s} href={`#${s.toLowerCase()}`} className="block text-base font-semibold text-slate-800 dark:text-slate-200" onClick={() => setOpen(false)}>{s}</a>
          ))}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            <button onClick={toggle} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 transition-colors">
              {isDark ? <Sun className="w-4 h-4 text-yellow-500" /> : <Moon className="w-4 h-4" />}
            </button>
            <div className="flex items-center gap-2">
              <Link to="/login" className="btn-ghost text-sm" onClick={() => setOpen(false)}>Sign In</Link>
              <Link to="/register" className="btn-primary text-sm !px-5" onClick={() => setOpen(false)}>Get Started</Link>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}

function Particle({ style }) {
  return <div className="particle absolute pointer-events-none rounded-full" style={style} />;
}

const PARTICLES = Array.from({ length: 12 }, (_, i) => ({
  width:  `${Math.random() * 80 + 20}px`,
  height: `${Math.random() * 80 + 20}px`,
  top:    `${Math.random() * 90}%`,
  left:   `${Math.random() * 90}%`,
  background: i % 3 === 0
    ? 'radial-gradient(circle, rgba(79,70,229,0.08) 0%, transparent 70%)'
    : i % 3 === 1
    ? 'radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 70%)'
    : 'radial-gradient(circle, rgba(6,182,212,0.07) 0%, transparent 70%)',
  '--duration': `${Math.random() * 4 + 5}s`,
  '--delay':    `${Math.random() * 3}s`,
}));

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState(null);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070b14] overflow-x-hidden">
      <Navbar />

      {/* ── HERO SECTION ── */}
      <section className="relative min-h-screen flex items-center pt-24 pb-16 overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />
        {PARTICLES.map((p, i) => <Particle key={i} style={p} />)}
        
        {/* Soft Decorative Blobs */}
        <div className="absolute top-20 left-10 w-80 h-80 bg-indigo-200 dark:bg-indigo-900/10 rounded-full opacity-30 animate-blob blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-violet-200 dark:bg-violet-900/10 rounded-full opacity-20 animate-blob blur-3xl" style={{ animationDelay: '3s' }} />

        <div className="relative max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center w-full">
          <motion.div 
            initial={{ opacity: 0, y: 30 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ duration: 0.6 }}
            className="flex flex-col items-start text-left"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/50 dark:border-indigo-900/30 text-indigo-600 dark:text-indigo-400 text-xs font-bold mb-6">
              <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse" />
              AI-Powered · Enterprise-Grade · Production-Ready
            </div>
            
            {/* Dramatic Visual Hierarchy */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-white leading-[1.15] mb-6 tracking-tight">
              The Future of <br className="hidden sm:inline" />
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-800 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">Coding Assessments</span>
            </h1>
            
            <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-400 leading-relaxed mb-6 font-medium">
              <span className="font-extrabold text-slate-800 dark:text-white">Exposys Data Labs</span> presents an enterprise AI-proctored platform for secure, intelligent, and scalable hiring.
            </p>
            
            <div className="flex flex-wrap gap-4 mb-8">
              <Link to="/register" className="btn-primary text-base !px-8 !py-3.5 shadow-glow-primary">
                Start Free Trial <ArrowRight className="w-5 h-5 ml-1" />
              </Link>
              <Link to="/admin/login" className="btn-secondary text-base !px-8 !py-3.5 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
                <Shield className="w-5 h-5 mr-1" /> Admin Portal
              </Link>
            </div>
            
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pt-4 border-t border-slate-200 dark:border-slate-800 w-full">
              {['No setup fee','Free 30-day trial','Cancel anytime'].map(t => (
                <div key={t} className="flex items-center gap-1.5 text-sm font-semibold text-slate-500 dark:text-slate-400">
                  <Check className="w-4 h-4 text-emerald-500" />{t}
                </div>
              ))}
            </div>
          </motion.div>

          {/* Floating IDE mockup */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} 
            animate={{ opacity: 1, scale: 1 }} 
            transition={{ duration: 0.7, delay: 0.2 }} 
            className="animate-float hidden lg:block relative"
          >
            <div className="premium-card p-0 overflow-hidden shadow-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
              {/* IDE topbar */}
              <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
                <div className="flex gap-2">
                  <span className="w-3 h-3 rounded-full bg-red-400" />
                  <span className="w-3 h-3 rounded-full bg-amber-400" />
                  <span className="w-3 h-3 rounded-full bg-emerald-400" />
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono font-medium">solution.py — SecureCode IDE</span>
                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" /> Connected
                </span>
              </div>
              {/* Code Panel */}
              <div className="flex">
                <div className="bg-slate-50 dark:bg-slate-900/30 border-r border-slate-200 dark:border-slate-800 px-4 py-6 text-right select-none">
                  {Array.from({ length: 12 }, (_, i) => (
                    <div key={i} className="text-xs text-slate-350 dark:text-slate-600 font-mono leading-7">{i + 1}</div>
                  ))}
                </div>
                <pre className="p-6 text-xs font-mono text-slate-700 dark:text-slate-300 leading-7 overflow-hidden flex-1 bg-white dark:bg-slate-950 select-none text-left">
{`def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i
    return []

# Test execution output
print(two_sum([2, 7, 11, 15], 9))
# Output: [0, 1]`}
                </pre>
              </div>
              {/* Output Panel */}
              <div className="bg-emerald-50 dark:bg-emerald-950/20 border-t border-emerald-150 dark:border-emerald-900/30 px-6 py-4">
                <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-semibold">✓ All 5/5 test cases passed · Runtime: 42ms · Memory: 14.2MB</p>
              </div>
            </div>
            
            {/* Proctoring Badges */}
            <div className="absolute -top-4 -right-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3 rounded-xl flex items-center gap-2 shadow-lg animate-pulse">
              <div className="w-2 h-2 bg-emerald-500 rounded-full" />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">AI Monitoring Active</span>
            </div>
            <div className="absolute -bottom-4 -left-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3 rounded-xl shadow-lg">
              <p className="text-[10px] font-bold text-slate-455 uppercase tracking-wider">Suspicion Score</p>
              <p className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">0% — Clean</p>
            </div>
          </motion.div>
        </div>

        <a href="#features" className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-slate-400 hover:text-indigo-600 transition-colors">
          <span className="text-2xs font-extrabold uppercase tracking-wider">Explore Features</span>
          <ChevronDown className="w-4 h-4 animate-bounce" />
        </a>
      </section>

      {/* ── STATS SECTION ── */}
      <section className="py-16 bg-white dark:bg-slate-900/30 border-y border-slate-200/50 dark:border-slate-800/40">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
          {STATS.map(({ value, label }, i) => (
            <motion.div 
              key={label} 
              initial={{ opacity: 0, y: 16 }} 
              whileInView={{ opacity: 1, y: 0 }} 
              viewport={{ once: true }} 
              transition={{ delay: i * 0.08 }} 
              className="text-center"
            >
              <p className="text-4xl font-extrabold bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400 tracking-tight">{value}</p>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-2 uppercase tracking-wide">{label}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── FEATURES SECTION ── */}
      <section id="features" className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16 max-w-2xl mx-auto">
            <span className="badge badge-info text-xs font-extrabold mb-4">Platform Features</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mb-4">Everything You Need to Hire <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">Smarter</span></h2>
            <p className="text-base text-slate-500 dark:text-slate-400">A complete enterprise suite with zero compromises on security, reliability, or developer experience.</p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon: Icon, title, desc, color }, i) => (
              <motion.div 
                key={title} 
                initial={{ opacity: 0, y: 24 }} 
                whileInView={{ opacity: 1, y: 0 }} 
                viewport={{ once: true }} 
                transition={{ delay: i * 0.08 }} 
                className="premium-card premium-card-hover text-left flex flex-col p-8"
              >
                {/* Icon inside circles */}
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-6 shrink-0 shadow-sm ${color}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-3">{title}</h3>
                <p className="text-sm text-slate-550 dark:text-slate-400 leading-relaxed flex-1">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECURITY SECTION ── */}
      <section id="security" className="py-24 bg-white dark:bg-slate-900/20 border-y border-slate-200/50 dark:border-slate-800/40">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -24 }} 
            whileInView={{ opacity: 1, x: 0 }} 
            viewport={{ once: true }}
            className="text-left"
          >
            <span className="badge badge-success text-xs font-extrabold mb-4">Security First</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mb-6">Built for <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">Enterprise Security</span></h2>
            <div className="space-y-4">
              {[
                { t: 'JWT + Refresh Token Auth', d: '15-minute access tokens with 7-day secure refresh via httpOnly cookies.' },
                { t: 'bcrypt Password Hashing',  d: '12 salt rounds ensuring passwords are never stored in plain text.' },
                { t: 'Rate Limiting & CORS',     d: 'API rate limiting, CORS whitelisting, and Helmet.js security headers.' },
                { t: 'Sandboxed Code Execution', d: 'All candidate code runs in isolated Docker containers with time and memory limits.' },
                { t: 'Input Sanitization',       d: 'All inputs validated with Joi schemas. SQL injection and XSS prevention built-in.' },
              ].map(({ t, d }) => (
                <div key={t} className="flex gap-4 p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/40 flex items-center justify-center shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400">
                    <Check className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">{t}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{d}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, x: 24 }} 
            whileInView={{ opacity: 1, x: 0 }} 
            viewport={{ once: true }} 
            className="premium-card p-8 relative overflow-hidden text-left"
          >
            <div className="absolute -top-6 -right-6 w-24 h-24 bg-indigo-100 dark:bg-indigo-950/20 rounded-full opacity-60 animate-blob" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2.5">
              <Eye className="w-5 h-5 text-indigo-600 dark:text-indigo-400" /> AI Proctoring Suite
            </h3>
            <div className="space-y-4">
              {[
                { label: 'Face Detection',         val: '99.2%', color: 'bg-indigo-600' },
                { label: 'Multi-Person Detection', val: '97.8%', color: 'bg-violet-600' },
                { label: 'Phone Detection',        val: '95.1%', color: 'bg-cyan-600'   },
                { label: 'Tab Switch Detection',   val: '100%',  color: 'bg-emerald-600'},
                { label: 'Noise Detection',        val: '93.4%', color: 'bg-amber-600'  },
              ].map(({ label, val, color }) => (
                <div key={label}>
                  <div className="flex justify-between text-xs font-semibold text-slate-650 dark:text-slate-400 mb-1.5">
                    <span>{label}</span><span className="font-bold text-slate-800 dark:text-white">{val}</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-850 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${color}`} style={{ width: val }} />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── TESTIMONIALS SECTION ── */}
      <section id="testimonials" className="py-24">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16 max-w-xl mx-auto">
            <span className="badge badge-accent text-xs font-extrabold mb-4">Reviews</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">Trusted by <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">Industry Leaders</span></h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {TESTIMONIALS.map(({ name, role, rating, text }, i) => (
              <motion.div 
                key={name} 
                initial={{ opacity: 0, y: 24 }} 
                whileInView={{ opacity: 1, y: 0 }} 
                viewport={{ once: true }} 
                transition={{ delay: i * 0.1 }} 
                className="premium-card premium-card-hover p-8 text-left flex flex-col"
              >
                <div className="flex gap-0.5 mb-4 text-amber-400">
                  {Array.from({ length: rating }).map((_, j) => <Star key={j} className="w-4 h-4 fill-current" />)}
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-350 leading-relaxed mb-6 flex-1 italic">"{text}"</p>
                <div className="flex items-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-850">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-r from-indigo-650 to-violet-650 flex items-center justify-center text-white text-xs font-extrabold shadow-sm shrink-0">
                    {name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-slate-800 dark:text-slate-200 leading-none">{name}</p>
                    <p className="text-2xs font-semibold text-slate-450 mt-1">{role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ SECTION ── */}
      <section id="faq" className="py-24 bg-white dark:bg-slate-900/20 border-t border-slate-200/50 dark:border-slate-800/40">
        <div className="max-w-3xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">Frequently Asked <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">Questions</span></h2>
          </div>
          <div className="space-y-4">
            {FAQS.map(({ q, a }, i) => (
              <motion.div 
                key={i} 
                initial={{ opacity: 0 }} 
                whileInView={{ opacity: 1 }} 
                viewport={{ once: true }} 
                className="premium-card p-0 overflow-hidden text-left"
              >
                <button 
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between px-6 py-4.5 text-left bg-transparent focus:outline-none"
                >
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-sm sm:text-base">{q}</span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${openFaq === i ? 'rotate-180 text-indigo-600' : ''}`} />
                </button>
                {openFaq === i && (
                  <div className="px-6 pb-5 text-sm text-slate-500 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800/80 pt-4">
                    {a}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA SECTION ── */}
      <section className="py-24 bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-750 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-grid-pattern pointer-events-none" />
        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white mb-4 tracking-tight leading-tight">
            Ready to Revolutionize Your Hiring?
          </h2>
          <p className="text-indigo-100 text-base sm:text-lg mb-8 max-w-2xl mx-auto">Join 500+ companies using Exposys SecureCode for secure, intelligent, and scalable candidate assessments.</p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link to="/register" className="btn-primary !bg-white !text-indigo-700 hover:!bg-indigo-50 !px-8 !py-3.5 shadow-lg border border-transparent">
              Get Started Free <ArrowRight className="w-5 h-5 ml-1 text-indigo-700" />
            </Link>
            <Link to="/admin/login" className="btn-secondary !text-white !border-white/30 hover:!border-white/60 hover:!bg-white/10 !px-8 !py-3.5">
              <Shield className="w-5 h-5 mr-1 text-white" /> Admin Access
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-slate-905 dark:bg-[#04060b] text-slate-400 dark:text-slate-500 py-16 border-t border-slate-200 dark:border-slate-900">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8 mb-12 text-left">
            <div>
              <div className="flex items-center gap-2.5 mb-6">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-650 flex items-center justify-center">
                  <Shield className="w-4 h-4 text-white" />
                </div>
                <span className="text-slate-900 dark:text-white font-extrabold tracking-wide uppercase text-sm">Exposys SecureCode</span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed">Enterprise AI-Proctored Coding Assessment Platform by Exposys Data Labs.</p>
            </div>
            {[
              { h: 'Platform', links: ['Features', 'Security', 'Pricing', 'API Docs'] },
              { h: 'Company',  links: ['About Us', 'Careers', 'Blog', 'Contact'] },
              { h: 'Legal',    links: ['Privacy Policy', 'Terms of Service', 'Cookie Policy'] },
            ].map(({ h, links }) => (
              <div key={h} className="md:pl-4">
                <h4 className="text-slate-900 dark:text-white font-bold text-xs uppercase tracking-wider mb-6">{h}</h4>
                <ul className="space-y-3">
                  {links.map(l => <li key={l}><a href="#" className="text-xs sm:text-sm hover:text-indigo-600 dark:hover:text-white transition-colors">{l}</a></li>)}
                </ul>
              </div>
            ))}
          </div>
          
          <div className="border-t border-slate-200 dark:border-slate-800/80 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs sm:text-sm">© 2026 Exposys Data Labs. All rights reserved.</p>
            <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500">
              <Globe className="w-4 h-4" />
              <span>exposysdatalabs.com</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
