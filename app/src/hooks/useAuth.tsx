import { createContext, useContext, useCallback, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getToken,
  getSessionUser,
  setSession,
  clearSession,
  type SessionUser,
} from '@/lib/auth';
import { api } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';

interface AuthContextType {
  isLoggedIn: boolean;
  user: SessionUser | null;
  login: (userId: string, pin: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(getSessionUser);
  const isLoggedIn = !!getToken() && !!user;
  const navigate = useNavigate();

  const login = useCallback(async (userId: string, pin: string) => {
    const data = await api.login(userId, pin);
    setSession(data.token, data.name, data.role as 'owner' | 'staff', data.expires_at);
    setUser({ name: data.name, role: data.role as 'owner' | 'staff', expiresAt: data.expires_at });
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
    queryClient.clear();
    navigate('/login', { replace: true });
  }, [navigate]);

  // Listen for token expiry events from api-client
  useEffect(() => {
    const handler = () => {
      setUser(null);
      navigate('/login', { replace: true, state: { expired: true } });
    };
    window.addEventListener('auth:expired', handler);
    return () => window.removeEventListener('auth:expired', handler);
  }, [navigate]);

  return (
    <AuthContext.Provider value={{ isLoggedIn, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
