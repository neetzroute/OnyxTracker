import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { storageManager } from '../services/storage/storageManager';

interface AuthContextType {
  currentUser: User | null;
  isAdmin: boolean;
  isDeveloper: boolean;
  login: (nickname: string, role: UserRole, pin?: string) => boolean;
  logout: () => void;
  verifyAdminPin: (pin: string) => boolean;
  switchRole: (role: UserRole, pin?: string) => boolean;
}

const USER_STORAGE_KEY = 'onyx_current_user_v1';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Failed to load user session:', e);
    }
    // Default session for quick preview if not set
    return {
      nickname: 'azotik',
      role: 'admin',
      avatarColor: '#6366F1',
    };
  });

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  }, [currentUser]);

  const verifyAdminPin = (enteredPin: string): boolean => {
    const config = storageManager.getConfig();
    const correctPin = config.adminPin || '1337';
    return enteredPin.trim() === correctPin.trim();
  };

  const login = (nickname: string, role: UserRole, pin?: string): boolean => {
    if (!nickname.trim()) return false;

    if (role === 'admin' && pin !== undefined) {
      if (!verifyAdminPin(pin)) {
        return false;
      }
    }

    const colors = ['#6366F1', '#3B82F6', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6'];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];

    const newUser: User = {
      nickname: nickname.trim(),
      role,
      avatarColor: randomColor,
    };

    setCurrentUser(newUser);
    return true;
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const switchRole = (newRole: UserRole, pin?: string): boolean => {
    if (!currentUser) return false;

    if (newRole === 'admin' && pin !== undefined) {
      if (!verifyAdminPin(pin)) {
        return false;
      }
    }

    setCurrentUser({
      ...currentUser,
      role: newRole,
    });
    return true;
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAdmin: currentUser?.role === 'admin',
        isDeveloper: currentUser?.role === 'developer',
        login,
        logout,
        verifyAdminPin,
        switchRole,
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
