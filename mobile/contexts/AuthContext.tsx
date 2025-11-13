import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { apiClient } from '../lib/api/client';
import { User, UserRole } from '../lib/types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  userRoles: UserRole[];
  selectedRole: string;
  isSuperAdmin: boolean;
  isCommunityManager: boolean;
  login: (authData: AuthResponse, skipPinSetup?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  refreshRoles: () => Promise<void>;
  selectRole: (role: string) => void;
  updateUser: (userData: Partial<User>) => void;
}

interface AuthResponse {
  token: string;
  user: User;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userRoles, setUserRoles] = useState<UserRole[]>([]);
  const [selectedRole, setSelectedRole] = useState<string>('member');

  useEffect(() => {
    initializeAuth();
  }, []);

  async function initializeAuth() {
    try {
      const storedToken = await SecureStore.getItemAsync('authToken');
      const storedUserData = await SecureStore.getItemAsync('userData');

      if (storedToken && storedUserData) {
        setToken(storedToken);
        const userData = JSON.parse(storedUserData);
        setUser(userData);

        // Validate token with backend
        try {
          const response = await apiClient.get<{ user: User & { roles: UserRole[] } }>('/api/auth/me');
          setUser(response.user);
          setUserRoles(response.user.roles || []);
          
          // Set selected role
          if (response.user.roles && response.user.roles.length > 0) {
            setSelectedRole(response.user.roles[0].role_name);
          } else {
            setSelectedRole(response.user.role);
          }
        } catch (error: any) {
          // Token invalid or user deleted - clear all data
          if (error.response?.status === 401 || error.response?.status === 403 || error.response?.status === 404) {
            await clearAuthData();
          }
        }
      }
    } catch (error) {
      console.error('Error initializing auth:', error);
    } finally {
      setIsLoading(false);
    }
  }

  async function login(authData: AuthResponse, skipPinSetup = false) {
    try {
      await SecureStore.setItemAsync('authToken', authData.token);
      await SecureStore.setItemAsync('userData', JSON.stringify(authData.user));
      
      setToken(authData.token);
      setUser(authData.user);
      
      // Fetch roles
      await refreshRoles();
    } catch (error) {
      console.error('Error logging in:', error);
      throw error;
    }
  }

  async function logout() {
    await clearAuthData();
  }

  async function clearAuthData() {
    try {
      await SecureStore.deleteItemAsync('authToken');
      await SecureStore.deleteItemAsync('userData');
      await SecureStore.deleteItemAsync('pin');
      setUser(null);
      setToken(null);
      setUserRoles([]);
      setSelectedRole('member');
    } catch (error) {
      console.error('Error clearing auth data:', error);
    }
  }

  async function refreshRoles() {
    try {
      const response = await apiClient.get<{ user: User & { roles: UserRole[] } }>('/api/auth/me');
      setUserRoles(response.user.roles || []);
      
      if (response.user.roles && response.user.roles.length > 0) {
        const currentRole = response.user.roles.find(r => r.role_name === selectedRole);
        if (!currentRole) {
          setSelectedRole(response.user.roles[0].role_name);
        }
      }
    } catch (error) {
      console.error('Error refreshing roles:', error);
    }
  }

  function selectRole(role: string) {
    setSelectedRole(role);
  }

  function updateUser(userData: Partial<User>) {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      SecureStore.setItemAsync('userData', JSON.stringify(updatedUser));
    }
  }

  const isSuperAdmin = user?.role === 'super_admin' || userRoles.some(r => r.role_name === 'super_admin');
  const isCommunityManager = user?.role === 'community_manager' || userRoles.some(r => r.role_name === 'community_manager');

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        userRoles,
        selectedRole,
        isSuperAdmin,
        isCommunityManager,
        login,
        logout,
        refreshRoles,
        selectRole,
        updateUser,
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

