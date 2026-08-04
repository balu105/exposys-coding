import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield, Code2, Eye, BarChart3, ArrowRight, Check,
  ChevronDown, Star, Zap, Lock, Users, Globe, Menu, X, Moon, Sun,
  Activity, Terminal, FileSpreadsheet, Play, HelpCircle
} from 'lucide-react';
import { useDarkMode } from '../../hooks/useDarkMode';

const GithubIcon = (props) => (
  <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
  </svg>
);

const TwitterIcon = (props) => (
  <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z" />
  </svg>
);

const LinkedinIcon = (props) => (
  <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const STATS = [
  { value: '100K+', label: 'Tests Evaluated' },
  { value: '250K+', label: 'Daily Sandbox Runs' },
  { value: '500+',  label: 'Active Admins' },
  { value: '99.8%', label: 'Anti-Cheat Accuracy' },
];

const FEATURES = [
  {
    icon: Code2,
    title: 'Monaco-Powered Coding IDE',
    desc: 'Candidates write solutions in a VS Code-style editor with autocomplete, full syntax highlighting, and support for multiple programming languages.',
    color: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
  },
  {
    icon: Zap,
    title: 'Secure Docker Sandbox',
    desc: 'Student code is executed inside isolated containers with memory and CPU resource limits, featuring automatic fallback to local compilers.',
    color: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400'
  },
  {
    icon: Eye,
    title: 'Anti-Cheat Proctoring',
    desc: 'Tracks page focus losses, tab switches, clipboard activity, copy-paste attempts, and uses webcam facetracking to identify suspicious actions.',
    color: 'bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400'
  },
  {
    icon: Shield,
    title: 'Admin Question Bank',
    desc: 'Organize assessment assets. Admin-only panels allow creating coding exercises, test cases (hidden and visible), and multiple-choice questions.',
    color: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
  },
  {
    icon: Activity,
    title: 'WebSocket Live Monitor',
    desc: 'Enables administrators to watch active tests, view candidate proctoring violation alerts, and track coding progress in real-time.',
    color: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'
  },
  {
    icon: BarChart3,
    title: 'Submission Reports & Grading',
    desc: 'Generate candidate performance reports, detailed code executions metrics, plagiarism checks, and penalization leaderboard scoring.',
    color: 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400'
  },
];

const TAB_DATA = {
  candidates: {
    badge: 'For Candidates',
    title: 'Take Assessments in a Focused Workspace',
    desc: 'An intuitive candidate workspace designed to optimize the coding and evaluation experience.',
    bullets: [
      'Access scheduled tests and practice assessments from a personalized dashboard.',
      'Code in a fullscreen, distraction-free environment using the Monaco editor.',
      'Test your solutions against sample test cases prior to submitting.',
      'View immediate compiler feedback and details of execution times.'
    ],
    cta: 'Start Demo Test',
    icon: Users,
    color: 'from-indigo-500 to-violet-600',
    link: '/demo'
  },
  admins: {
    badge: 'For Administrators',
    title: 'Configure Tests & Monitor Violations',
    desc: 'An administrative control center designed to author challenges and oversee ongoing test environments.',
    bullets: [
      'Create and configure tests with flexible question assortments (MCQ & Coding).',
      'Manage hidden test cases with specific time and memory limitations.',
      'Watch active sessions in real-time with automated proctoring alerts.',
      'Examine code submissions, execution status, and export performance metrics.'
    ],
    cta: 'Go to Admin Portal',
    icon: Shield,
    color: 'from-emerald-500 to-teal-600',
    link: '/admin/login'
  }
};

const TESTIMONIALS = [
  { name: 'Dr. Ramesh Kumar', role: 'Head of Evaluation, NIT', rating: 5, text: 'Managing coding exams became completely seamless. Setting up test cases and using the live monitor reduced supervision efforts significantly.' },
  { name: 'Meera Deshmukh', role: 'Assessment Administrator, CloudScale', rating: 5, text: 'The anti-cheat proctoring suite is highly reliable. We ran programming assessments for hundreds of candidates with automatic violation logs.' },
  { name: 'Aditya Sen', role: 'Assessment Candidate', rating: 5, text: 'The browser-based coding environment is fast and clean. Pre-testing my Python code against sample test cases gave me immediate validation.' },
];

const FAQS = [
  { q: 'How does the secure code sandbox execute solutions?', a: 'Every code compilation is performed inside an isolated Docker container with strict constraints of 256MB memory, 50% CPU utilization, and no network access. A local fallback judge is enabled if the Docker service is offline.' },
  { q: 'What anti-cheat/proctoring metrics are tracked?', a: 'The proctoring system logs tab switches, focus losses, copy-paste shortcuts, DevTools access, and background noise spikes, giving each candidate a proctoring suspicion profile.' },
  { q: 'Can candidates practice before taking their tests?', a: 'Yes, candidates can use the public coding playground (Try Code Editor) to write and run sample code across multiple supported languages.' },
  { q: 'How do administrators review submissions?', a: 'Admins have access to a dashboard displaying test scores, code snippets, test case pass rates, execution times, memory limits, and plagiaristic similarity reports.' },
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
            <span className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">SecureCode</span>
            <span className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400 ml-1 uppercase tracking-wider">Platform</span>
          </div>
        </Link>
        <div className="hidden md:flex items-center gap-6">
          {['Features', 'Roles', 'Security', 'Testimonials', 'FAQ'].map(s => (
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
          {['Features', 'Roles', 'Security', 'Testimonials', 'FAQ'].map(s => (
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
  const [activeTab, setActiveTab] = useState('candidates');

  const selectedTab = TAB_DATA[activeTab];
  const TabIcon = selectedTab.icon;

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
              Secure Sandbox · Live Proctoring · Grading Engine
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-white leading-[1.15] mb-6 tracking-tight">
              AI-Proctored <br className="hidden sm:inline" />
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-800 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">Coding Assessments</span>
            </h1>
            
            <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-400 leading-relaxed mb-6 font-medium">
              <span className="font-extrabold text-slate-800 dark:text-white">SecureCode</span> offers a sandboxed code editor environment for candidates and robust proctoring dashboards for administrators.
            </p>
            
            <div className="flex flex-wrap gap-4 mb-8">
              <Link to="/register" className="btn-primary text-base !px-8 !py-3.5 shadow-glow-primary">
                Get Started <ArrowRight className="w-5 h-5 ml-1" />
              </Link>
              <Link to="/demo" className="btn-secondary text-base !px-8 !py-3.5 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
                <Code2 className="w-5 h-5 mr-1" /> Try Code Editor
              </Link>
              <Link to="/admin/login" className="btn-secondary text-base !px-8 !py-3.5 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
                <Shield className="w-5 h-5 mr-1" /> Admin Portal
              </Link>
            </div>
            
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pt-4 border-t border-slate-200 dark:border-slate-800 w-full">
              {['Docker-isolated code runs','Anti-cheat webcam logs','Detailed score charts'].map(t => (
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

# Sandbox validation test case
print(two_sum([2, 7, 11, 15], 9))
# Output: [0, 1]`}
                </pre>
              </div>
              {/* Output Panel */}
              <div className="bg-emerald-50 dark:bg-emerald-950/20 border-t border-emerald-150 dark:border-emerald-900/30 px-6 py-4">
                <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-semibold">✓ Test Execution Complete · Environment: Isolated Docker Container</p>
              </div>
            </div>
            
            {/* Proctoring Badges */}
            <div className="absolute -top-4 -right-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3 rounded-xl flex items-center gap-2 shadow-lg animate-pulse">
              <div className="w-2 h-2 bg-emerald-500 rounded-full" />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 font-mono">Webcam Proctoring Active</span>
            </div>
            <div className="absolute -bottom-4 -left-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3 rounded-xl shadow-lg">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tab Focus Tracker</p>
              <p className="text-sm font-extrabold text-emerald-650 dark:text-emerald-405 font-mono">0 Anomaly Events</p>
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
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mb-4">Secure & Streamlined coding evaluations</h2>
            <p className="text-base text-slate-500 dark:text-slate-400">A dedicated environment containing sandbox compilation, robust proctoring checks, and assessment grading.</p>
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
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-6 shrink-0 shadow-sm ${color}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-3">{title}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed flex-1">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ROLES TABS SECTION ── */}
      <section id="roles" className="py-24 bg-slate-50 dark:bg-[#090e1a] border-t border-slate-200/50 dark:border-slate-800/40">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12 max-w-2xl mx-auto">
            <span className="badge badge-accent text-xs font-extrabold mb-4">System Roles</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mb-4">Designed for Candidates & Admins</h2>
            <p className="text-base text-slate-500 dark:text-slate-400">Different interfaces tailored directly to test creation and code writing.</p>
          </div>

          {/* Tab Selection buttons */}
          <div className="flex justify-center mb-12">
            <div className="inline-flex p-1 bg-slate-200/50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800/80">
              <button
                onClick={() => setActiveTab('candidates')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === 'candidates' ? 'bg-white dark:bg-slate-800 shadow text-indigo-600 dark:text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
              >
                <Users className="w-4 h-4" /> Candidates (Students)
              </button>
              <button
                onClick={() => setActiveTab('admins')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === 'admins' ? 'bg-white dark:bg-slate-800 shadow text-indigo-600 dark:text-white' : 'text-slate-655 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
              >
                <Shield className="w-4 h-4" /> Administrators
              </button>
            </div>
          </div>

          {/* Tab content panel */}
          <div className="premium-card p-8 lg:p-12 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-indigo-500/5 to-violet-500/5 blur-3xl pointer-events-none" />
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="grid lg:grid-cols-12 gap-10 items-center text-left"
              >
                <div className="lg:col-span-7 space-y-6">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-350 text-xs font-bold border border-slate-200 dark:border-slate-800">
                    <span className={`w-1.5 h-1.5 rounded-full bg-gradient-to-r ${selectedTab.color}`} />
                    {selectedTab.badge}
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
                    {selectedTab.title}
                  </h3>
                  <p className="text-base text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                    {selectedTab.desc}
                  </p>
                  
                  <ul className="grid sm:grid-cols-2 gap-4">
                    {selectedTab.bullets.map((bullet, idx) => (
                      <li key={idx} className="flex gap-2.5 items-start">
                        <Check className="w-5 h-5 text-indigo-500 dark:text-indigo-400 shrink-0 mt-0.5" />
                        <span className="text-sm font-semibold text-slate-650 dark:text-slate-300">{bullet}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-4">
                    <Link to={selectedTab.link} className="btn-primary shadow-glow-primary">
                      {selectedTab.cta} <ArrowRight className="w-4 h-4 ml-1" />
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-5 flex justify-center">
                  <div className="w-full max-w-sm aspect-[4/3] rounded-2xl bg-gradient-to-tr from-slate-100 to-slate-200/50 dark:from-slate-900 dark:to-slate-950/80 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center relative overflow-hidden shadow-inner p-8 text-center">
                    <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${selectedTab.color} flex items-center justify-center text-white shadow-lg mb-4`}>
                      <TabIcon className="w-8 h-8" />
                    </div>
                    <h4 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-2">Secure Workspace Panel</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-[280px]">Protected endpoints employing JSON Web Tokens (JWT) and client role constraints.</p>
                    <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-[10px] text-slate-400 font-mono font-medium pt-3 border-t border-slate-200 dark:border-slate-800/80">
                      <span>VERIFY: OK</span>
                      <span className="text-emerald-500">SECURE ACCESS</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* ── SECURITY & PROCTORING SECTION ── */}
      <section id="security" className="py-24 bg-white dark:bg-slate-900/20 border-y border-slate-200/50 dark:border-slate-800/40">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -24 }} 
            whileInView={{ opacity: 1, x: 0 }} 
            viewport={{ once: true }}
            className="text-left"
          >
            <span className="badge badge-success text-xs font-extrabold mb-4 font-mono">Anti-Cheat Engine</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mb-6">Real-Time <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">AI Proctoring Suite</span></h2>
            <div className="space-y-4">
              {[
                { t: 'Multi-Sensor Focus Tracking', d: 'Processes browser tab shifts, focus state losses, and screen change events immediately.' },
                { t: 'Shortcuts & Input Intercepts', d: 'Blocks clipboard commands (Copy/Paste), context menu clicks, and inspect console keys (F12).' },
                { t: 'Webcam Facial Analysis', d: 'Leverages browser-side face tracking to detect gaze changes, multi-face presence, and face absence.' },
                { t: 'Real-time WebSocket Alerts', d: 'Streams anomaly reports instantly to the administrator dashboard using low-latency Socket.IO channels.' },
              ].map(({ t, d }) => (
                <div key={t} className="flex gap-4 p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center shrink-0 mt-0.5 text-indigo-650 dark:text-indigo-405">
                    <Eye className="w-4 h-4" />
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
            className="flex flex-col gap-6"
          >
            {/* Real-time Proctoring Terminal UI */}
            <div className="premium-card p-0 overflow-hidden shadow-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-left">
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
                <div className="flex gap-2">
                  <span className="w-3 h-3 rounded-full bg-red-400 animate-pulse" />
                  <span className="w-3 h-3 rounded-full bg-amber-400" />
                  <span className="w-3 h-3 rounded-full bg-emerald-400" />
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono font-medium flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-ping" />
                  LIVE CANDIDATE MONITOR
                </span>
                <span className="text-[10px] bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded font-bold font-mono">
                  Active Feed
                </span>
              </div>
              
              <div className="grid sm:grid-cols-2">
                {/* Visual Camera Mockup */}
                <div className="relative aspect-video bg-slate-950 flex items-center justify-center overflow-hidden border-r border-b sm:border-b-0 border-slate-200 dark:border-slate-800 min-h-[180px]">
                  {/* Grid overlay */}
                  <div className="absolute inset-0 bg-grid-pattern opacity-10" />
                  
                  {/* Face box tracking outline */}
                  <div className="absolute w-36 h-36 border-2 border-emerald-500 rounded-2xl flex flex-col justify-between p-2 text-[9px] text-emerald-400 font-mono">
                    <div className="flex justify-between">
                      <span>ID: #99012</span>
                      <span>99.2%</span>
                    </div>
                    <div className="text-center font-bold tracking-wider animate-pulse">FACE VERIFIED</div>
                  </div>

                  {/* Eye gaze lines vector mockup */}
                  <svg className="absolute inset-0 w-full h-full pointer-events-none" xmlns="http://www.w3.org/2000/svg">
                    <line x1="50%" y1="50%" x2="48%" y2="52%" stroke="#3b82f6" strokeWidth="2" strokeDasharray="3 3" />
                    <line x1="50%" y1="50%" x2="52%" y2="49%" stroke="#3b82f6" strokeWidth="2" strokeDasharray="3 3" />
                    <circle cx="48%" cy="52%" r="3" fill="#3b82f6" />
                    <circle cx="52%" cy="49%" r="3" fill="#3b82f6" />
                  </svg>
                  
                  {/* Text indicators */}
                  <div className="absolute top-2 left-2 flex items-center gap-1.5 text-[9px] font-bold text-red-500 bg-black/60 px-2 py-0.5 rounded backdrop-blur-sm">
                    <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                    CAM 01
                  </div>

                  <div className="absolute bottom-2 right-2 text-[9px] font-mono text-slate-350 bg-black/60 px-2 py-0.5 rounded backdrop-blur-sm">
                    Gaze: Focused
                  </div>

                  {/* SVG Silhouette representation of a candidate */}
                  <svg className="w-24 h-24 text-slate-700/80 dark:text-slate-800/80" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                  </svg>
                </div>

                {/* Event Logs Mockup */}
                <div className="p-4 flex flex-col justify-between bg-slate-50 dark:bg-slate-900/30">
                  <div className="space-y-2 max-h-[160px] overflow-hidden">
                    <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">PROCTORING EVENTS LOG</p>
                    <div className="space-y-1.5 font-mono text-[10px] leading-relaxed">
                      <div className="text-emerald-600 dark:text-emerald-450 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                        <span>19:22:04 [Webcam] Face detected</span>
                      </div>
                      <div className="text-emerald-600 dark:text-emerald-450 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                        <span>19:22:15 [Focus] Fullscreen active</span>
                      </div>
                      <div className="text-amber-600 dark:text-amber-450 flex items-center gap-1.5 animate-pulse">
                        <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                        <span>19:23:40 [Window] Tab switch flagged</span>
                      </div>
                      <div className="text-red-500 flex items-center gap-1.5 font-bold">
                        <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-ping" />
                        <span>19:24:12 [Shortcut] Copy-Paste Blocked</span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-200 dark:border-slate-800/80 pt-3 mt-4 flex items-center justify-between">
                    <div>
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">SUSPICION SCORE</p>
                      <p className="text-sm font-extrabold text-amber-600 dark:text-amber-450 font-mono">12% - LOW RISK</p>
                    </div>
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
                      OK
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Verification criteria list */}
            <div className="premium-card p-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-left">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <Shield className="w-4 h-4 text-indigo-650 dark:text-indigo-405" /> Active Anti-Cheat Rules
              </h4>
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                {[
                  { label: 'Tab Out Detection', val: 'Active' },
                  { label: 'Right-Click Blocker', val: 'Enforced' },
                  { label: 'Face Gaze Tracking', val: 'WebRTC' },
                  { label: 'Audio Levels Check', val: 'Threshold' },
                  { label: 'Copy/Paste Disable', val: 'Intercepted' },
                  { label: 'DevTools Access Block', val: 'Enabled' },
                ].map(({ label, val }) => (
                  <div key={label} className="flex justify-between items-center text-xs p-2 rounded-lg border border-slate-100 dark:border-slate-900/60 bg-slate-50/50 dark:bg-slate-950/30">
                    <span className="text-slate-500 dark:text-slate-400 font-semibold">{label}</span>
                    <span className="text-emerald-650 dark:text-emerald-405 font-bold font-mono text-[10px]">{val}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── TESTIMONIALS SECTION ── */}
      <section id="testimonials" className="py-24">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16 max-w-xl mx-auto">
            <span className="badge badge-accent text-xs font-extrabold mb-4">Reviews</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">Trusted by <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">Assessors</span></h2>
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
                <p className="text-sm text-slate-650 dark:text-slate-350 leading-relaxed mb-6 flex-1 italic">"{text}"</p>
                <div className="flex items-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-850">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-r from-indigo-650 to-violet-650 flex items-center justify-center text-white text-xs font-extrabold shadow-sm shrink-0">
                    {name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-slate-800 dark:text-slate-200 leading-none">{name}</p>
                    <p className="text-2xs font-semibold text-slate-400 mt-1">{role}</p>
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
            {FAQS.map(({ q, a }, i) => {
              const isOpen = openFaq === i;
              return (
                <motion.div 
                  key={i} 
                  initial={{ opacity: 0, y: 12 }} 
                  whileInView={{ opacity: 1, y: 0 }} 
                  viewport={{ once: true }} 
                  transition={{ delay: i * 0.05 }}
                  className={`premium-card p-0 overflow-hidden text-left transition-all duration-300 border ${isOpen ? 'border-indigo-500/40 dark:border-indigo-500/30 bg-indigo-50/5 dark:bg-indigo-950/5 shadow-glow-primary/5' : 'hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/50 dark:hover:bg-slate-900/10'}`}
                >
                  <button 
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    className="w-full flex items-center gap-4 px-6 py-5 text-left bg-transparent focus:outline-none"
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${isOpen ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400' : 'bg-slate-100 dark:bg-slate-900 text-slate-500'}`}>
                      <HelpCircle className="w-4.5 h-4.5" />
                    </div>
                    <span className={`font-bold text-sm sm:text-base flex-1 transition-colors ${isOpen ? 'text-indigo-650 dark:text-indigo-400' : 'text-slate-800 dark:text-slate-200'}`}>{q}</span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-300 shrink-0 ${isOpen ? 'rotate-180 text-indigo-600' : ''}`} />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="content"
                        initial="collapsed"
                        animate="open"
                        exit="collapsed"
                        variants={{
                          open: { opacity: 1, height: "auto" },
                          collapsed: { opacity: 0, height: 0 }
                        }}
                        transition={{ duration: 0.25, ease: [0.04, 0.62, 0.23, 0.98] }}
                        className="overflow-hidden"
                      >
                        <div className="px-6 pb-5 pl-[3.5rem] text-sm text-slate-500 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800/80 pt-4 bg-white/50 dark:bg-transparent">
                          {a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── CTA SECTION ── */}
      <section className="py-24 bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-750 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-grid-pattern pointer-events-none" />
        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white mb-4 tracking-tight leading-tight">
            Ready to Evaluate Candidate Coding Skills?
          </h2>
          <p className="text-indigo-100 text-base sm:text-lg mb-8 max-w-2xl mx-auto">Access the Monaco-editor code sandbox, configure assessments, monitor active sessions, and review grading scorecards.</p>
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
      <footer className="bg-slate-900 dark:bg-[#04060b] text-slate-400 dark:text-slate-500 py-16 border-t border-slate-200/50 dark:border-slate-800/40 relative z-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8 mb-12 text-left">
            <div>
              <div className="flex items-center gap-2.5 mb-6">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 flex items-center justify-center shadow-md">
                  <Shield className="w-5 h-5 text-white" />
                </div>
                <span className="text-white font-extrabold tracking-wider uppercase text-sm">SecureCode Platform</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed mb-6">
                Enterprise AI-Proctored Coding Assessment & Evaluation Platform. Secure Monaco code editor runtime sandbox environment.
              </p>
              {/* Social links */}
              <div className="flex gap-3">
                {[
                  { icon: GithubIcon, href: 'https://github.com' },
                  { icon: TwitterIcon, href: 'https://twitter.com' },
                  { icon: LinkedinIcon, href: 'https://linkedin.com' }
                ].map(({ icon: Icon, href }, idx) => (
                  <a
                    key={idx}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-indigo-600 text-slate-400 hover:text-white flex items-center justify-center transition-all duration-300 hover:-translate-y-0.5"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                ))}
              </div>
            </div>
            {[
              { 
                h: 'Platform', 
                links: [
                  { label: 'Features', href: '#features' }, 
                  { label: 'Roles', href: '#roles' }, 
                  { label: 'Security', href: '#security' }, 
                  { label: 'FAQ', href: '#faq' }
                ] 
              },
              { 
                h: 'Product', 
                links: [
                  { label: 'Try Playground', href: '/demo' }, 
                  { label: 'Candidate Login', href: '/login' }, 
                  { label: 'Admin Login', href: '/admin/login' }, 
                  { label: 'Registration', href: '/register' }
                ] 
              },
              { 
                h: 'Legal', 
                links: [
                  { label: 'Privacy Policy', href: '#' }, 
                  { label: 'Terms of Service', href: '#' }, 
                  { label: 'Cookie Policy', href: '#' }
                ] 
              },
            ].map(({ h, links }) => (
              <div key={h} className="md:pl-8">
                <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-6">{h}</h4>
                <ul className="space-y-3.5">
                  {links.map((l, idx) => (
                    <li key={idx}>
                      <a 
                        href={l.href} 
                        className="text-xs sm:text-sm text-slate-400 hover:text-white transition-all duration-250 flex items-center gap-1 hover:translate-x-1.5 transform"
                      >
                        {l.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          
          <div className="border-t border-slate-800 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs sm:text-sm text-slate-400">© 2026 SecureCode. All rights reserved.</p>
            <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-400">
              <Globe className="w-4 h-4 text-slate-500" />
              <span>securecode.com</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
