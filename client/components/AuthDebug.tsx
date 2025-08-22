import React from 'react';
import { useAuth } from '@/lib/auth';

const AuthDebug: React.FC = () => {
  const { user, token, login, logout, isAuthenticated, isLoading } = useAuth();

  const handleQuickLogin = async () => {
    try {
      console.log('🔐 Attempting quick login...');
      const success = await login('admin@calexoptic.com', 'Admin@2024!');
      if (success) {
        console.log('✅ Quick login successful');
      } else {
        console.log('❌ Quick login failed');
      }
    } catch (error) {
      console.error('❌ Quick login error:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="fixed top-4 right-4 bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded z-50">
        <strong className="font-bold">Auth Debug:</strong>
        <span className="block sm:inline"> Loading...</span>
      </div>
    );
  }

  return (
    <div className="fixed top-4 right-4 bg-white border border-gray-300 shadow-lg px-4 py-3 rounded z-50 max-w-sm">
      <div className="text-sm">
        <strong className="font-bold text-gray-800">Auth Debug:</strong>
        <div className="mt-2 space-y-1">
          <div>
            <span className="font-medium">Status:</span>{' '}
            <span className={isAuthenticated ? 'text-green-600' : 'text-red-600'}>
              {isAuthenticated ? 'Authenticated' : 'Not Authenticated'}
            </span>
          </div>
          <div>
            <span className="font-medium">User:</span>{' '}
            {user ? `${user.firstName} ${user.lastName} (${user.role})` : 'None'}
          </div>
          <div>
            <span className="font-medium">Token:</span>{' '}
            {token ? `${token.substring(0, 20)}...` : 'None'}
          </div>
          <div className="mt-3 space-x-2">
            {!isAuthenticated && (
              <button
                onClick={handleQuickLogin}
                className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-1 px-2 rounded text-xs"
              >
                Quick Login (Admin)
              </button>
            )}
            {isAuthenticated && (
              <button
                onClick={logout}
                className="bg-red-500 hover:bg-red-700 text-white font-bold py-1 px-2 rounded text-xs"
              >
                Logout
              </button>
            )}
          </div>
          <div className="mt-2 text-xs bg-orange-100 text-orange-800 p-2 rounded">
            ⚠️ Mode Démo - Base de données non connectée
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthDebug;
