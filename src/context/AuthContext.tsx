import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { Profile } from '../types';
import {
  fetchActiveSupabaseProfile,
  refreshProfileById,
  signInWithAuthorizedName,
  signOutCurrentUser,
} from '../lib/dataService';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AuthContextValue {
  user: Profile | null;
  loading: boolean;
  login: (fullName: string, password: string) => Promise<Profile>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    fetchActiveSupabaseProfile()
      .then((profile) => {
        if (isMounted) {
          setUser(profile);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setUser(null);
          setLoading(false);
        }
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setUser(null);
      }
    });

    return () => {
      isMounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const login = useCallback(async (fullName: string, password: string): Promise<Profile> => {
    const profile = await signInWithAuthorizedName(fullName, password);
    setUser(profile);
    return profile;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    await signOutCurrentUser();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async (): Promise<void> => {
    if (!user) return;
    const latest = await refreshProfileById(user.id);
    if (latest) {
      setUser(latest);
    }
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
