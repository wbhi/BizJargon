import {
  isSupabaseConfigured,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
  supabase,
} from '../lib/supabase';
import type { CompanyProfile, LookupResult } from '../types/bizjargon';

function normalizeQuery(q: string): string {
  return q
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 100) || 'company'
  );
}

/**
 * Checks canonical aliases (`company_aliases`: ticker, LEI, ISIN, CIK, alternate names)
 * and fresh `generated_dossiers` cache (`expires_at > now()` enforced by RLS too).
 */
export async function getCachedDossier(rawQuery: string): Promise<CompanyProfile | null> {
  if (!supabase) return null;
  const normalized = normalizeQuery(rawQuery);
  const slug = slugify(rawQuery);
  if (!normalized) return null;

  try {
    const nowIso = new Date().toISOString();

    // 1. Canonical alias lookup first (resolves "TCS", "INFY", "Google", "NKE", CIK, LEI, ISIN)
    const { data: aliasRow } = await supabase
      .from('company_aliases')
      .select('company_id')
      .eq('alias_normalized', normalized)
      .limit(1)
      .maybeSingle();

    if (aliasRow?.company_id) {
      const { data: byAlias } = await supabase
        .from('generated_dossiers')
        .select('payload')
        .eq('company_id', aliasRow.company_id)
        .gt('expires_at', nowIso)
        .order('generated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (byAlias?.payload) {
        const payload = byAlias.payload as unknown as CompanyProfile;
        if (payload?.id && payload?.name) return payload;
      }
    }

    // 2. Fallback direct cache key / normalized query lookup
    const { data, error } = await supabase
      .from('generated_dossiers')
      .select('payload')
      .or(`cache_key.eq.curated:${slug},cache_key.eq.live:${slug},query_normalized.eq.${normalized}`)
      .gt('expires_at', nowIso)
      .order('generated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data?.payload) return null;
    const payload = data.payload as unknown as CompanyProfile;
    if (!payload?.id || !payload?.name) return null;
    return payload;
  } catch {
    return null;
  }
}

/**
 * Invokes the authoritative server-side `resolve-dossier` Supabase Edge Function.
 * Enforces rate limits, ₹0 daily circuit breakers, global multi-registry verification
 * (GLEIF, SEC us-gaap/ifrs-full, ESEF, optional UK Companies House / EDINET), and
 * optional grounded Gemini free-tier synthesis.
 */
export async function resolveDossierViaEdge(query: string): Promise<LookupResult | null> {
  if (!isSupabaseConfigured) return null;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 24000);
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/resolve-dossier`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify({ query: query.trim() }),
      signal: controller.signal,
    });
    const data = (await res.json()) as LookupResult;
    if (res.status === 429 && data?.message) {
      return { status: 'error', message: data.message };
    }
    if (!res.ok || !data?.status) return null;
    return data;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Queries the normalized `companies` catalog directly (read-only via RLS).
 */
export async function listCatalogCompanies(limit = 50) {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('companies')
    .select('slug, name, ticker, country_code, currency, industry, ownership_type, data_origin, verified_at_label')
    .order('data_origin', { ascending: true })
    .order('name', { ascending: true })
    .limit(limit);
  if (error || !data) return [];
  return data;
}
