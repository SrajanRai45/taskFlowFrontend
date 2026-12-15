import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { isTokenExpired } from '../../lib/jwt';
import { useAuthStore } from '../auth/store';

export function AuthGuard() {
  const location = useLocation();
  const token = useAuthStore((s) => s.token);
  const logout = useAuthStore((s) => s.logout);

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (isTokenExpired(token)) {
    logout();
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
