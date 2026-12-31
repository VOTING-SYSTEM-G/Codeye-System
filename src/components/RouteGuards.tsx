import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface RouteGuardProps {
  children: ReactNode;
}

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
      <div className="flex items-center gap-3 text-sm font-medium text-slate-600 dark:text-slate-300">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#0B6B2E] border-t-transparent dark:border-emerald-400" />
        <span>Verifying session</span>
      </div>
    </div>
  );
}

/**
 * Strict Admin Route Guard:
 * Unauthenticated visitors go to /login; students go strictly to /student/dashboard.
 */
export function AdminRoute({ children }: RouteGuardProps) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/student/dashboard" replace />;

  return <>{children}</>;
}

/**
 * Strict Student Route Guard:
 * Unauthenticated visitors go to /login; admins go strictly to /admin/dashboard.
 */
export function StudentRoute({ children }: RouteGuardProps) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'student') return <Navigate to="/admin/dashboard" replace />;

  return <>{children}</>;
}
