// src/context/AuthContext.tsx
import { createContext, useContext, useState, useEffect, ReactNode, useRef } from 'react';
import { apiClient } from '../api/client';

export interface User {
  pk: number;
  username: string;
  email: string;
  is_staff: boolean;
  is_superuser: boolean;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (username: string, password: string) => Promise<User>;
  register: (username: string, email: string, password1: string, password2: string) => Promise<void>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('access_token'));
  const [loading, setLoading] = useState(true);

  // ⭐ Ref pour éviter que le useEffect écrase un login en cours
  const isLoggingIn = useRef(false);

  useEffect(() => {
    // ⭐ Si un login est en cours, on ne fait rien
    if (isLoggingIn.current) return;

    let cancelled = false;

    const fetchUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const response = await apiClient.get('/api/auth/user/');
        if (!cancelled) setUser(response.data);
      } catch {
        if (!cancelled) {
          localStorage.removeItem('access_token');
          setToken(null);
          setUser(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchUser();
    return () => { cancelled = true; };
  }, [token]);

  const login = async (username: string, password: string): Promise<User> => {
    // ⭐ On bloque le useEffect pendant le login
    isLoggingIn.current = true;

    try {
      const response = await apiClient.post('/api/auth/login/', { username, password });
      const newToken = response.data.key;
      localStorage.setItem('access_token', newToken);

      const userResponse = await apiClient.get('/api/auth/user/', {
        headers: { Authorization: `Token ${newToken}` },
      });

      // ⭐ On met à jour user AVANT token
      setUser(userResponse.data);
      setToken(newToken);

      return userResponse.data;
    } finally {
      // ⭐ On libère le verrou après le login
      isLoggingIn.current = false;
    }
  };

  const register = async (username: string, email: string, password1: string, password2: string) => {
    await apiClient.post('/api/auth/registration/', { username, email, password1, password2 });
  };

  const logout = async () => {
    try {
      await apiClient.post('/api/auth/logout/');
    } catch { /* ignore */ }
    localStorage.removeItem('access_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth doit être utilisé dans un AuthProvider");
  return context;
};