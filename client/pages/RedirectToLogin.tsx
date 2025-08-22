import { useEffect } from 'react';
import { useAuth } from '@/lib/auth';

export default function RedirectToLogin() {
  const { logout } = useAuth();

  useEffect(() => {
    // Logout and redirect to login page
    logout();
    window.location.href = '/login';
  }, [logout]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-slate-600">Redirection vers la page de connexion...</p>
      </div>
    </div>
  );
}
