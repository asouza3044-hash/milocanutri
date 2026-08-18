import React, { createContext, useContext, useState, useEffect } from 'react';
import { signUpUser, signInUser, getPersistedSession, signOutUser } from '../lib/auth';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Restore session on app startup
    const session = getPersistedSession();
    if (session && session.user) {
      setUser(session.user);
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const session = await signInUser(email, password);
    setUser(session.user);
    return session.user;
  };

  const register = async (nome, email, password) => {
    const session = await signUpUser(nome, email, password);
    setUser(session.user);
    return session.user;
  };

  const logout = async () => {
    await signOutUser();
    setUser(null);
  };

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
