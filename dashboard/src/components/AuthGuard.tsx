import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface AuthGuardProps {
  children: React.ReactNode;
  requiredRole?: 'hospital' | 'admin';
  redirectTo?: string;
}

const AuthGuard = ({ children, requiredRole, redirectTo = '/login' }: AuthGuardProps) => {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-red-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to={redirectTo} replace />;

  if (requiredRole && role !== requiredRole) {
    // Hospital trying to access admin routes or vice versa
    if (role === 'admin') return <Navigate to="/admin/dashboard" replace />;
    if (role === 'hospital') return <Navigate to="/dashboard" replace />;
    return <Navigate to={redirectTo} replace />;
  }

  return <>{children}</>;
};

export default AuthGuard;
