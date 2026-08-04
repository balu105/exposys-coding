import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout, selectCurrentUser, selectCurrentTenantType } from '../redux/authSlice';
import { toggleSidebar, selectSidebarOpen } from '../redux/uiSlice';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
  LayoutDashboard, BookOpen, ClipboardList,
  Users, Monitor, BarChart3, Settings, LogOut,
  Menu, X, Shield, Bell, AlertTriangle, Code2
} from 'lucide-react';

const navGroups = [
  {
    label: 'Overview',
    items: [
      { to: '/admin/dashboard',   icon: LayoutDashboard, label: 'Dashboard'    },
      { to: '/admin/reports',     icon: BarChart3,        label: 'Reports'      },
    ]
  },
  {
    label: 'Content',
    items: [
      { to: '/admin/questions/coding', icon: Code2,            label: 'Coding Bank'   },
      { to: '/admin/questions/mcq',    icon: BookOpen,         label: 'MCQ Bank'      },
      { to: '/admin/tests',       icon: ClipboardList,    label: 'Tests'         },
    ]
  },
  {
    label: 'People',
    items: [
      { to: '/admin/candidates',  icon: Users,            label: 'Candidates'    },
      { to: '/admin/monitor/live',icon: Monitor,          label: 'Live Monitor', badge: 'LIVE' },
    ]
  },
  {
    label: 'System',
    items: [
      { to: '/admin/settings',    icon: Settings,         label: 'Settings'      },
    ]
  },
];

export default function AdminLayout() {
  const dispatch    = useDispatch();
  const navigate    = useNavigate();
  const location    = useLocation();
  const user        = useSelector(selectCurrentUser);
  const sidebarOpen = useSelector(selectSidebarOpen);

  const handleLogout = async () => {
    try { await authAPI.logout(); } catch { /* fire-and-forget */ }
    dispatch(logout());
    toast.success('Admin logged out');
    navigate('/admin/login');
  };

  const activeNavGroups = navGroups;

  return (
    <div className="flex h-screen app-shell overflow-hidden">
      {/* Sidebar */}
      <aside className={`
        flex flex-col bg-white/95 backdrop-blur border-r border-slate-200 shadow-card shrink-0
        transition-all duration-300 ease-in-out
        ${sidebarOpen ? 'w-64' : 'w-16'}
      `}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-100">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shrink-0 shadow-sm">
            <Shield className="w-5 h-5 text-white" />
          </div>
          {sidebarOpen && (
            <div>
              <p className="text-xs font-extrabold text-slate-900 leading-none tracking-wide">SECURECODE</p>
              <p className="text-[10px] font-semibold text-slate-500 mt-0.5">Admin Console</p>
            </div>
          )}
        </div>

        {/* Nav Groups */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-4">
          {activeNavGroups.map((group) => (
            <div key={group.label}>
              {sidebarOpen && (
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-1">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map(({ to, icon: Icon, label, badge }) => {
                  const active = to.includes('?')
                    ? (location.pathname === to.split('?')[0] && new URLSearchParams(location.search).get('tab') === new URLSearchParams(to.split('?')[1]).get('tab'))
                    : (location.pathname.startsWith(to) && !to.includes('?'));
                  return (
                    <Link key={to} to={to}
                      className={`sidebar-item ${active ? 'active' : ''}`}
                      title={!sidebarOpen ? label : undefined}
                    >
                      <Icon className="w-5 h-5 shrink-0" />
                      {sidebarOpen && (
                        <span className="flex-1">{label}</span>
                      )}
                      {sidebarOpen && badge && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 bg-red-500 text-white rounded-full animate-pulse">
                          {badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Admin info + logout */}
        <div className="p-3 border-t border-slate-100 space-y-1">
          {sidebarOpen && (
            <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-lg mb-2 border border-slate-100">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center">
                <span className="text-white text-xs font-bold">
                  {user?.full_name?.charAt(0) || 'A'}
                </span>
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-semibold text-slate-700 truncate">{user?.full_name}</p>
                <p className="text-[10px] text-slate-400 capitalize">{user?.role?.replace('_', ' ')}</p>
              </div>
            </div>
          )}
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
        <header className="h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 flex items-center justify-between px-6 shrink-0 shadow-sm">
          <div className="flex items-center gap-4">
            <button onClick={() => dispatch(toggleSidebar())}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div>
              <h1 className="text-sm font-extrabold text-slate-900">
                {activeNavGroups.flatMap(g => g.items).find(i => location.pathname.startsWith(i.to))?.label || 'Admin'}
              </h1>
              <p className="text-xs font-semibold text-slate-500">Assessment operations</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/admin/monitor/live"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-600 text-xs font-bold hover:bg-red-100 transition-colors"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Live Monitor</span>
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
            </Link>
            <button className="relative p-2 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
