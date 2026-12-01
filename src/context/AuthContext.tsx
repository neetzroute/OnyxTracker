import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole, StoredUserCredential } from '../types';
import { storageManager } from '../services/storage/storageManager';

export const FIXED_ADMIN_PIN = '1337';
export const ALLOWED_USERNAMES = ['NetzRoute', 'Avrin', 'Kirik'] as const;

interface AuthContextType {
  currentUser: User | null;
  isAdmin: boolean;
  isDeveloper: boolean;
  registeredUsers: StoredUserCredential[];
  login: (
    usernameInput: string,
    passwordInput: string,
    roleInput?: UserRole,
    adminPinInput?: string
  ) => { success: boolean; message?: string };
  loginWithTelegram: (username: string, role?: UserRole) => void;
  registerUser: (
    newUsername: string,
    role?: UserRole
  ) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  verifyAdminPin: (pin: string) => boolean;
  isUserRegistered: (usernameInput: string) => boolean;
  hasPasswordSet: (usernameInput: string) => boolean;
}

const SESSION_KEY = 'onyx_current_user_session_v2';
const CREDENTIALS_KEY = 'onyx_users_credentials_v2';

const INITIAL_CREDENTIALS: Record<string, StoredUserCredential> = {
  NetzRoute: { username: 'NetzRoute', password: null, role: 'admin' },
  Avrin: { username: 'Avrin', password: null, role: 'developer' },
  Kirik: { username: 'Kirik', password: null, role: 'developer' },
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Load registered users store (or initialize with initial null passwords)
  const [credentials, setCredentials] = useState<Record<string, StoredUserCredential>>(() => {
    try {
      const saved = localStorage.getItem(CREDENTIALS_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Failed to load user credentials store:', e);
    }
    localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(INITIAL_CREDENTIALS));
    return INITIAL_CREDENTIALS;
  });

  // Mandatory authentication: null by default if no active session in localStorage
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.nickname === 'string' && parsed.nickname.trim()) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load user session:', e);
    }
    return null;
  });

  const loginWithTelegram = (username: string, role?: UserRole) => {
    const clean = username.trim();
    if (!clean) return;
    const canonical = findAllowedUsername(clean) || clean;
    const existingCred = credentials[canonical];
    const resolvedRole: UserRole = role || existingCred?.role || 'developer';

    const colors: Record<string, string> = {
      NetzRoute: '#38aafb',
      Avrin: '#10b981',
      Kirik: '#8b5cf6',
    };

    const newUser: User = {
      nickname: canonical,
      role: resolvedRole,
      avatarColor: colors[canonical] || '#38aafb',
    };

    setCurrentUser(newUser);
  };

  // Handle one-time Telegram Magic Link (?tg_auth=<TOKEN>) from /login command in bot
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tgToken = params.get('tg_auth')?.trim();
    if (!tgToken) return;

    const cleanUrl = () => {
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('tg_auth');
        window.history.replaceState({}, '', url.toString());
      } catch {}
    };

    const supabase = storageManager.getSupabaseClient();
    if (!supabase) {
      cleanUrl();
      return;
    }

    (async () => {
      try {
        const { data, error } = await supabase
          .from('telegram_auth_sessions')
          .select('*')
          .eq('token', tgToken)
          .maybeSingle();

        if (!error && data && data.status === 'approved' && data.username) {
          const notExpired = !data.expires_at || new Date(data.expires_at).getTime() > Date.now();
          if (notExpired) {
            await supabase
              .from('telegram_auth_sessions')
              .update({ status: 'used' })
              .eq('token', tgToken);

            loginWithTelegram(data.username, (data.role as UserRole) || 'developer');
          }
        }
      } catch (err) {
        console.warn('Telegram magic link auth error:', err);
      } finally {
        cleanUrl();
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const findAllowedUsername = (usernameInput: string): string | null => {
    const trimmed = usernameInput.trim().toLowerCase();
    const fromCreds = Object.keys(credentials).find((u) => u.toLowerCase() === trimmed);
    if (fromCreds) return fromCreds;

    const match = ALLOWED_USERNAMES.find((u) => u.toLowerCase() === trimmed);
    return match || null;
  };

  // Sync user credentials with Supabase if connected
  useEffect(() => {
    const supabase = storageManager.getSupabaseClient();
    if (supabase) {
      supabase
        .from('users')
        .select('*')
        .then(({ data, error }) => {
          if (!error && data && data.length > 0) {
            setCredentials((prev) => {
              const map: Record<string, StoredUserCredential> = { ...prev };
              data.forEach((row: any) => {
                if (row.username) {
                  map[row.username] = {
                    username: row.username,
                    password: row.password || null,
                    role: row.role || 'developer',
                  };
                }
              });
              localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(map));
              return map;
            });
          }
        });

      // Realtime subscription for users
      const channel = supabase
        .channel('public:users')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'users' },
          (payload: any) => {
            const row = payload.new || payload.old;
            if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
              if (row && row.username) {
                setCredentials((prev) => {
                  const updated = {
                    ...prev,
                    [row.username]: {
                      username: row.username,
                      password: row.password || null,
                      role: row.role || 'developer',
                    },
                  };
                  localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(updated));
                  return updated;
                });
              }
            } else if (payload.eventType === 'DELETE') {
              if (row && row.username) {
                setCredentials((prev) => {
                  const copy = { ...prev };
                  delete copy[row.username];
                  localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(copy));
                  return copy;
                });
              }
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }, [currentUser]);

  const verifyAdminPin = (enteredPin: string): boolean => {
    return enteredPin.trim() === FIXED_ADMIN_PIN;
  };

  const registerUser = async (
    newUsername: string,
    role: UserRole = 'developer'
  ): Promise<{ success: boolean; message?: string }> => {
    const clean = newUsername.trim();
    if (!clean) {
      return { success: false, message: 'Укажите никнейм пользователя' };
    }

    const existing = findAllowedUsername(clean);
    if (existing) {
      return { success: false, message: `Пользователь «${existing}» уже зарегистрирован` };
    }

    const newCred: StoredUserCredential = {
      username: clean,
      password: null,
      role,
    };

    const updated = {
      ...credentials,
      [clean]: newCred,
    };
    setCredentials(updated);
    localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(updated));

    const supabase = storageManager.getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from('users').insert({
        username: clean,
        password: null,
        role,
      });
      if (error) {
        return { success: false, message: `Ошибка Supabase: ${error.message}` };
      }
    }

    return { success: true };
  };

  const isUserRegistered = (usernameInput: string): boolean => {
    return Boolean(findAllowedUsername(usernameInput));
  };

  const hasPasswordSet = (usernameInput: string): boolean => {
    const canonical = findAllowedUsername(usernameInput);
    if (!canonical) return false;
    const cred = credentials[canonical];
    return Boolean(cred && cred.password !== null && cred.password !== '');
  };

  const login = (
    usernameInput: string,
    passwordInput: string,
    roleInput?: UserRole,
    _adminPinInput?: string
  ): { success: boolean; message?: string } => {
    const canonical = findAllowedUsername(usernameInput);
    if (!canonical) {
      return {
        success: false,
        message: 'Неверный логин или пароль',
      };
    }

    const currentCred = credentials[canonical] || {
      username: canonical,
      password: null,
      role: 'developer',
    };

    if (!passwordInput.trim()) {
      return {
        success: false,
        message: 'Пожалуйста, введите пароль',
      };
    }

    // Role is determined strictly by the database!
    const userRole: UserRole = currentCred.role || roleInput || 'developer';

    // First time password setup
    if (currentCred.password === null || currentCred.password === '') {
      currentCred.password = passwordInput.trim();
      currentCred.role = userRole;

      const updatedCreds = {
        ...credentials,
        [canonical]: currentCred,
      };
      setCredentials(updatedCreds);
      localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(updatedCreds));

      const supabase = storageManager.getSupabaseClient();
      if (supabase) {
        supabase
          .from('users')
          .upsert({
            username: canonical,
            password: passwordInput.trim(),
            role: userRole,
          })
          .then();
      }
    } else {
      // Subsequent login: compare passwords
      if (currentCred.password !== passwordInput.trim()) {
        return {
          success: false,
          message: 'Неверный пароль для пользователя ' + canonical,
        };
      }
    }

    const colors: Record<string, string> = {
      NetzRoute: '#38aafb',
      Avrin: '#10b981',
      Kirik: '#8b5cf6',
    };

    const newUser: User = {
      nickname: canonical,
      role: userRole,
      avatarColor: colors[canonical] || '#38aafb',
    };

    setCurrentUser(newUser);
    return { success: true };
  };

  const logout = () => {
    setCurrentUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAdmin: currentUser?.role === 'admin',
        isDeveloper: currentUser?.role === 'developer',
        registeredUsers: Object.values(credentials),
        login,
        loginWithTelegram,
        registerUser,
        logout,
        verifyAdminPin,
        isUserRegistered,
        hasPasswordSet,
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
