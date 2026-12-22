// src/context/AuthContext.tsx
import { createContext, useState, useContext, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { apiClient } from '@/api/client';

export interface User {
  pk: number;
  username: string;
  email: string;
  is_staff: boolean;
  is_superuser: boolean;
  is_employee?: boolean;
  role?: 'client' | 'agent' | 'gestionnaire' | 'admin';
  category?: 'simple' | 'premium' | 'vip' | 'legendaire';
  can_access_genealogy?: boolean;
  can_access_shop_discount?: boolean;
  can_access_legend?: boolean;
  can_access_restaurant_discount?: boolean;
  restaurant_discount_percent?: number;
  shop_discount_percent?: number;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (username: string, password: string) => Promise<User>;
  register: (username: string, email: string, password1: string, password2: string) => Promise<void>;
  logout: () => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('access_token'));
  const [loading, setLoading] = useState(true);
  const isLoggingIn = useRef(false);

  useEffect(() => {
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
    isLoggingIn.current = true;
    try {
      const response = await apiClient.post('/api/auth/login/', { username, password });
      const tokenValue = response.data.key || response.data.access || response.data.access_token;
      localStorage.setItem('access_token', tokenValue);

      const userResponse = await apiClient.get('/api/auth/user/', {
        headers: { Authorization: `Token ${tokenValue}` },
      });

      setUser(userResponse.data);
      setToken(tokenValue);

      const panierId = localStorage.getItem('panier_id');
      if (panierId) {
        try {
          await apiClient.post('/panier/api/fusion/', { panier_id: parseInt(panierId) });
          localStorage.removeItem('panier_id');
        } catch (err) {
          console.warn("Fusion du panier échouée", err);
        }
      }

      return userResponse.data;
    } finally {
      isLoggingIn.current = false;
    }
  };

  const register = async (username: string, email: string, password1: string, password2: string) => {
    await apiClient.post('/api/auth/registration/', { username, email, password1, password2 });
  };

  const logout = async () => {
    try {
      await apiClient.post('/api/auth/logout/');
    } catch (error) {
      console.warn("Erreur lors de la déconnexion", error);
    } finally {
      localStorage.removeItem('access_token');
      setToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth doit être utilisé dans un AuthProvider");
  return context;
}