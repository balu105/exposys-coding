import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectIsAuth, selectCurrentRole } from './redux/authSlice';

// Layouts
import PublicLayout    from './layouts/PublicLayout';
import MinimalLayout   from './layouts/MinimalLayout';   // ← slim topbar for candidates
import TestLayout      from './layouts/TestLayout';
import AdminLayout     from './layouts/AdminLayout';

// Common Alert UI States
import OfflineAlert       from './components/common/OfflineAlert';
import SlowNetworkNotice  from './components/common/SlowNetworkNotice';
import SessionExpiredModal from './components/common/SessionExpiredModal';
import PermissionDenied    from './components/common/PermissionDenied';

// ── Public pages ─────────────────────────────────────────────
import LandingPage     from './pages/landing/LandingPage';
import LoginPage       from './pages/auth/LoginPage';
import RegisterPage    from './pages/auth/RegisterPage';
import ForgotPassword  from './pages/auth/ForgotPassword';
import ResetPassword   from './pages/auth/ResetPassword';
import AdminLoginPage  from './pages/auth/AdminLoginPage';
import DemoIDE         from './pages/demo/DemoIDE';       // public preview

// ── Candidate pages (require login) ──────────────────────────
import TestList        from './pages/candidate/TestList'; // test picker after login
import TestEnvironment from './pages/test/TestEnvironment';
import ScoreScreen     from './pages/test/ScoreScreen';
import ResultsPage     from './pages/candidate/Results';

// ── Admin pages (require admin login) ────────────────────────
import AdminDashboard  from './pages/admin/Dashboard';
import CodingQuestionBank from './pages/admin/CodingQuestionBank';
import MCQQuestionBank    from './pages/admin/MCQQuestionBank';
import CodingQuestionForm from './pages/admin/CodingQuestionForm';
import MCQQuestionForm    from './pages/admin/MCQQuestionForm';
import TestManagement  from './pages/admin/TestManagement';
import CreateTest      from './pages/admin/CreateTest';
import CandidatesList  from './pages/admin/CandidatesList';
import LiveMonitor     from './pages/admin/LiveMonitor';
import ReportsPage     from './pages/admin/Reports';
import SettingsPage    from './pages/admin/Settings';

// ── Route guards ─────────────────────────────────────────────

// Redirect logged-in users away from public pages
const PublicRoute = ({ children }) => {
  const isAuth = useSelector(selectIsAuth);
  const role   = useSelector(selectCurrentRole);
  if (isAuth) {
    const isAdmin = ['admin', 'super_admin', 'recruiter'].includes(role);
    return <Navigate to={isAdmin ? '/admin/dashboard' : '/my-tests'} replace />;
  }
  return children;
};

// Protect candidate routes — admin visiting these goes to admin dashboard
const CandidateRoute = ({ children }) => {
  const isAuth = useSelector(selectIsAuth);
  const role   = useSelector(selectCurrentRole);
  if (!isAuth) return <Navigate to="/login" replace />;
  if (['admin', 'super_admin', 'recruiter'].includes(role)) return <Navigate to="/admin/dashboard" replace />;
  return children;
};

// Protect admin routes — candidates visiting these get PermissionDenied
const AdminRoute = ({ children }) => {
  const isAuth = useSelector(selectIsAuth);
  const role   = useSelector(selectCurrentRole);
  if (!isAuth) return <Navigate to="/admin/login" replace />;
  if (!['admin', 'super_admin', 'recruiter'].includes(role)) return <PermissionDenied />;
  return children;
};

export default function App() {
  return (
    <>
      <OfflineAlert />
      <SlowNetworkNotice />
      <SessionExpiredModal />
      <BrowserRouter>
      <Routes>

        {/* ── Public (landing, auth, demo) ─────────────────── */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/demo" element={<DemoIDE />} />
          <Route path="/login"    element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password"  element={<ResetPassword />} />
          {/* Admin login — isolated from candidate login */}
          <Route path="/admin/login" element={<PublicRoute><AdminLoginPage /></PublicRoute>} />
          <Route path="/admin/exposys-secure-panel" element={<Navigate to="/admin/login" replace />} />
        </Route>

        {/* ── Candidate: test picker + results (slim topbar) ── */}
        <Route element={<CandidateRoute><MinimalLayout /></CandidateRoute>}>
          <Route path="/my-tests" element={<TestList />} />
          <Route path="/results"  element={<ResultsPage />} />
        </Route>

        {/* ── Candidate: coding environment (fullscreen) ────── */}
        <Route path="/test/:testId"
          element={<CandidateRoute><TestLayout><TestEnvironment /></TestLayout></CandidateRoute>}
        />

        {/* ── Candidate: score screen (fullscreen, no nav) ──── */}
        <Route path="/test/:testId/score"
          element={<CandidateRoute><ScoreScreen /></CandidateRoute>}
        />

        {/* ── Admin: fully isolated panel ───────────────────── */}
        <Route element={<AdminRoute><AdminLayout /></AdminRoute>}>
          <Route path="/admin/dashboard"         element={<AdminDashboard />} />
          <Route path="/admin/questions/coding"     element={<CodingQuestionBank />} />
          <Route path="/admin/questions/coding/new" element={<CodingQuestionForm />} />
          <Route path="/admin/questions/coding/:id" element={<CodingQuestionForm />} />
          <Route path="/admin/questions/mcq"        element={<MCQQuestionBank />} />
          <Route path="/admin/questions/mcq/new"    element={<MCQQuestionForm />} />
          <Route path="/admin/questions/mcq/:id"    element={<MCQQuestionForm />} />
          <Route path="/admin/questions"            element={<Navigate to="/admin/questions/coding" replace />} />
          <Route path="/admin/tests"             element={<TestManagement />} />
          <Route path="/admin/tests/create"      element={<CreateTest />} />
          <Route path="/admin/candidates"        element={<CandidatesList />} />
          <Route path="/admin/monitor/:testId"   element={<LiveMonitor />} />
          <Route path="/admin/reports"           element={<ReportsPage />} />
          <Route path="/admin/settings"          element={<SettingsPage />} />
        </Route>

        {/* ── 404 ───────────────────────────────────────────── */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </BrowserRouter>
    </>
  );
}
