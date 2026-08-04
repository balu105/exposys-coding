import { Outlet, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout, selectCurrentUser } from '../redux/authSlice';
import { authAPI } from '../services/api';
import { Shield, LogOut, Code2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function MinimalLayout() {
  const dispatch  = useDispatch();
  const navigate  = useNavigate();
  const user      = useSelector(selectCurrentUser);

  const handleLogout = async () => {
    try { await authAPI.logout(); } catch { /* fire-and-forget */ }
    dispatch(logout());
    toast.success('Logged out');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070b14] flex flex-col">
      {/* Slim top bar */}
      <header className="h-14 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-6">
          <Link to="/my-tests" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-violet flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-slate-800 dark:text-slate-100 text-sm"><span className="text-primary-600">SecureCode</span></span>
          </Link>
          <div className="flex items-center gap-4 border-l border-slate-200 dark:border-slate-800 pl-4">
            <Link to="/my-tests" className="text-xs font-bold text-slate-650 dark:text-slate-300 hover:text-primary-600 transition-colors">My Tests</Link>
            <Link to="/results" className="text-xs font-bold text-slate-650 dark:text-slate-300 hover:text-primary-600 transition-colors">My Results</Link>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-blue-violet flex items-center justify-center">
              <span className="text-white text-xs font-bold">{user?.full_name?.charAt(0) || 'C'}</span>
            </div>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{user?.full_name || 'Candidate'}</span>
          </div>
          <button onClick={handleLogout}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-300 hover:text-red-600 transition-colors px-3 py-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">
        <Outlet />
      </main>
    </div>
  );
}
