import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Database } from '../types/database.types';

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

export async function signUpWithEmail(email: string, password: string, displayName?: string) {
  if (!supabase) return { data: null, error: new Error('Supabase is not configured.') };
  const cleanName = displayName?.trim().slice(0, 80);
  return supabase.auth.signUp({
    email: email.trim(),
    password,
    options: cleanName ? { data: { display_name: cleanName } } : undefined,
  });
}

export async function signInWithEmail(email: string, password: string) {
  if (!supabase) return { data: null, error: new Error('Supabase is not configured.') };
  return supabase.auth.signInWithPassword({ email: email.trim(), password });
}

export async function signOut() {
  if (!supabase) return { error: null };
  return supabase.auth.signOut();
}

export async function sendPasswordReset(email: string, redirectTo?: string) {
  if (!supabase) return { data: null, error: new Error('Supabase is not configured.') };
  return supabase.auth.resetPasswordForEmail(email.trim(), redirectTo ? { redirectTo } : undefined);
}

/**
 * Returns the server-verified authenticated user via `getUser()`.
 * Prefer this over trusting unverified cached session objects for sensitive operations.
 */
export async function getVerifiedUser(): Promise<User | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user ?? null;
}

export async function getCurrentSession(): Promise<Session | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) return null;
  return data.session ?? null;
}

export function onAuthStateChange(
  callback: (event: AuthChangeEvent, session: Session | null) => void
) {
  if (!supabase) return { unsubscribe: () => {} };
  const { data } = supabase.auth.onAuthStateChange(callback);
  return data.subscription;
}

export async function getMyProfile(): Promise<ProfileRow | null> {
  if (!supabase) return null;
  const user = await getVerifiedUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();
  if (error) return null;
  return data;
}

export async function updateMyProfile(updates: Pick<ProfileUpdate, 'display_name' | 'avatar_url'>) {
  if (!supabase) return { data: null, error: new Error('Supabase is not configured.') };
  const user = await getVerifiedUser();
  if (!user) return { data: null, error: new Error('Not signed in.') };
  return supabase
    .from('profiles')
    .update({
      display_name: updates.display_name?.trim().slice(0, 80) ?? null,
      avatar_url: updates.avatar_url?.trim().slice(0, 500) ?? null,
    })
    .eq('id', user.id)
    .select('*')
    .single();
}
