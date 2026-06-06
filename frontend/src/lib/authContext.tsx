'use client';

import { API_BASE } from '@/src/lib/api';
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';

export const socket: Socket = io(API_BASE, { autoConnect: false });

export type UserRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'RESPONSABLE_GARAGE'
  | 'RESPONSABLE_SHOWROOM'
  | 'RECEPTIONNISTE'
  | 'TECHNICIEN'
  | 'COMPTABLE';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  site_affectation: 'Garage' | 'Showroom' | 'Tous';
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  hasRole: (role: UserRole | UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function normalizeUser(raw: Record<string, unknown>): AuthUser {
  return {
    id: Number(raw.id ?? 0),
    name: String(raw.name ?? ''),
    email: String(raw.email ?? ''),
    role: String(raw.role ?? 'ADMIN').toUpperCase() as AuthUser['role'],
    site_affectation:
      (raw.site_affectation as AuthUser['site_affectation']) ||
      (raw.site as AuthUser['site_affectation']) ||
      'Tous',
  };
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initialiser depuis le localStorage
  useEffect(() => {
    const initAuth = async () => {
      try {
        const storedToken = localStorage.getItem('auth_token');
        const storedUser = localStorage.getItem('auth_user');

        if (storedToken && storedUser) {
          const parsedUser = normalizeUser(JSON.parse(storedUser));
          setToken(storedToken);
          setUser(parsedUser);
          
          if (!socket.connected) {
            socket.connect();
          }
          socket.emit('agent:login', parsedUser);

          await checkAuth(storedToken);
        }
      } catch (err) {
        console.error('Erreur lors de l\'initialisation de l\'authentification:', err);
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const checkAuth = async (authToken: string) => {
    try {
      const response = await fetch('/api/auth/me', {
        credentials: 'include',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Token invalide');
      }

      const data = await response.json();
      const verifiedUser = normalizeUser(data.user ?? {});
      setUser(verifiedUser);
      localStorage.setItem('auth_user', JSON.stringify(verifiedUser));
    } catch (err) {
      console.error('Erreur lors de la vérification du token:', err);
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      setToken(null);
      setUser(null);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      setError(null);
      setIsLoading(true);

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Erreur de connexion');
      }

      const newToken = data.token as string;
      const userData = normalizeUser(data.user ?? {});

      setToken(newToken);
      setUser(userData);
      localStorage.setItem('auth_token', newToken);
      localStorage.setItem('auth_user', JSON.stringify(userData));

      if (!socket.connected) {
        socket.connect();
      }
      socket.emit('agent:login', userData);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur lors de la connexion';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      setIsLoading(true);

      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setUser(null);
      setToken(null);
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      socket.disconnect();
    } catch (err) {
      console.error('Erreur lors de la déconnexion:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const hasRole = (roles: UserRole | UserRole[]): boolean => {
    if (!user) return false;

    if (typeof roles === 'string') {
      return user.role === roles;
    }

    return roles.includes(user.role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        error,
        login,
        logout,
        isAuthenticated: !!token && !!user,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth doit être utilisé dans un AuthProvider');
  }
  return context;
};
