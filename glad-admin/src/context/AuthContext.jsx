import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as authApi from '../api/auth.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const navigate = useNavigate();

  const login = async (email, password) => {
    const { user: loggedIn } = await authApi.login(email, password);
    setUser(loggedIn);
    setAuthError(null);
  };

  const logout = useCallback(async () => {
    setUser(null);
    try {
      await authApi.logout();
    } catch (error) {
      if (error.status !== 401) {
        console.error('Could not revoke the admin session on the server:', error);
        throw error;
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    authApi.getCurrentAdmin()
      .then(({ user: currentUser }) => {
        if (active) setUser(currentUser);
      })
      .catch((error) => {
        if (active && error.status !== 401) setAuthError(error);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    const handleUnauthorized = () => {
      setUser(null);
      navigate('/login', { replace: true });
    };
    window.addEventListener('admin:unauthorized', handleUnauthorized);
    return () => {
      active = false;
      window.removeEventListener('admin:unauthorized', handleUnauthorized);
    };
  }, [navigate]);

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      authError,
      login,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
