import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getCurrentUser, logoutUser, setAuthToken, signIn, signUp } from '../services/api';
import type { AuthUser } from '../types/auth';

const TOKEN_KEY = 'cartatrade_auth_token';

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  signInUser: (email: string, password: string) => Promise<void>;
  signUpUser: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export const AuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setAuthToken(token);
    if (!token) {
      setLoading(false);
      return;
    }

    getCurrentUser()
      .then(setUser)
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setAuthToken(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  async function signInUser(email: string, password: string) {
    const response = await signIn(email, password);
    localStorage.setItem(TOKEN_KEY, response.token);
    setAuthToken(response.token);
    setToken(response.token);
    setUser(response.user);
  }

  async function signUpUser(name: string, email: string, password: string) {
    const response = await signUp(name, email, password);
    localStorage.setItem(TOKEN_KEY, response.token);
    setAuthToken(response.token);
    setToken(response.token);
    setUser(response.user);
  }

  async function logout() {
    try {
      await logoutUser();
    } finally {
      localStorage.removeItem(TOKEN_KEY);
      setAuthToken(null);
      setToken(null);
      setUser(null);
    }
  }

  const value = useMemo<AuthState>(() => ({
    user,
    token,
    loading,
    signInUser,
    signUpUser,
    logout,
  }), [user, token, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
