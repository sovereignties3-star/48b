import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import * as authService from '../services/authService';
import type { User, ServiceId } from '../types';
import { ServiceId as DefaultServiceId } from '../types';


interface AuthContextType {
  user: User | null;
  loading: boolean;
  activeService: ServiceId;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => void;
  setActiveService: (service: ServiceId) => void;
  refreshData: () => void; // A way to trigger data re-fetches in components
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeService, setActiveService] = useState<ServiceId>(DefaultServiceId.DASHBOARD);
  const [dataVersion, setDataVersion] = useState(0); // State to trigger refreshes

  useEffect(() => {
    const checkLoggedInUser = async () => {
      try {
        const loggedInUser = await authService.getCurrentUser();
        if (loggedInUser) {
          setUser(loggedInUser);
          setActiveService(DefaultServiceId.DASHBOARD);
        }
      } catch (error) {
        console.error("Session check failed:", error);
        // Could be an invalid token, so we log out
        authService.logout();
      } finally {
        setLoading(false);
      }
    };

    checkLoggedInUser();
  }, []);
  
  const refreshData = useCallback(() => {
      setDataVersion(prev => prev + 1);
  }, []);

  const login = async (username: string, password: string) => {
    const loggedInUser = await authService.login(username, password);
    setUser(loggedInUser);
    setActiveService(DefaultServiceId.DASHBOARD);
  };

  const register = async (username: string, password:string) => {
    await authService.register(username, password);
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  const value = { user, loading, activeService, login, register, logout, setActiveService, refreshData };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};