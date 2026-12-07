import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Atom } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requireAdmin = false,
}) => {
  const { user, profile, loading, isAdmin, isMember } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-600">
        <Atom className="w-8 h-8 text-cyan-600 animate-spin" />
        <p className="text-sm font-mono uppercase tracking-wider">Verifying MNEC Credentials...</p>
      </div>
    );
  }

  if (!user || !profile || !isMember) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};
