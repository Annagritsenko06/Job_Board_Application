import React, { createContext, useContext, useState, useEffect } from 'react';
import { translateHttpError } from '../lib/errorMessages';

export type UserRole = 'candidate' | 'recruiter' | 'employer' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar?: string;
  phone?: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, role: UserRole, name: string, phone?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    localStorage.removeItem('token');
    fetch('/api/auth/me', {
      credentials: 'include',
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Unauthorized');
        const json = await res.json();
        const serverData = json.data ?? json;
        setUser(serverData);
        localStorage.setItem('user', JSON.stringify(serverData));
      })
      .catch(() => {
        localStorage.removeItem('user');
        setUser(null);
      });
  }, []);

  const login = async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      credentials: 'include',
    });

    const json = await res.json();
    if (!res.ok) throw new Error(translateHttpError(json.error, res.status));

    const { user: userData } = json.data;
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const register = async (
    email: string,
    password: string,
    role: UserRole,
    name: string,
    phone?: string
  ) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role, name, phone }),
      credentials: 'include',
    });

    const json = await res.json();
    if (!res.ok) throw new Error(translateHttpError(json.error, res.status));

    const { user: userData } = json.data;
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Failed to log out on the server:', error);
    } finally {
      localStorage.removeItem('user');
      setUser(null);
    }
  };

  const updateUser = (data: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...data };
      localStorage.setItem('user', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        logout,
        updateUser,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
