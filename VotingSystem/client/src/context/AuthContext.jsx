import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import api from '../lib/axios';

const AuthContext = createContext(null);

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      api.defaults.headers.common.Authorization = `Bearer ${token}`;
    } else {
      delete api.defaults.headers.common.Authorization;
    }
  }, [token]);

  const persistSession = (sessionToken, refreshTokenValue, currentUser) => {
    localStorage.setItem('token', sessionToken);
    localStorage.setItem('refreshToken', refreshTokenValue);
    localStorage.setItem('user', JSON.stringify(currentUser));
    api.defaults.headers.common.Authorization = `Bearer ${sessionToken}`;
    setToken(sessionToken);
    setUser(currentUser);
  };

  const login = async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    const { token: sessionToken, refreshToken, user: currentUser } = response.data.data;
    persistSession(sessionToken, refreshToken, currentUser);
    return currentUser;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  const refreshToken = async () => {
    const storedRefreshToken = localStorage.getItem('refreshToken');

    if (!storedRefreshToken) {
      logout();
      return null;
    }

    const response = await api.post('/auth/refresh', { refreshToken: storedRefreshToken });
    const nextToken = response.data.data.token;
    localStorage.setItem('token', nextToken);
    api.defaults.headers.common.Authorization = `Bearer ${nextToken}`;
    setToken(nextToken);
    return nextToken;
  };

  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      try {
        if (localStorage.getItem('refreshToken')) {
          await refreshToken();
        }
      } catch {
        logout();
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    initialize();

    return () => {
      mounted = false;
    };
  }, []);

  const value = useMemo(
    () => ({ user, token, loading, login, logout, refreshToken, persistSession, setUser }),
    [loading, token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
};

export { AuthProvider, useAuth };
