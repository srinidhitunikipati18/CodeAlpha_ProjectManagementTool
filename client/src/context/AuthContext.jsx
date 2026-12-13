import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getAuthToken, setAuthToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const applyTheme = useCallback((theme) => {
    const chosen = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', chosen);
    localStorage.setItem('taskflow_theme', chosen);
  }, []);

  useEffect(() => {
    const savedTheme = localStorage.getItem('taskflow_theme') || 'light';
    applyTheme(savedTheme);

    async function hydrateSession() {
      const token = getAuthToken();
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await api.get('/auth/me');
        setUser(res.user);
        if (res.user?.preferences?.theme) {
          applyTheme(res.user.preferences.theme);
        }
      } catch {
        setAuthToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    hydrateSession();
  }, [applyTheme]);

  const login = async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    setAuthToken(res.token);
    setUser(res.user);
    if (res.user?.preferences?.theme) {
      applyTheme(res.user.preferences.theme);
    }
    return res.user;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout', {});
    } catch {
      // Ignore network errors on stateless logout
    }
    setAuthToken(null);
    setUser(null);
  };

  const updateUserState = (updatedUser) => {
    setUser(updatedUser);
    if (updatedUser?.preferences?.theme) {
      applyTheme(updatedUser.preferences.theme);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        updateUserState,
        applyTheme
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
