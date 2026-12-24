import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { translateAuthError } from '../utils/formatters';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  displayName: string;
  loading: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (fullName: string, email: string, password: string) => Promise<{ needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
  updateFullName: (fullName: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function extractDisplayName(user: User | null): string {
  if (!user) return '';
  const metaName = user.user_metadata?.full_name;
  if (typeof metaName === 'string' && metaName.trim().length > 0) {
    return metaName.trim();
  }
  return user.email?.split('@')[0] ?? 'Öğrenci';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (mounted) {
          setSession(data.session ?? null);
          setLoading(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        setSession(nextSession);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase ayarları eksik. Lütfen .env dosyasına URL ve Anon Key ekleyin.');
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      throw new Error(translateAuthError(error.message));
    }
  };

  const signUp = async (fullName: string, email: string, password: string) => {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase ayarları eksik. Lütfen .env dosyasına URL ve Anon Key ekleyin.');
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
      },
    });

    if (error) {
      throw new Error(translateAuthError(error.message));
    }

    return {
      needsEmailConfirmation: !data.session,
    };
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(translateAuthError(error.message));
    }
  };

  const updateFullName = async (fullName: string) => {
    const trimmed = fullName.trim();
    if (!trimmed) {
      throw new Error('Ad Soyad alanı boş bırakılamaz.');
    }

    const { data, error } = await supabase.auth.updateUser({
      data: { full_name: trimmed },
    });

    if (error) {
      throw new Error(translateAuthError(error.message));
    }

    if (data.user) {
      setSession((prev) => (prev ? { ...prev, user: data.user } : prev));
    }
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      displayName: extractDisplayName(session?.user ?? null),
      loading,
      isConfigured: isSupabaseConfigured,
      signIn,
      signUp,
      signOut,
      updateFullName,
    }),
    [session, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
