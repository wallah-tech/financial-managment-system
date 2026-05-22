import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Tenant } from '../types';
import { api, setTokens, clearTokens, getAccessToken } from '../services/api';

interface AuthContextType {
  user: User | null;
  tenant: Tenant | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  switchTenant: (tenantId: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Restore session on mount
  useEffect(() => {
    const token = getAccessToken();
    const storedUser = localStorage.getItem('user');
    const storedTenant = localStorage.getItem('tenant');

    if (token && storedUser) {
      try {
        setUser(JSON.parse(storedUser));
        setTenant(storedTenant ? JSON.parse(storedTenant) : null);
        setIsAuthenticated(true);
      } catch {
        clearTokens();
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const data = await api.auth.login(email, password);
    setTokens(data.access, data.refresh);
    localStorage.setItem('user', JSON.stringify(data.user));
    localStorage.setItem('tenant', JSON.stringify(data.tenant));
    setUser(data.user);
    setTenant(data.tenant);
    setIsAuthenticated(true);
  };

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
    setTenant(null);
    setIsAuthenticated(false);
  }, []);

  const switchTenant = async (tenantId: string) => {
    try {
      const t = await api.tenants.getById(tenantId);
      setTenant(t);
      localStorage.setItem('tenant', JSON.stringify(t));
    } catch (err) {
      console.error('Switch tenant failed', err);
    }
  };

  return (
    <AuthContext.Provider value={{ user, tenant, isAuthenticated, isLoading, login, logout, switchTenant }}>
      {children}
    </AuthContext.Provider>
  );
};
