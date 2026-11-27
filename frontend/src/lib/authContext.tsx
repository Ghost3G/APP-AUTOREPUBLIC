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
  | 'COMPTABLE'
  | 'ADMIN_SITE';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  site_affectation: 'Garage' | 'Showroom' | 'Tous' | 'garage_limete' | 'garage_gombe' | string;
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

function normalizeRole(raw: unknown): UserRole {
  const upper = String(raw ?? 'ADMIN').toUpperCase().trim().replace(/\s+/g, '_');
  if (upper === 'AGENT') return 'RECEPTIONNISTE';
  return upper as UserRole;
}

function normalizeUser(raw: Record<string, unknown>): AuthUser {
  return {
    id: Number(raw.id ?? 0),
    name: String(raw.name ?? ''),
    email: String(raw.email ?? ''),
    role: normalizeRole(raw.role),
    site_affectation:
      (raw.site_affectation as AuthUser['site_affectation']) ||
      (raw.site as AuthUser['site_affectation']) ||
      'Tous',
  };
}

function connectSocket(authToken: string, userData: AuthUser) {
  socket.auth = { token: authToken };
  if (!socket.connected) {
    socket.connect();
  } else {
    socket.disconnect();
    socket.connect();
  }
  socket.emit('agent:login', userData);
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const response = await fetch('/api/auth/me', { credentials: 'include' });
        if (!response.ok) return;

        const data = await response.json();
        const verifiedUser = normalizeUser(data.user ?? {});
        const sessionToken = data.token as string | undefined;

        setUser(verifiedUser);
        if (sessionToken) {
          setToken(sessionToken);
          connectSocket(sessionToken, verifiedUser);
        }
      } catch (err) {
        console.error("Erreur lors de l'initialisation de l'authentification:", err);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      setError(null);
      setIsLoading(true);

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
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
      connectSocket(newToken, userData);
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
      });

      setUser(null);
      setToken(null);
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
        isAuthenticated: !!user,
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
