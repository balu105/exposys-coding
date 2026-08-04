import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout, selectCurrentUser } from '../redux/authSlice';
import { toggleSidebar, selectSidebarOpen } from '../redux/uiSlice';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
  LayoutDashboard, ClipboardList, BarChart3, Bell,
  LogOut, Menu, X, ChevronDown, User, Shield
} from 'lucide-react';
import { useState } from 'react';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/my-tests',  icon: ClipboardList,   label: 'My Tests'  },
  { to: '/results',   icon: BarChart3,        label: 'Results'   },
];

export default function CandidateLayout() {
  const dispatch   = useDispatch();
  const navigate   = useNavigate();
  const location   = useLocation();
  const user       = useSelector(selectCurrentUser);
  const sidebarOpen= useSelector(selectSidebarOpen);
  const [profileOpen, setProfileOpen] = useState(false);

  const handleLogout = async () => {
    try { await authAPI.logout(); } catch { /* fire-and-forget */ }
    dispatch(logout());
    toast.success('Logged out successfully');
    navigate('/login');
  };

  return (
    <div className="flex h-screen bg-surface-50 overflow-hidden">
      {/* Sidebar */}
      <aside className={`
        flex flex-col bg-white border-r border-slate-200 shadow-card
        transition-all duration-300 ease-in-out shrink-0
        ${sidebarOpen ? 'w-64' : 'w-16'}
      `}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-100">
          <div className="w-9 h-9 rounded-xl bg-blue-violet flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5 text-white" />
          </div>
          {sidebarOpen && (
            <div className="overflow-hidden">
              <p className="text-xs font-bold text-primary-700 leading-none">SECURECODE</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Platform</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label }) => {
            const active = location.pathname === to;
            return (
              <Link key={to} to={to}
                className={`sidebar-item ${active ? 'active' : ''}`}
                title={!sidebarOpen ? label : undefined}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {sidebarOpen && <span>{label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="p-3 border-t border-slate-100">
          <button onClick={handleLogout}
            className="sidebar-item text-red-500 hover:bg-red-50 hover:text-red-600 w-full"
            title={!sidebarOpen ? 'Logout' : undefined}
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 shadow-sm">
          <button onClick={() => dispatch(toggleSidebar())}
            className="p-2 rounded-lg hover:bg-surface-100 text-slate-500 transition-colors"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="flex items-center gap-3">
            <button className="relative p-2 rounded-lg hover:bg-surface-100 text-slate-500 transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary-500 rounded-full"></span>
            </button>

            <div className="relative">
              <button onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl hover:bg-surface-100 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-blue-violet flex items-center justify-center">
                  <span className="text-white text-xs font-bold">
                    {user?.full_name?.charAt(0) || 'C'}
                  </span>
                </div>
                <div className="text-left hidden sm:block">
                  <p className="text-sm font-semibold text-slate-800 leading-none">{user?.full_name || 'Candidate'}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{user?.email || ''}</p>
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-12 w-48 glass-card py-2 z-50 animate-fade-up">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-xs text-slate-500">Signed in as</p>
                    <p className="text-sm font-semibold text-slate-800 truncate">{user?.email}</p>
                  </div>
                  <button className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-slate-700 hover:bg-surface-100">
                    <User className="w-4 h-4" /> Profile
                  </button>
                  <button onClick={handleLogout}
                    className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="w-4 h-4" /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
