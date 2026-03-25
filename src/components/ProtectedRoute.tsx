import { Navigate } from 'react-router-dom';
import { useAdminAuth, UserRole } from '@/contexts/AdminAuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: UserRole[];
}

const ProtectedRoute = ({ children, allowedRoles }: ProtectedRouteProps) => {
  const { isAuthenticated, currentUser } = useAdminAuth();

  if (!isAuthenticated || !currentUser) {
    return <Navigate to="/" replace />;
  }

  if (!allowedRoles.includes(currentUser.role)) {
    // Redirect to appropriate page based on actual role
    if (currentUser.role === 'admin') {
      return <Navigate to="/admin-dashboard" replace />;
    }
    if (currentUser.role === 'organizer') {
      return <Navigate to="/organizer-dashboard" replace />;
    }
    if (currentUser.role === 'reviewer') {
      return <Navigate to="/reviewer-dashboard" replace />;
    }
    return <Navigate to="/home" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
