import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Dataset } from '../types';
import { apiClient } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  selectedDataset: Dataset | null;
  setSelectedDataset: (dataset: Dataset | null) => void;
  datasets: Dataset[];
  refreshDatasets: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string, orgName: string, role?: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const cached = localStorage.getItem('sherlock_user');
    return cached ? JSON.parse(cached) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('sherlock_token'));
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [selectedDataset, setSelectedDataset] = useState<Dataset | null>(() => {
    const cached = localStorage.getItem('sherlock_selected_dataset');
    return cached ? JSON.parse(cached) : null;
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshDatasets = async () => {
    try {
      const data = await apiClient.getDatasets();
      setDatasets(data);
      if (data.length > 0) {
        if (!selectedDataset || !data.some(d => d.id === selectedDataset.id)) {
          setSelectedDataset(data[0]);
          localStorage.setItem('sherlock_selected_dataset', JSON.stringify(data[0]));
        }
      }
    } catch (e) {
      console.error('Failed to load datasets:', e);
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      if (token) {
        try {
          const profile = await apiClient.getMe();
          setUser(profile);
          localStorage.setItem('sherlock_user', JSON.stringify(profile));
          await refreshDatasets();
        } catch (e) {
          logout();
        }
      }
      setIsLoading(false);
    };
    initAuth();
  }, [token]);

  const login = async (email: string, password: string) => {
    const formData = new FormData();
    formData.append('username', email);
    formData.append('password', password);
    const data = await apiClient.login(formData);
    localStorage.setItem('sherlock_token', data.access_token);
    localStorage.setItem('sherlock_user', JSON.stringify(data.user));
    setToken(data.access_token);
    setUser(data.user);
    await refreshDatasets();
  };

  const register = async (email: string, password: string, fullName: string, orgName: string, role?: string) => {
    const data = await apiClient.register({
      email,
      password,
      full_name: fullName,
      organization_name: orgName,
      role: role || 'owner'
    });
    localStorage.setItem('sherlock_token', data.access_token);
    localStorage.setItem('sherlock_user', JSON.stringify(data.user));
    setToken(data.access_token);
    setUser(data.user);
    await refreshDatasets();
  };

  const logout = () => {
    localStorage.removeItem('sherlock_token');
    localStorage.removeItem('sherlock_user');
    localStorage.removeItem('sherlock_selected_dataset');
    setToken(null);
    setUser(null);
    setSelectedDataset(null);
    setDatasets([]);
  };

  const handleSetSelectedDataset = (dataset: Dataset | null) => {
    setSelectedDataset(dataset);
    if (dataset) {
      localStorage.setItem('sherlock_selected_dataset', JSON.stringify(dataset));
    } else {
      localStorage.removeItem('sherlock_selected_dataset');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        selectedDataset,
        setSelectedDataset: handleSetSelectedDataset,
        datasets,
        refreshDatasets,
        login,
        register,
        logout,
        isLoading
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
