import { getSupabase } from '@/lib/supabase';

export async function signInWithPassword(email: string, password: string) {
  const { data, error } = await getSupabase().auth.signInWithPassword({ email, password });
  if (error || !data.session) throw new Error('The email or password was not accepted.');
  return data.session;
}

export async function signUpWithPassword(email: string, password: string) {
  const { data, error } = await getSupabase().auth.signUp({ email, password });
  if (error) throw new Error('We could not create the account. Please check the details and try again.');
  return data.session;
}

export async function signOut() {
  const { error } = await getSupabase().auth.signOut();
  if (error) throw new Error('We could not sign out right now.');
}
