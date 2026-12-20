// src/context/AuthContext.tsx
import { createContext, useState, useContext, useEffect } from 'react';
import type { ReactNode } from 'react';
import { apiClient } from '@/api/client';

export interface User {
  pk: number;
  username: string;
  email: string;
  is_staff: boolean;
  is_superuser: boolean;
  role?: 'client' | 'gestionnaire' | 'admin';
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
  const [token, setToken] = useState<string | null>(localStorage.getItem('access_token'));
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    // Pas de token → pas connecté
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    // Si user est déjà set (par login), on saute le fetch
    // → évite le double appel /api/auth/user/ après login
    if (user) {
      setLoading(false);
      return;
    }

    apiClient.get('/api/auth/user/')
      .then(res => {
        if (!cancelled) setUser(res.data);
      })
      .catch(() => {
        if (!cancelled) {
          localStorage.removeItem('access_token');
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [token]);

  const login = async (username: string, password: string): Promise<User> => {
    const response = await apiClient.post('/api/auth/login/', { username, password });
    const tokenValue = response.data.key || response.data.access || response.data.access_token;
    localStorage.setItem('access_token', tokenValue);

    const userResponse = await apiClient.get('/api/auth/user/', {
      headers: { Authorization: `Token ${tokenValue}` },
    });

    // Set user AVANT token pour que l'effect ne fasse pas de double fetch
    setUser(userResponse.data);
    setToken(tokenValue);
    setLoading(false);

    // Fusion du panier anonyme si existant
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
      setLoading(false);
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