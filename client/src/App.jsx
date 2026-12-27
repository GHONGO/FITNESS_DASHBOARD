import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import DashboardUser from './pages/DashboardUser.jsx';
import DashboardInstructor from './pages/DashboardInstructor.jsx';
import DashboardAdmin from './pages/DashboardAdmin.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ChangePassword from './pages/ChangePassword.jsx';
import { useAuth } from './hooks/useAuth.js';

export default function App() {
  const { user, logout } = useAuth();

  const navLinkClass = ({ isActive }) => `nav-link ${isActive ? 'nav-link--active' : ''}`;

  return (
    <div className="app-shell">
      <header className="app-header">
        <nav className="primary-nav">
          <NavLink to="/" className={navLinkClass}>
            User
          </NavLink>
          <NavLink to="/instructor" className={navLinkClass}>
            Instructor
          </NavLink>
          <NavLink to="/admin" className={navLinkClass}>
            Admin
          </NavLink>
        </nav>
        <div className="account-section">
          {user ? (
            <>
              <span className="account-chip">
                {user.name} · {user.role}
              </span>
              <button type="button" className="btn btn--ghost" onClick={logout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={({ isActive }) => `btn btn--ghost ${isActive ? 'btn--active' : ''}`}>
                Login
              </NavLink>
              <NavLink to="/register" className={({ isActive }) => `btn btn--primary ${isActive ? 'btn--active' : ''}`}>
                Register
              </NavLink>
            </>
          )}
        </div>
      </header>

      <main className="page-content">
        <Routes>
          <Route
            path="/login"
            element={user ? <Navigate to="/" replace /> : <Login />}
          />
          <Route
            path="/register"
            element={user ? <Navigate to="/" replace /> : <Register />}
          />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardUser />
              </ProtectedRoute>
            }
          />
          <Route
            path="/instructor"
            element={
              <ProtectedRoute roles={['instructor', 'admin']}>
                <DashboardInstructor />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin']}>
                <DashboardAdmin />
              </ProtectedRoute>
            }
          />
          <Route
            path="/change-password"
            element={
              <ProtectedRoute allowPasswordChange>
                <ChangePassword />
              </ProtectedRoute>
            }
          />
          <Route
            path="*"
            element={<Navigate to={user ? '/' : '/login'} replace />}
          />
        </Routes>
      </main>
    </div>
  );
}


