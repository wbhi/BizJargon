import { supabase } from '../lib/supabase';
import type { Database } from '../types/database.types';
import { getVerifiedUser } from './authService';

export type UserPreferencesRow = Database['public']['Tables']['user_preferences']['Row'];
export type UserPreferencesUpdate = Database['public']['Tables']['user_preferences']['Update'];
export type SearchHistoryRow = Database['public']['Tables']['search_history']['Row'];
export type SavedCompanyRow = Database['public']['Tables']['saved_companies']['Row'];

function normalizeQuery(q: string): string {
  return q
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/* ---------------- User Preferences ---------------- */

export async function getUserPreferences(): Promise<UserPreferencesRow | null> {
  if (!supabase) return null;
  const user = await getVerifiedUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from('user_preferences')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) return null;
  return data;
}

export async function updateUserPreferences(
  updates: Omit<UserPreferencesUpdate, 'user_id' | 'created_at' | 'updated_at'>
) {
  if (!supabase) return { data: null, error: new Error('Supabase is not configured.') };
  const user = await getVerifiedUser();
  if (!user) return { data: null, error: new Error('Not signed in.') };
  return supabase
    .from('user_preferences')
    .upsert({ user_id: user.id, ...updates }, { onConflict: 'user_id' })
    .select('*')
    .single();
}

/* ---------------- Search History ---------------- */

export async function recordSearchHistory(entry: {
  query: string;
  resultStatus: 'ok' | 'ambiguous' | 'not-found' | 'error';
  resolvedCompanySlug?: string | null;
}): Promise<void> {
  if (!supabase) return;
  const user = await getVerifiedUser();
  if (!user) return;

  const trimmed = entry.query.trim().slice(0, 120);
  if (!trimmed) return;

  let companyId: string | null = null;
  if (entry.resolvedCompanySlug) {
    const { data: comp } = await supabase
      .from('companies')
      .select('id')
      .eq('slug', entry.resolvedCompanySlug)
      .maybeSingle();
    companyId = comp?.id ?? null;
  }

  await supabase.from('search_history').insert({
    user_id: user.id,
    company_id: companyId,
    query: trimmed,
    normalized_query: normalizeQuery(trimmed),
    resolved_company_slug: entry.resolvedCompanySlug ?? null,
    result_status: entry.resultStatus,
  });
}

export async function listSearchHistory(limit = 20): Promise<SearchHistoryRow[]> {
  if (!supabase) return [];
  const user = await getVerifiedUser();
  if (!user) return [];
  const { data, error } = await supabase
    .from('search_history')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(Math.min(Math.max(limit, 1), 100));
  if (error || !data) return [];
  return data;
}

export async function clearSearchHistory() {
  if (!supabase) return { error: null };
  const user = await getVerifiedUser();
  if (!user) return { error: new Error('Not signed in.') };
  return supabase.from('search_history').delete().eq('user_id', user.id);
}

/* ---------------- Saved Companies (Watchlist) ---------------- */

export async function listSavedCompanies() {
  if (!supabase) return [];
  const user = await getVerifiedUser();
  if (!user) return [];
  const { data, error } = await supabase
    .from('saved_companies')
    .select('id, notes, created_at, updated_at, company_id, companies(slug, name, ticker, industry, ownership_type)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data;
}

export async function saveCompanyBySlug(slug: string, notes = '') {
  if (!supabase) return { data: null, error: new Error('Supabase is not configured.') };
  const user = await getVerifiedUser();
  if (!user) return { data: null, error: new Error('Not signed in.') };

  const { data: company, error: findErr } = await supabase
    .from('companies')
    .select('id')
    .eq('slug', slug)
    .maybeSingle();

  if (findErr || !company) {
    return { data: null, error: findErr ?? new Error('Company record not found in database.') };
  }

  return supabase
    .from('saved_companies')
    .upsert(
      { user_id: user.id, company_id: company.id, notes: notes.slice(0, 1000) },
      { onConflict: 'user_id,company_id' }
    )
    .select('*')
    .single();
}

export async function updateSavedCompanyNotes(savedId: string, notes: string) {
  if (!supabase) return { data: null, error: new Error('Supabase is not configured.') };
  const user = await getVerifiedUser();
  if (!user) return { data: null, error: new Error('Not signed in.') };
  return supabase
    .from('saved_companies')
    .update({ notes: notes.slice(0, 1000) })
    .eq('id', savedId)
    .eq('user_id', user.id)
    .select('*')
    .single();
}

export async function removeSavedCompany(savedId: string) {
  if (!supabase) return { error: null };
  const user = await getVerifiedUser();
  if (!user) return { error: new Error('Not signed in.') };
  return supabase.from('saved_companies').delete().eq('id', savedId).eq('user_id', user.id);
}
