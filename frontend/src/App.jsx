import { Navigate, Outlet, Route, Routes, Link, useLocation } from 'react-router-dom';
import { useAuth } from './context.jsx';
import { Avatar, Icon, Logo, Spinner, ThemeToggle } from './ui.jsx';
import Auth from './pages/Auth.jsx';
import StudentDash from './pages/StudentDash.jsx';
import ProfDash from './pages/ProfDash.jsx';
import Course from './pages/Course.jsx';
import Assignment from './pages/Assignment.jsx';

const homeOf = (u) => (u.role === 'PROFESSOR' ? '/professor' : '/student');

function Shell() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
          <Link to={homeOf(user)} aria-label="Dashboard"><Logo /></Link>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-2 sm:flex">
              <Avatar name={user.name} size={32} />
              <span className="text-sm leading-tight"><b className="block">{user.name}</b><span className="text-xs text-muted">{user.role === 'PROFESSOR' ? 'Professor' : 'Student'}</span></span>
            </span>
            <ThemeToggle />
            <button className="btn-ghost !px-2.5" onClick={logout} aria-label="Log out"><Icon n="out" /></button>
          </div>
        </div>
      </header>
      <Outlet />
    </>
  );
}
function Guard({ role }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <div className="grid min-h-screen place-items-center text-brand"><Spinner s={32} /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (role && user.role !== role) return <Navigate to={homeOf(user)} replace />;
  return <Shell />;
}
export default function App() {
  const { user, ready } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={ready && user ? <Navigate to={homeOf(user)} replace /> : <Auth />} />
      <Route element={<Guard role="STUDENT" />}><Route path="/student" element={<StudentDash />} /></Route>
      <Route element={<Guard role="PROFESSOR" />}><Route path="/professor" element={<ProfDash />} /></Route>
      <Route element={<Guard />}>
        <Route path="/courses/:id" element={<Course />} />
        <Route path="/assignments/:id" element={<Assignment />} />
      </Route>
      <Route path="*" element={<Navigate to={ready && user ? homeOf(user) : '/login'} replace />} />
    </Routes>
  );
}
