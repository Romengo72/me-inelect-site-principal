// src/components/ProtectedRoute.tsx
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface Props {
  children: React.ReactNode;
  requireStaff?: boolean;
  requireEmployee?: boolean;
}

export default function ProtectedRoute({
  children,
  requireStaff = false,
  requireEmployee = false,
}: Props) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="text-center text-white py-20">Chargement...</div>;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  // Employé (agent OU gestionnaire) requis
  if (requireEmployee && !(user.is_staff || user.is_employee || user.role === 'agent')) {
    return <Navigate to="/" replace />;
  }

  if (requireStaff && !user.is_staff) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}