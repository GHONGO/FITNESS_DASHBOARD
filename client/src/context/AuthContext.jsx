import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearAuthToken, loadAuthToken, setAuthToken } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const fetchMe = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setAuthError(null);
    } catch (error) {
      clearAuthToken();
      setUser(null);
      setAuthError(error?.response?.data?.error || 'Authentication required');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = loadAuthToken();
    if (token) {
      fetchMe();
    } else {
      setLoading(false);
    }
  }, []);

  const login = async ({ email, password }) => {
    setAuthError(null);
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setAuthToken(data.token);
      await fetchMe();
      return data;
    } catch (error) {
      setAuthError(error?.response?.data?.error || 'Login failed');
      setLoading(false);
      throw error;
    }
  };

  const register = async ({ name, email, password }) => {
    setAuthError(null);
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', { name, email, password });
      setAuthToken(data.token);
      await fetchMe();
      return data;
    } catch (error) {
      setAuthError(error?.response?.data?.error || 'Registration failed');
      setLoading(false);
      throw error;
    }
  };

  const logout = () => {
    clearAuthToken();
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      loading,
      authError,
      login,
      register,
      logout,
      refreshUser: fetchMe,
    }),
    [user, loading, authError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuthContext must be used within AuthProvider');
  return context;
}

