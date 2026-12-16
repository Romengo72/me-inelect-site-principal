// src/components/ProtectedRoute.tsx
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface Props {
  children: React.ReactNode;
  requireStaff?: boolean;
}

export default function ProtectedRoute({ children, requireStaff = false }: Props) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // ⭐ Attendre la fin du chargement de l'authentification
  if (loading) {
    return <div className="text-center text-white py-20">Chargement...</div>;
  }

  // ⭐ Non connecté → page de login
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  // ⭐ Staff requis mais utilisateur non staff → accueil
  if (requireStaff && !user.is_staff) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}