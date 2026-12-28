import { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { configured, getSupabase } from '@/lib/supabase';

export const AccountContext = createContext<User | null | undefined>(undefined);

export function useAccountLabel() {
  return useContext(AccountContext) ? 'My account' : 'Sign in';
}

export function useAccountSession() {
  const [user, setUser] = useState<User | null | undefined>(configured ? undefined : null);
  useEffect(() => {
    if (!configured) return;
    const { data } = getSupabase().auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return user;
}
