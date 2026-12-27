import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

export default function ProtectedRoute({ roles = [], allowPasswordChange = false, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="loader-panel">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles.length > 0 && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  if (user.mustChangePassword && !allowPasswordChange) {
    return <Navigate to="/change-password" replace />;
  }

  if (!user.mustChangePassword && allowPasswordChange) {
    return <Navigate to="/" replace />;
  }

  return children;
}

