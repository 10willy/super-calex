import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import type { User, LoginResponse } from '@shared/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for stored token on app load with enhanced error handling
    try {
      const storedToken = localStorage.getItem('auth_token');
      const storedUser = localStorage.getItem('auth_user');

      if (storedToken && storedUser) {
        try {
          const parsedUser = JSON.parse(storedUser);

          // Validate user object structure
          if (parsedUser && typeof parsedUser === 'object' && parsedUser.id && parsedUser.email) {
            setToken(storedToken);
            setUser(parsedUser);
            console.log('✅ Auth restored from localStorage');
          } else {
            throw new Error('Invalid user data structure');
          }
        } catch (parseError) {
          console.warn('⚠️ Error parsing stored user data, clearing auth:', parseError);
          localStorage.removeItem('auth_token');
          localStorage.removeItem('auth_user');
        }
      }
    } catch (error) {
      console.error('🚨 Critical error in auth initialization:', error);
      // Clear potentially corrupted auth data
      try {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
      } catch (clearError) {
        console.error('Failed to clear auth data:', clearError);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    let controller: AbortController | null = null;
    let timeoutId: NodeJS.Timeout | null = null;

    try {
      // Validate inputs
      if (!email || !password) {
        throw new Error('Email et mot de passe requis');
      }

      setIsLoading(true);

      // Create abort controller with proper cleanup
      controller = new AbortController();

      // Set timeout with proper error message
      timeoutId = setTimeout(() => {
        if (controller && !controller.signal.aborted) {
          controller.abort();
        }
      }, 30000); // 30 seconds timeout

      console.log('🔐 Attempting login for:', email);

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: email.trim(), password }),
        signal: controller.signal,
      });

      // Clear timeout on successful response
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }

      // Read response only once and handle different content types
      let data;
      try {
        // Check content type before parsing
        const contentType = response.headers.get('content-type');
        console.log('Response Content-Type:', contentType);

        if (contentType && contentType.includes('application/json')) {
          data = await response.json();
          console.log('Parsed JSON response:', data);
        } else {
          const responseText = await response.text();
          console.log('Raw response text:', responseText);

          if (!responseText) {
            throw new Error(`HTTP ${response.status}: Empty response`);
          }

          // Try to parse as JSON if it looks like JSON
          if (responseText.trim().startsWith('{') || responseText.trim().startsWith('[')) {
            data = JSON.parse(responseText);
          } else {
            throw new Error(`HTTP ${response.status}: Invalid response format - ${responseText}`);
          }
        }
      } catch (jsonError) {
        console.error('JSON parsing error:', jsonError);
        console.error('Response status:', response.status);
        console.error('Response headers:', Object.fromEntries(response.headers.entries()));

        // If JSON parsing fails, provide more specific error
        if (response.status === 401) {
          throw new Error('HTTP 401: Authentication failed - Invalid credentials');
        } else if (response.status === 500) {
          throw new Error('HTTP 500: Server error - Please try again later');
        } else {
          throw new Error(`HTTP ${response.status}: Server returned invalid response format`);
        }
      }

      if (!response.ok) {
        // Use the parsed data for error message
        const errorMessage = data?.error || data?.message || 'Authentication failed';
        throw new Error(`HTTP ${response.status}: ${errorMessage}`);
      }

      if (data.success) {
        const loginData: LoginResponse = data.data;

        // Validate response structure
        if (!loginData?.user || !loginData?.token) {
          throw new Error('Invalid login response structure');
        }

        // Validate user object
        if (!loginData.user.id || !loginData.user.email || !loginData.user.role) {
          throw new Error('Invalid user data in login response');
        }

        setUser(loginData.user);
        setToken(loginData.token);

        // Store in localStorage with error handling
        try {
          localStorage.setItem('auth_token', loginData.token);
          localStorage.setItem('auth_user', JSON.stringify(loginData.user));
        } catch (storageError) {
          console.warn('⚠️ Failed to store auth data in localStorage:', storageError);
          // Continue anyway, as session storage is still available
        }

        console.log('✅ Login successful for:', loginData.user.email);

        // Role-based redirection will be handled by the component using this hook
        return true;
      } else {
        console.error('❌ Login failed:', data.error);
        throw new Error(data.error || 'Authentication failed');
      }
    } catch (error: any) {
      // Clear timeout on error
      if (timeoutId) {
        clearTimeout(timeoutId);
      }

      // Better error handling
      if (error.name === 'AbortError') {
        console.error('🕐 Request timeout - please check your connection and try again');
        throw new Error('Request timeout - please try again');
      } else if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
        console.error('🌐 Network error - please check your connection');
        throw new Error('Network error - please check your connection');
      } else {
        console.error('🚨 Login error:', error.message);
        throw error;
      }
    } finally {
      setIsLoading(false);

      // Cleanup
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    }
  };

  const logout = useCallback(() => {
    const currentToken = token; // Capture current token before clearing state

    setUser(null);
    setToken(null);
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');

    // Call logout endpoint if we have a valid token
    if (currentToken) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${currentToken}`,
          'Content-Type': 'application/json',
        },
      }).catch((error) => {
        console.log('Logout endpoint call failed (non-critical):', error);
      });
    }
  }, [token]);

  const isAuthenticated = !!user && !!token;

  const value: AuthContextType = {
    user,
    token,
    login,
    logout,
    isLoading,
    isAuthenticated,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Higher-order component for protecting routes
export const withAuth = <P extends object>(
  Component: React.ComponentType<P>,
  allowedRoles?: string[]
) => {
  return (props: P) => {
    const { user, isAuthenticated, isLoading } = useAuth();

    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      );
    }

    if (!isAuthenticated) {
      return <LoginPage />;
    }

    if (allowedRoles && user && !allowedRoles.includes(user.role)) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-red-600 mb-2">Accès refusé</h1>
            <p className="text-gray-600">Vous n'avez pas les permissions nécessaires pour accéder à cette page.</p>
          </div>
        </div>
      );
    }

    return <Component {...props} />;
  };
};

// Placeholder login component (will be replaced with proper component)
const LoginPage = () => {
  return <div>Login component loading...</div>;
};
