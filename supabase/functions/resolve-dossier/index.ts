import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const DEFAULT_USER_AGENT = 'BizJargonResearchApp/2.0 (https://bizjargon.pages.dev; contact: admin@bizjargon.app)';
const SEC_USER_AGENT = Deno.env.get('SEC_USER_AGENT')?.trim() || DEFAULT_USER_AGENT;
const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY')?.trim() || '';
const GEMINI_MODEL = Deno.env.get('GEMINI_MODEL')?.trim() || 'gemini-2.5-flash';
const COMPANIES_HOUSE_API_KEY = Deno.env.get('COMPANIES_HOUSE_API_KEY')?.trim() || '';
const EDINET_API_KEY = Deno.env.get('EDINET_API_KEY')?.trim() || '';

const ALLOWED_ORIGINS_ENV = (Deno.env.get('ALLOWED_ORIGINS') || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const VALID_JARGON_IDS = new Set([
  'revenue', 'arr', 'mrr', 'gross-margin', 'operating-margin', 'net-margin', 'ebitda',
  'cogs', 'yoy', 'fcf', 'burn-rate', 'runway', 'cac', 'ltv', 'ltv-cac', 'churn', 'nrr',
  'arpu', 'mau', 'take-rate', 'tpv', 'roi', 'rule-of-40', 'market-cap', 'valuation',
  'pe-ratio', 'rd-ratio', 'moat',
]);

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
  JPY: '¥',
  CHF: 'CHF ',
  SEK: 'SEK ',
  DKK: 'DKK ',
  NOK: 'NOK ',
  CAD: 'C$',
  AUD: 'A$',
  CNY: '¥',
  HKD: 'HK$',
  KRW: '₩',
  SGD: 'S$',
  BRL: 'R$',
};

function isAllowedOrigin(origin: string | null): string {
  if (!origin) return 'http://localhost:5173';
  if (
    origin === 'http://localhost:5173' ||
    origin === 'http://127.0.0.1:5173' ||
    origin === 'http://localhost:4173' ||
    ALLOWED_ORIGINS_ENV.includes(origin) ||
    /^https:\/\/[a-z0-9-]+\.pages\.dev$/i.test(origin)
  ) {
    return origin;
  }
  return ALLOWED_ORIGINS_ENV[0] || 'http://localhost:5173';
}

function corsHeadersFor(req: Request): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': isAllowedOrigin(req.headers.get('origin')),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

function jsonResponse(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeadersFor(req), 'Content-Type': 'application/json' },
  });
}

function getAdminClient() {
  const url = Deno.env.get('SUPABASE_URL');
  const rawSecrets = Deno.env.get('SUPABASE_SECRET_KEYS');
  let key: string | undefined;
  if (rawSecrets) {
    try {
      const parsed = JSON.parse(rawSecrets) as Record<string, string>;
      key = parsed['default'];
    } catch {
      key = undefined;
    }
  }
  if (!key) key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function normalizeQuery(q: string): string {
  return q.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100) || 'company';
}

function cleanCompanyName(s: string): string {
  return s
    .toLowerCase()
    .replace(/^the\s+/, '')
    .replace(/[-.,/()]/g, ' ')
    .replace(/\b(inc|incorporated|corp|corporation|co|company|plc|ltd|limited|llc|sa|se|ag|gmbh|nv|bv|ab|as|oyj|kk|pvt|private|holdings|group)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripHtml(input: string): string {
  return input
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}

async function sha256Short(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 6500): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

function formatMoney(value: number, currencyCode = 'USD'): string {
  const sym = CURRENCY_SYMBOLS[currencyCode] || `${currencyCode} `;
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (currencyCode === 'INR') {
    // 1 crore = 1e7 INR
    const crores = abs / 1e7;
    if (crores >= 1000) return `${sign}₹${Math.round(crores).toLocaleString('en-IN')} Cr`;
    if (crores >= 1) return `${sign}₹${crores.toFixed(1)} Cr`;
  }
  if (abs >= 1e12) return `${sign}${sym}${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}${sym}${(abs / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `${sign}${sym}${(abs / 1e6).toFixed(1)}M`;
  return `${sign}${sym}${abs.toLocaleString('en-US')}`;
}

function detectSector(text: string): string {
  const t = text.toLowerCase();
  if (/\b(semiconductor|chip|gpu|processor|intel|amd|qualcomm|broadcom|tsmc|asml)\b/.test(t)) return 'semiconductors';
  if (/\b(bank|banking|payment|fintech|credit card|visa|mastercard|paypal|brokerage|insurance)\b/.test(t)) return 'fintech';
  if (/\b(software|cloud|saas|database|cybersecurity|enterprise|it services|consulting|salesforce|adobe|oracle|infosys|tcs|wipro)\b/.test(t)) return 'software';
  if (/\b(stream|streaming|music|film|television|entertainment|media|gaming|video game)\b/.test(t)) return 'streaming';
  if (/\b(retail|supermarket|store|apparel|clothing|footwear|beverage|restaurant|coffee|grocery|nike|walmart|luxury)\b/.test(t)) return 'retail';
  if (/\b(e-commerce|marketplace|online retail|delivery|logistics|shopify|ebay)\b/.test(t)) return 'ecommerce';
  if (/\b(automotive|car|vehicle|electric vehicle|ev|motor|airline|aerospace)\b/.test(t)) return 'automotive';
  if (/\b(advertising|advertiser|social media|search engine)\b/.test(t)) return 'advertising';
  if (/\b(hardware|smartphone|electronics|computer|consumer device)\b/.test(t)) return 'hardware';
  return 'general';
}

function buildDynamicJargon(sector: string, hasFiling: boolean, currency: string) {
  const bySector: Record<string, Array<{ termId: string; application: string; status?: string }>> = {
    software: [
      { termId: 'operating-margin', application: 'Software and IT services scale profitably when delivery costs grow slower than contracts.' },
      { termId: 'gross-margin', application: 'Measures revenue left after direct engineering or cloud hosting costs.' },
      { termId: 'arr', application: 'Recurring annual contracts stabilize revenue compared with one-off project work.' },
      { termId: 'nrr', application: 'Shows whether existing clients expand their spending faster than others leave.' },
    ],
    fintech: [
      { termId: 'net-margin', application: 'Banks and payment firms focus on net spread/fees rather than raw gross flow.' },
      { termId: 'tpv', application: 'Payment volume is much larger than actual net revenue — never confuse the two.' },
      { termId: 'take-rate', application: 'Small percentage fees on massive transaction flow compound into substantial revenue.' },
      { termId: 'moat', application: 'Trust, licensing, and switching costs protect regulated financial institutions.' },
    ],
    retail: [
      { termId: 'gross-margin', application: 'Shows how much markup remains after sourcing inventory or manufacturing goods.' },
      { termId: 'cogs', application: 'Merchandise, raw materials, and freight make up the largest direct cost bucket.' },
      { termId: 'net-margin', application: 'Retail often succeeds on high inventory turnover rather than wide percentage margins.' },
    ],
    ecommerce: [
      { termId: 'tpv', application: 'Marketplaces track gross merchandise volume alongside their own fee revenue.' },
      { termId: 'take-rate', application: 'Commission and fulfillment fees show how much of each order the platform retains.' },
      { termId: 'cac', application: 'Profitable growth requires repeat order value to exceed customer acquisition cost.' },
    ],
    semiconductors: [
      { termId: 'rd-ratio', application: 'Next-generation chips require substantial continuous R&D spending.' },
      { termId: 'gross-margin', application: 'Reflects pricing power against wafer fabrication, memory, and packaging costs.' },
      { termId: 'moat', application: 'Patents, software ecosystems, and supply-chain lead times defend margins.' },
    ],
    automotive: [
      { termId: 'cogs', application: 'Batteries, steel, labor, and plant depreciation dominate direct vehicle costs.' },
      { termId: 'operating-margin', application: 'Shows how resilient profits remain during price cuts or demand slowdowns.' },
      { termId: 'fcf', application: 'Factory expansion consumes heavy capital, making Free Cash Flow essential.' },
    ],
    streaming: [
      { termId: 'mau', application: 'Active audience size powers both subscription funnels and ad reach.' },
      { termId: 'churn', application: 'Retaining subscribers matters as much as signing up new listeners or viewers.' },
      { termId: 'arpu', application: 'Tracks average revenue generated per active user or paying subscriber.' },
    ],
    advertising: [
      { termId: 'mau', application: 'Larger active audiences attract stronger advertiser demand.' },
      { termId: 'arpu', application: 'Better ad targeting lifts revenue per user without charging consumers directly.' },
      { termId: 'roi', application: 'Advertisers keep spending only when campaigns return profitable sales.' },
    ],
    hardware: [
      { termId: 'gross-margin', application: 'Balances component/manufacturing cost against brand pricing power.' },
      { termId: 'rd-ratio', application: 'Ongoing engineering keeps product lines competitive across upgrade cycles.' },
      { termId: 'moat', application: 'Pairing devices with recurring software or services lifts customer loyalty.' },
    ],
    general: [
      { termId: 'revenue', application: `Start with total reported sales (${currency}) before subtracting any expenses.` },
      { termId: 'operating-margin', application: 'Measures core operating profit per unit of sales.' },
      { termId: 'moat', application: 'Ask what stops a competitor from replicating this company’s position.' },
    ],
  };

  const list = [...(bySector[sector] || bySector.general)];
  if (hasFiling) {
    list.unshift({
      termId: 'yoy',
      application: 'Compare the latest audited annual filing directly against the prior fiscal year.',
    });
  } else {
    list.push({
      termId: 'valuation',
      application: 'Without audited filings retrieved here, avoid estimating valuation from headlines.',
      status: 'unavailable',
    });
  }
  return list.slice(0, 5);
}

/* ---------------- Adapter: GLEIF (Free, Keyless, CC0, 60 req/min) ---------------- */
interface GleifResult {
  lei: string;
  legalName: string;
  countryCode: string | null;
  jurisdiction: string | null;
  status: string | null;
  city: string | null;
  url: string;
}

async function fetchGleif(companyName: string, knownLei?: string | null): Promise<GleifResult | null> {
  try {
    const endpoint = knownLei && /^[A-Z0-9]{20}$/.test(knownLei)
      ? `https://api.gleif.org/api/v1/lei-records/${knownLei}`
      : `https://api.gleif.org/api/v1/lei-records?filter[fulltext]=${encodeURIComponent(companyName)}&page[size]=5`;
    const res = await fetchWithTimeout(endpoint, {
      headers: { Accept: 'application/vnd.api+json', 'User-Agent': SEC_USER_AGENT },
    }, 5500);
    if (!res.ok) return null;
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : json?.data ? [json.data] : [];
    if (list.length === 0) return null;

    const targetClean = cleanCompanyName(companyName);
    const chosen = knownLei
      ? list[0]
      : list.find((item: any) => cleanCompanyName(item?.attributes?.entity?.legalName?.name || '') === targetClean) ||
        list.find((item: any) =>
          cleanCompanyName(item?.attributes?.entity?.legalName?.name || '').startsWith(targetClean) &&
          item?.attributes?.entity?.status === 'ACTIVE'
        );
    if (!chosen) return null;

    const ent = chosen.attributes?.entity;
    const lei = String(chosen.id || '').toUpperCase();
    if (lei.length !== 20) return null;
    return {
      lei,
      legalName: ent?.legalName?.name || companyName,
      countryCode: ent?.legalAddress?.country || null,
      jurisdiction: ent?.jurisdiction || ent?.legalAddress?.country || null,
      status: ent?.status || null,
      city: ent?.legalAddress?.city || null,
      url: `https://search.gleif.org/#/record/${lei}`,
    };
  } catch {
    return null;
  }
}

/* ---------------- Adapter: ESEF / filings.xbrl.org (Free, Open JSON API) ---------------- */
interface EsefResult {
  title: string;
  periodEnd: string | null;
  country: string | null;
  url: string;
  viewerUrl: string | null;
}

async function fetchEsefByLei(lei: string | null): Promise<EsefResult | null> {
  if (!lei || !/^[A-Z0-9]{20}$/.test(lei)) return null;
  try {
    const res = await fetchWithTimeout(
      `https://filings.xbrl.org/api/filings?filter[entity.identifier]=${encodeURIComponent(lei)}&sort=-period_end&page[size]=1`,
      { headers: { Accept: 'application/vnd.api+json', 'User-Agent': SEC_USER_AGENT } },
      5500
    );
    if (!res.ok) return null;
    const json = await res.json();
    const filing = Array.isArray(json?.data) ? json.data[0] : null;
    if (!filing) return null;
    const attr = filing.attributes || {};
    const reportUrl = attr.report_url
      ? `https://filings.xbrl.org${attr.report_url}`
      : `https://filings.xbrl.org/api/filings/${filing.id}`;
    return {
      title: `ESEF Annual Financial Report (${attr.period_end || 'Latest'})`,
      periodEnd: attr.period_end || null,
      country: attr.country || null,
      url: `https://filings.xbrl.org/?entity=${lei}`,
      viewerUrl: reportUrl,
    };
  } catch {
    return null;
  }
}

/* ---------------- Adapter: UK Companies House (Free API key, OGL v3.0) ---------------- */
interface UkRegistryResult {
  companyNumber: string;
  title: string;
  status: string;
  incorporatedOn: string | null;
  url: string;
}

async function fetchCompaniesHouse(name: string): Promise<UkRegistryResult | null> {
  if (!COMPANIES_HOUSE_API_KEY) return null;
  try {
    const auth = btoa(`${COMPANIES_HOUSE_API_KEY}:`);
    const res = await fetchWithTimeout(
      `https://api.company-information.service.gov.uk/search/companies?q=${encodeURIComponent(name)}&items_per_page=3`,
      { headers: { Authorization: `Basic ${auth}`, Accept: 'application/json' } },
      5000
    );
    if (!res.ok) return null;
    const json = await res.json();
    const items = Array.isArray(json?.items) ? json.items : [];
    const targetClean = cleanCompanyName(name);
    const match =
      items.find((i: any) => cleanCompanyName(i.title || '') === targetClean) ||
      items.find((i: any) => i.company_status === 'active');
    if (!match?.company_number) return null;
    return {
      companyNumber: match.company_number,
      title: match.title || name,
      status: match.company_status || 'unknown',
      incorporatedOn: match.date_of_creation || null,
      url: `https://find-and-update.company-information.service.gov.uk/company/${match.company_number}`,
    };
  } catch {
    return null;
  }
}

/* ---------------- Adapter: SEC EDGAR (us-gaap + ifrs-full, multi-currency, strict matching) ---------------- */
interface EdgarTickerEntry {
  cik_str: number;
  ticker: string;
  title: string;
}

interface EdgarPoint {
  year: number;
  value: number;
  end: string;
  filed: string;
  form: string;
  currency: string;
}

let cachedTickers: EdgarTickerEntry[] | null = null;
let cachedTickersAt = 0;

async function getEdgarTickers(): Promise<EdgarTickerEntry[]> {
  const now = Date.now();
  if (cachedTickers && now - cachedTickersAt < 1000 * 60 * 60 * 6) return cachedTickers;
  const res = await fetchWithTimeout('https://www.sec.gov/files/company_tickers.json', {
    headers: { 'User-Agent': SEC_USER_AGENT, Accept: 'application/json' },
  }, 6000);
  if (!res.ok) return [];
  const data = (await res.json()) as Record<string, EdgarTickerEntry>;
  cachedTickers = Object.values(data);
  cachedTickersAt = now;
  return cachedTickers;
}

function pickAnnualSeriesMultiTax(
  facts: Record<string, any>,
  specs: Array<{ ns: 'us-gaap' | 'ifrs-full'; tags: string[] }>
): { points: EdgarPoint[]; taxonomy: string; currency: string } {
  for (const spec of specs) {
    const nsObj = facts?.[spec.ns];
    if (!nsObj) continue;
    for (const tag of spec.tags) {
      const unitsObj = nsObj[tag]?.units;
      if (!unitsObj || typeof unitsObj !== 'object') continue;
      // Prefer USD, then any ISO 3-letter currency unit (EUR, GBP, INR, JPY, CHF, etc.)
      const currencyKeys = Object.keys(unitsObj).filter((u) => /^[A-Z]{3}$/.test(u));
      if (currencyKeys.length === 0) continue;
      currencyKeys.sort((a, b) => (a === 'USD' ? -1 : b === 'USD' ? 1 : (unitsObj[b]?.length || 0) - (unitsObj[a]?.length || 0)));
      const chosenCurrency = currencyKeys[0];
      const items = unitsObj[chosenCurrency];
      if (!Array.isArray(items) || items.length === 0) continue;

      const byYear = new Map<number, EdgarPoint>();
      for (const item of items) {
        if (item.form !== '10-K' && item.form !== '10-K/A' && item.form !== '20-F' && item.form !== '20-F/A' && item.form !== '40-F') continue;
        if (typeof item.val !== 'number' || !item.end) continue;
        if (item.start) {
          const days = (new Date(item.end).getTime() - new Date(item.start).getTime()) / (1000 * 60 * 60 * 24);
          if (days < 330 || days > 395) continue;
        }
        const endYear = Number(String(item.end).slice(0, 4));
        if (!Number.isFinite(endYear) || endYear < 1990) continue;
        const existing = byYear.get(endYear);
        if (!existing || item.filed > existing.filed) {
          byYear.set(endYear, {
            year: endYear,
            value: item.val,
            end: item.end,
            filed: item.filed || '',
            form: item.form,
            currency: chosenCurrency,
          });
        }
      }
      const sorted = Array.from(byYear.values()).sort((a, b) => a.year - b.year).slice(-5);
      if (sorted.length > 0) {
        return { points: sorted, taxonomy: spec.ns === 'ifrs-full' ? 'IFRS' : 'US-GAAP', currency: chosenCurrency };
      }
    }
  }
  return { points: [], taxonomy: 'Unknown', currency: 'USD' };
}

async function fetchEdgarStrict(legalName: string, ticker?: string | null, countryCode?: string | null) {
  try {
    const tickers = await getEdgarTickers();
    if (tickers.length === 0) return null;

    const targetClean = cleanCompanyName(legalName);
    let match: EdgarTickerEntry | undefined;

    // 1. Exact ticker match (trust ticker if explicitly US-listed or matches cleaned name word)
    if (ticker) {
      const candidate = tickers.find((t) => t.ticker.toUpperCase() === ticker.toUpperCase());
      if (candidate) {
        const candClean = cleanCompanyName(candidate.title);
        if (!countryCode || countryCode === 'US' || candClean === targetClean || candClean.includes(targetClean) || targetClean.includes(candClean)) {
          match = candidate;
        }
      }
    }

    // 2. Strict exact cleaned legal name match only (NO loose substring fallback!)
    if (!match && targetClean.length >= 3) {
      match = tickers.find((t) => cleanCompanyName(t.title) === targetClean);
    }

    if (!match) return null;

    const cikPadded = String(match.cik_str).padStart(10, '0');
    const factsRes = await fetchWithTimeout(`https://data.sec.gov/api/xbrl/companyfacts/CIK${cikPadded}.json`, {
      headers: { 'User-Agent': SEC_USER_AGENT, Accept: 'application/json' },
    }, 6500);
    if (!factsRes.ok) return null;
    const factsJson = (await factsRes.json()) as any;
    const facts = factsJson?.facts || {};

    const revenue = pickAnnualSeriesMultiTax(facts, [
      { ns: 'us-gaap', tags: ['RevenueFromContractWithCustomerExcludingAssessedTax', 'Revenues', 'SalesRevenueNet', 'RevenueFromContractWithCustomerIncludingAssessedTax'] },
      { ns: 'ifrs-full', tags: ['Revenue', 'RevenueFromContractsWithCustomers'] },
    ]);
    const grossProfit = pickAnnualSeriesMultiTax(facts, [
      { ns: 'us-gaap', tags: ['GrossProfit'] },
      { ns: 'ifrs-full', tags: ['GrossProfit'] },
    ]);
    const operatingIncome = pickAnnualSeriesMultiTax(facts, [
      { ns: 'us-gaap', tags: ['OperatingIncomeLoss'] },
      { ns: 'ifrs-full', tags: ['ProfitLossFromOperatingActivities'] },
    ]);
    const netIncome = pickAnnualSeriesMultiTax(facts, [
      { ns: 'us-gaap', tags: ['NetIncomeLoss', 'ProfitLoss'] },
      { ns: 'ifrs-full', tags: ['ProfitLossAttributableToOwnersOfParent', 'ProfitLoss'] },
    ]);
    const cash = pickAnnualSeriesMultiTax(facts, [
      { ns: 'us-gaap', tags: ['CashAndCashEquivalentsAtCarryingValue', 'CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents'] },
      { ns: 'ifrs-full', tags: ['CashAndCashEquivalents'] },
    ]);
    const totalAssets = pickAnnualSeriesMultiTax(facts, [
      { ns: 'us-gaap', tags: ['Assets'] },
      { ns: 'ifrs-full', tags: ['Assets'] },
    ]);
    const equity = pickAnnualSeriesMultiTax(facts, [
      { ns: 'us-gaap', tags: ['StockholdersEquity', 'StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest'] },
      { ns: 'ifrs-full', tags: ['EquityAttributableToOwnersOfParent', 'Equity'] },
    ]);
    const rd = pickAnnualSeriesMultiTax(facts, [
      { ns: 'us-gaap', tags: ['ResearchAndDevelopmentExpense'] },
      { ns: 'ifrs-full', tags: ['ResearchAndDevelopmentExpense'] },
    ]);

    return {
      ticker: match.ticker,
      title: factsJson.entityName || match.title,
      cik: cikPadded,
      taxonomy: revenue.taxonomy,
      currency: revenue.currency,
      edgarUrl: `https://www.sec.gov/edgar/browse/?CIK=${cikPadded}`,
      series: {
        revenue: revenue.points,
        grossProfit: grossProfit.points,
        operatingIncome: operatingIncome.points,
        netIncome: netIncome.points,
        cash: cash.points,
        totalAssets: totalAssets.points,
        equity: equity.points,
        rd: rd.points,
      },
    };
  } catch {
    return null;
  }
}

/* ---------------- Grounded Gemini Free-Tier Synthesis (strictly prose, NEVER numbers) ---------------- */
interface GroundedSynthesis {
  oneLiner: string;
  businessModelLabel: string;
  businessModelSummary: string;
  moneySteps: Array<{ step: string; title: string; detail: string }>;
  products: Array<{ name: string; category: string; summary: string }>;
  jargonLinks: Array<{ termId: string; application: string }>;
  beginnerTakeaways: string[];
}

async function synthesizeWithGeminiFree(
  admin: ReturnType<typeof getAdminClient>,
  input: {
    name: string;
    industry: string;
    countryCode: string | null;
    currency: string;
    summaryExtract: string;
    metricHighlights: string[];
  }
): Promise<{ result: GroundedSynthesis | null; mode: 'gemini_free' | 'deterministic'; model: string | null }> {
  if (!GEMINI_API_KEY || !admin) {
    return { result: null, mode: 'deterministic', model: null };
  }

  // Hard daily circuit-breaker to stay permanently inside Gemini's free tier
  const { data: allowed } = await admin.rpc('check_rate_limit', {
    p_bucket_key: 'global:gemini:day',
    p_limit: 200,
    p_window_seconds: 86400,
  });
  if (allowed !== true) {
    return { result: null, mode: 'deterministic', model: null };
  }

  const prompt = `You are BizJargon's plain-English business analyst. Using ONLY the verified public context below, return strictly valid JSON matching this schema:
{
  "oneLiner": "1 crisp sentence explaining what the company does",
  "businessModelLabel": "3-5 word label e.g. Subscription Cloud + Ads",
  "businessModelSummary": "2 short plain-English sentences explaining how it makes money",
  "moneySteps": [{"step":"01","title":"2-4 words","detail":"1 short sentence"}, {"step":"02",...}, {"step":"03",...}],
  "products": [{"name":"...","category":"1-2 words","summary":"1 short sentence"}], // 2 to 4 real products from context only
  "jargonLinks": [{"termId":"one of allowed IDs","application":"1 sentence tying term to this company"}], // 3 to 5 items
  "beginnerTakeaways": ["3 short plain-English bullet takeaways"]
}

RULES:
- NEVER invent, estimate, or round any financial figure not explicitly present in VERIFIED METRICS below.
- If no metrics are present, say financials are unavailable in public feeds rather than guessing.
- jargonLinks[].termId MUST be from: ${Array.from(VALID_JARGON_IDS).join(', ')}.

COMPANY: ${input.name}
INDUSTRY: ${input.industry}
COUNTRY: ${input.countryCode || 'Unknown'}
CURRENCY: ${input.currency}
PUBLIC SUMMARY: ${input.summaryExtract.slice(0, 1400)}
VERIFIED METRICS: ${input.metricHighlights.length > 0 ? input.metricHighlights.join('; ') : 'None retrieved — do NOT invent numbers.'}`;

  try {
    const res = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
            maxOutputTokens: 700,
          },
        }),
      },
      9000
    );
    if (!res.ok) return { result: null, mode: 'deterministic', model: null };
    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof rawText !== 'string') return { result: null, mode: 'deterministic', model: null };

    const parsed = JSON.parse(rawText) as Partial<GroundedSynthesis>;
    if (
      !parsed?.oneLiner ||
      !parsed?.businessModelLabel ||
      !parsed?.businessModelSummary ||
      !Array.isArray(parsed.moneySteps) ||
      parsed.moneySteps.length < 2 ||
      !Array.isArray(parsed.products) ||
      parsed.products.length < 1
    ) {
      return { result: null, mode: 'deterministic', model: null };
    }

    const cleanJargon = (Array.isArray(parsed.jargonLinks) ? parsed.jargonLinks : [])
      .filter((j) => j && VALID_JARGON_IDS.has(String(j.termId)) && typeof j.application === 'string')
      .slice(0, 5);

    return {
      mode: 'gemini_free',
      model: GEMINI_MODEL,
      result: {
        oneLiner: String(parsed.oneLiner).slice(0, 240),
        businessModelLabel: String(parsed.businessModelLabel).slice(0, 60),
        businessModelSummary: String(parsed.businessModelSummary).slice(0, 420),
        moneySteps: parsed.moneySteps.slice(0, 3).map((s, idx) => ({
          step: String(idx + 1).padStart(2, '0'),
          title: String(s.title || `Step ${idx + 1}`).slice(0, 60),
          detail: String(s.detail || '').slice(0, 240),
        })),
        products: parsed.products.slice(0, 4).map((p) => ({
          name: String(p.name || input.name).slice(0, 80),
          category: String(p.category || 'Core').slice(0, 40),
          summary: String(p.summary || '').slice(0, 220),
        })),
        jargonLinks: cleanJargon,
        beginnerTakeaways: (Array.isArray(parsed.beginnerTakeaways) ? parsed.beginnerTakeaways : [])
          .map((t) => String(t).slice(0, 240))
          .slice(0, 3),
      },
    };
  } catch {
    return { result: null, mode: 'deterministic', model: null };
  }
}

/* ---------------- Wikidata helpers ---------------- */
async function fetchWikidataLabel(id: string): Promise<string | null> {
  if (!/^Q\d+$/.test(id)) return null;
  try {
    const res = await fetchWithTimeout(
      `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${id}&props=labels&languages=en&format=json`,
      { headers: { 'User-Agent': SEC_USER_AGENT } },
      4500
    );
    if (!res.ok) return null;
    const json = await res.json();
    return json?.entities?.[id]?.labels?.en?.value || null;
  } catch {
    return null;
  }
}

function getClaimString(claims: any, prop: string): string | null {
  const arr = claims?.[prop];
  if (!Array.isArray(arr) || arr.length === 0) return null;
  const val = arr[0]?.mainsnak?.datavalue?.value;
  if (!val) return null;
  if (typeof val === 'string') return val;
  if (typeof val?.time === 'string') {
    const m = val.time.match(/\+(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);
    if (!m) return null;
    if (m[2] && m[2] !== '00' && m[3] && m[3] !== '00') return `${m[1]}-${m[2]}-${m[3]}`;
    return m[1];
  }
  if (typeof val?.amount === 'string') {
    const n = Number(val.amount);
    if (!Number.isNaN(n)) return n.toLocaleString('en-US');
  }
  return null;
}

function getClaimEntityId(claims: any, prop: string): string | null {
  const arr = claims?.[prop];
  if (!Array.isArray(arr) || arr.length === 0) return null;
  const preferred = arr.find((c: any) => c.rank === 'preferred') || arr[0];
  return preferred?.mainsnak?.datavalue?.value?.id || null;
}

async function fetchWikidataIso2(countryEntityId: string | null): Promise<string | null> {
  if (!countryEntityId || !/^Q\d+$/.test(countryEntityId)) return null;
  try {
    const res = await fetchWithTimeout(
      `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${countryEntityId}&props=claims&format=json`,
      { headers: { 'User-Agent': SEC_USER_AGENT } },
      4000
    );
    if (!res.ok) return null;
    const json = await res.json();
    const iso = getClaimString(json?.entities?.[countryEntityId]?.claims, 'P297');
    return iso && iso.length === 2 ? iso.toUpperCase() : null;
  } catch {
    return null;
  }
}

/* ---------------- In-flight deduplication ---------------- */
const inFlight = new Map<string, Promise<unknown>>();

Deno.serve(async (req: Request) => {
  const startedAt = Date.now();
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeadersFor(req) });
  }
  if (req.method !== 'POST') {
    return jsonResponse(req, { status: 'error', message: 'Use POST with JSON body { "query": "..." }.' }, 405);
  }

  let query = '';
  try {
    const body = await req.json();
    query = typeof body?.query === 'string' ? body.query.trim() : '';
  } catch {
    return jsonResponse(req, { status: 'error', message: 'Invalid JSON request body.' }, 400);
  }

  if (query.length < 2 || query.length > 80) {
    return jsonResponse(req, { status: 'error', message: 'Enter a company name between 2 and 80 characters.' }, 400);
  }

  const normalized = normalizeQuery(query);
  const slugGuess = slugify(query);
  const admin = getAdminClient();

  const logFetch = async (info: {
    resolvedSlug?: string | null;
    countryCode?: string | null;
    cacheHit: boolean;
    rateLimited?: boolean;
    adaptersUsed: string[];
    interpretationMode?: string | null;
    status: string;
    errorCode?: string | null;
  }) => {
    if (!admin) return;
    try {
      await admin.from('dossier_fetch_logs').insert({
        query_normalized: normalized.slice(0, 120),
        resolved_slug: info.resolvedSlug ?? null,
        country_code: info.countryCode ?? null,
        cache_hit: info.cacheHit,
        rate_limited: Boolean(info.rateLimited),
        adapters_used: info.adaptersUsed,
        interpretation_mode: info.interpretationMode ?? null,
        latency_ms: Date.now() - startedAt,
        status: info.status,
        error_code: info.errorCode ?? null,
      });
    } catch {
      // Non-fatal observability write
    }
  };

  // 1. Per-IP minute rate limit (hashed IP, zero PII stored)
  if (admin) {
    const rawIp = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
    const ipHash = await sha256Short(rawIp);
    const { data: ipAllowed } = await admin.rpc('check_rate_limit', {
      p_bucket_key: `ip:${ipHash}:min`,
      p_limit: 20,
      p_window_seconds: 60,
    });
    if (ipAllowed === false) {
      await logFetch({ cacheHit: false, rateLimited: true, adaptersUsed: [], status: 'rate-limited', errorCode: 'IP_MIN_LIMIT' });
      return jsonResponse(req, { status: 'error', message: 'Too many requests. Please wait a minute and try again.' }, 429);
    }
  }

  // 2. Check alias table + fresh Supabase cache FIRST (zero external API calls!)
  if (admin) {
    const nowIso = new Date().toISOString();

    const { data: aliasRow } = await admin
      .from('company_aliases')
      .select('company_id')
      .eq('alias_normalized', normalized)
      .limit(1)
      .maybeSingle();

    let cachedRow: any = null;
    if (aliasRow?.company_id) {
      const { data } = await admin
        .from('generated_dossiers')
        .select('id, payload, interpretation_mode')
        .eq('company_id', aliasRow.company_id)
        .gt('expires_at', nowIso)
        .order('generated_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      cachedRow = data;
    }

    if (!cachedRow) {
      const { data } = await admin
        .from('generated_dossiers')
        .select('id, payload, interpretation_mode')
        .or(`cache_key.eq.curated:${slugGuess},cache_key.eq.live:${slugGuess},query_normalized.eq.${normalized}`)
        .gt('expires_at', nowIso)
        .order('generated_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      cachedRow = data;
    }

    if (cachedRow?.payload) {
      await admin.rpc('increment_dossier_hit', { p_dossier_id: cachedRow.id });
      await logFetch({
        resolvedSlug: cachedRow.payload?.id ?? null,
        cacheHit: true,
        adaptersUsed: ['supabase-cache'],
        interpretationMode: cachedRow.interpretation_mode,
        status: 'ok',
      });
      return jsonResponse(req, { status: 'ok', company: cachedRow.payload, cached: true });
    }

    // 3. Protect ₹0 external free-tier quotas for uncached live lookups
    const { data: globalAllowed } = await admin.rpc('check_rate_limit', {
      p_bucket_key: 'global:live:day',
      p_limit: 500,
      p_window_seconds: 86400,
    });
    if (globalAllowed === false) {
      await logFetch({ cacheHit: false, rateLimited: true, adaptersUsed: [], status: 'rate-limited', errorCode: 'GLOBAL_DAY_CAP' });
      return jsonResponse(
        req,
        {
          status: 'error',
          message: 'Daily live research limit reached to keep BizJargon 100% free. Curated and cached companies remain available.',
        },
        429
      );
    }
  }

  // 4. Deduplicate concurrent in-flight lookups for the exact same normalized query
  const runPipeline = async () => {
    const adaptersUsed: string[] = [];

    const searchRes = await fetchWithTimeout(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query + ' company')}&srlimit=6&format=json`,
      { headers: { 'User-Agent': SEC_USER_AGENT } },
      6000
    );
    adaptersUsed.push('wikipedia');
    if (!searchRes.ok) {
      return { httpStatus: 502, body: { status: 'error', message: 'Public verification service returned an error.' }, adaptersUsed, resolvedSlug: null, countryCode: null, interpretationMode: null };
    }
    const searchJson = await searchRes.json();
    const hits: Array<{ title: string; snippet: string }> = searchJson?.query?.search || [];

    if (hits.length === 0) {
      return {
        httpStatus: 200,
        body: { status: 'not-found', message: `We couldn't verify a company matching "${query}" in public sources.`, candidates: [] },
        adaptersUsed,
        resolvedSlug: null,
        countryCode: null,
        interpretationMode: null,
      };
    }

    const qLower = query.toLowerCase();
    const bestHit =
      hits.find((h) => h.title.toLowerCase() === qLower) ||
      hits.find((h) => cleanCompanyName(h.title) === cleanCompanyName(query)) ||
      hits.find((h) => h.title.toLowerCase().startsWith(qLower)) ||
      hits.find((h) =>
        /company|corporation|inc\.|corp\.|ltd\.|plc|group|bank|technologies|motors|airlines|retail|software|payments|founded|headquartered|public/i.test(
          stripHtml(h.snippet) + ' ' + h.title
        )
      ) ||
      hits[0];

    const summaryRes = await fetchWithTimeout(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(bestHit.title)}`,
      { headers: { 'User-Agent': SEC_USER_AGENT } },
      6000
    );
    if (!summaryRes.ok) {
      return { httpStatus: 502, body: { status: 'error', message: 'Unable to read public company summary.' }, adaptersUsed, resolvedSlug: null, countryCode: null, interpretationMode: null };
    }
    const summary = await summaryRes.json();

    if (summary.type === 'disambiguation') {
      const filteredCandidates = hits
        .filter((h) => {
          const tLower = h.title.toLowerCase();
          const snip = stripHtml(h.snippet).toLowerCase();
          return (
            tLower !== String(summary.title || '').toLowerCase() &&
            tLower !== qLower &&
            !snip.includes('may refer to') &&
            !/\b(cruise ship|passenger ship|vessel|warship|album|song|single|novel|book|film|movie|television series|tv series|episode|video game|fictional|mountain|peak|hill|river|lake|city|town|village|county|airport|aircraft|rocket|person|actor|athlete)\b/.test(
              snip
            )
          );
        })
        .slice(0, 5)
        .map((h) => ({ id: h.title, name: h.title, description: stripHtml(h.snippet), source: 'wikipedia' }));

      return {
        httpStatus: 200,
        body: {
          status: filteredCandidates.length > 0 ? 'ambiguous' : 'not-found',
          message:
            filteredCandidates.length > 0
              ? `"${query}" matches multiple topics. Pick the company you want to research:`
              : `We couldn't identify a specific company matching "${query}". Try the full legal company name or stock ticker.`,
          candidates: filteredCandidates,
        },
        adaptersUsed,
        resolvedSlug: null,
        countryCode: null,
        interpretationMode: null,
      };
    }

    const descLower = String(summary.description || '').toLowerCase();
    const isObviouslyNotCompany = /\b(cruise ship|passenger ship|vessel|warship|album|song|single|novel|book|film|movie|television series|tv series|episode|video game|fictional|mountain|peak|hill|river|lake|city|town|village|county|airport|aircraft|rocket|person|actor|athlete)\b/.test(
      descLower
    );
    const combinedText = `${summary.title || ''} ${summary.description || ''} ${summary.extract || ''}`;
    const looksLikeCompany =
      !isObviouslyNotCompany &&
      /company|corporation|multinational|enterprise|manufacturer|retailer|bank|fintech|provider|firm|airline|startup|conglomerate|subsidiary|brand|business|software|semiconductor|publicly traded|inc\.|corp\.|llc|plc|s\.a\.|ag\b|gmbh|n\.v\.|limited|pvt/i.test(
        combinedText
      );

    if (!looksLikeCompany) {
      return {
        httpStatus: 200,
        body: {
          status: 'not-found',
          message: `"${summary.title}" doesn't look like a verified business or company.`,
          candidates: hits
            .slice(0, 3)
            .filter((h) => h.title !== summary.title)
            .map((h) => ({ id: h.title, name: h.title, description: stripHtml(h.snippet), source: 'wikipedia' })),
        },
        adaptersUsed,
        resolvedSlug: null,
        countryCode: null,
        interpretationMode: null,
      };
    }

    // Wikidata structured enrichment (exchange label, country ISO2, ISIN, LEI, ticker, CEO, HQ, employees)
    let founded = 'Unavailable';
    let headquarters = 'Unavailable';
    let ceo = 'Unavailable';
    let industry = summary.description || 'Verified public entity';
    let website = '';
    let employees = 'Unavailable';
    let ticker: string | null = null;
    let exchangeLabel: string | null = null;
    let countryCode: string | null = null;
    let isin: string | null = null;
    let lei: string | null = null;
    let wikidataUrl = '';
    const entityId: string | undefined = summary.wikibase_item;

    if (entityId) {
      adaptersUsed.push('wikidata');
      wikidataUrl = `https://www.wikidata.org/wiki/${entityId}`;
      try {
        const wdRes = await fetchWithTimeout(
          `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${entityId}&props=claims&format=json`,
          { headers: { 'User-Agent': SEC_USER_AGENT } },
          5500
        );
        if (wdRes.ok) {
          const wdJson = await wdRes.json();
          const claims = wdJson?.entities?.[entityId]?.claims || {};
          founded = getClaimString(claims, 'P571') || 'Unavailable';
          website = getClaimString(claims, 'P856') || '';
          isin = getClaimString(claims, 'P946');
          lei = getClaimString(claims, 'P1278');
          const empStr = getClaimString(claims, 'P1128');
          if (empStr) employees = `${empStr} (Wikidata public record)`;

          const exchId = getClaimEntityId(claims, 'P414');
          const countryId = getClaimEntityId(claims, 'P17');

          const [hqLabel, ceoLabel, indLabel, exLabel, iso2] = await Promise.all([
            fetchWikidataLabel(getClaimEntityId(claims, 'P159') || ''),
            fetchWikidataLabel(getClaimEntityId(claims, 'P169') || ''),
            fetchWikidataLabel(getClaimEntityId(claims, 'P452') || ''),
            fetchWikidataLabel(exchId || ''),
            fetchWikidataIso2(countryId),
          ]);
          if (hqLabel) headquarters = hqLabel;
          if (ceoLabel) ceo = ceoLabel;
          if (indLabel) industry = indLabel;
          if (exLabel) exchangeLabel = exLabel;
          if (iso2) countryCode = iso2;

          const p414 = claims?.P414;
          if (Array.isArray(p414)) {
            for (const c of p414) {
              const tVal = c?.qualifiers?.P249?.[0]?.datavalue?.value;
              if (typeof tVal === 'string' && tVal.length > 0 && tVal.length <= 12) {
                ticker = tVal.toUpperCase();
                break;
              }
            }
          }
        }
      } catch {
        // Non-fatal
      }
    }

    // Global entity verification via GLEIF (free, keyless, CC0) + SEC strict + ESEF + UK Companies House
    const [gleif, edgar] = await Promise.all([
      fetchGleif(summary.title || query, lei),
      fetchEdgarStrict(summary.title || query, ticker, countryCode),
    ]);
    if (gleif) {
      adaptersUsed.push('gleif');
      if (!lei) lei = gleif.lei;
      if (!countryCode && gleif.countryCode) countryCode = gleif.countryCode;
    }

    const [esef, ukReg] = await Promise.all([
      lei ? fetchEsefByLei(lei) : Promise.resolve(null),
      countryCode === 'GB' && COMPANIES_HOUSE_API_KEY ? fetchCompaniesHouse(summary.title || query) : Promise.resolve(null),
    ]);
    if (esef) adaptersUsed.push('esef-xbrl');
    if (ukReg) adaptersUsed.push('companies-house-uk');
    if (countryCode === 'JP' && EDINET_API_KEY) adaptersUsed.push('edinet-configured');

    const revSeries = edgar?.series?.revenue || [];
    const opSeries = edgar?.series?.operatingIncome || [];
    const netSeries = edgar?.series?.netIncome || [];
    const grossSeries = edgar?.series?.grossProfit || [];
    const cashSeries = edgar?.series?.cash || [];
    const assetsSeries = edgar?.series?.totalAssets || [];
    const eqSeries = edgar?.series?.equity || [];
    const rdSeries = edgar?.series?.rd || [];

    const hasEdgar = Boolean(edgar && revSeries.length > 0);
    if (hasEdgar) adaptersUsed.push('sec-edgar');
    if (edgar?.ticker && !ticker) ticker = edgar.ticker;

    const reportingCurrency = hasEdgar && edgar?.currency
      ? edgar.currency
      : countryCode === 'IN'
        ? 'INR'
        : countryCode === 'GB'
          ? 'GBP'
          : countryCode === 'JP'
            ? 'JPY'
            : ['DE', 'FR', 'NL', 'ES', 'IT', 'IE', 'BE', 'FI', 'AT', 'PT'].includes(countryCode || '')
              ? 'EUR'
              : 'USD';
    const currencySymbol = CURRENCY_SYMBOLS[reportingCurrency] || `${reportingCurrency} `;

    const latestRev = revSeries[revSeries.length - 1];
    const prevRev = revSeries.length >= 2 ? revSeries[revSeries.length - 2] : undefined;
    const latestGross = grossSeries[grossSeries.length - 1];
    const latestOp = opSeries[opSeries.length - 1];
    const latestNet = netSeries[netSeries.length - 1];
    const latestCash = cashSeries[cashSeries.length - 1];
    const latestAssets = assetsSeries[assetsSeries.length - 1];
    const latestEq = eqSeries[eqSeries.length - 1];
    const latestRd = rdSeries[rdSeries.length - 1];

    const keyMetrics: any[] = [];
    const balanceSheet: any[] = [];
    const annualSeries: any[] = [];
    const metricHighlights: string[] = [];

    if (hasEdgar && latestRev) {
      const yoy = prevRev && prevRev.value !== 0 ? ((latestRev.value - prevRev.value) / Math.abs(prevRev.value)) * 100 : null;
      const revDisplay = formatMoney(latestRev.value, reportingCurrency);
      metricHighlights.push(`Annual Revenue (${latestRev.form}, ended ${latestRev.end}): ${revDisplay}`);
      keyMetrics.push({
        id: 'rev',
        label: 'Annual Revenue',
        value: revDisplay,
        rawNumber: Number((latestRev.value / 1e9).toFixed(2)),
        unit: `${reportingCurrency} billions`,
        period: `FY${latestRev.year} (${latestRev.form}, ended ${latestRev.end})`,
        status: 'verified',
        changeLabel: yoy !== null ? `${yoy >= 0 ? '+' : ''}${yoy.toFixed(1)}% YoY` : undefined,
        changeDirection: yoy === null ? undefined : yoy > 0 ? 'up' : yoy < 0 ? 'down' : 'flat',
        plainNote: `Extracted from SEC EDGAR ${edgar!.taxonomy} XBRL ${latestRev.form} filing (filed ${latestRev.filed}).`,
        sourceId: 'sec-edgar',
        relatedJargonId: 'revenue',
      });
      if (latestGross) {
        const gm = (latestGross.value / latestRev.value) * 100;
        const gDisp = formatMoney(latestGross.value, reportingCurrency);
        metricHighlights.push(`Gross Profit: ${gDisp} (${gm.toFixed(1)}% margin)`);
        keyMetrics.push({
          id: 'gross',
          label: 'Gross Profit',
          value: gDisp,
          period: `FY${latestGross.year}`,
          status: 'verified',
          changeLabel: `${gm.toFixed(1)}% margin`,
          changeDirection: 'flat',
          plainNote: 'Revenue left after direct product/service costs.',
          sourceId: 'sec-edgar',
          relatedJargonId: 'gross-margin',
        });
      }
      if (latestOp) {
        const om = (latestOp.value / latestRev.value) * 100;
        const oDisp = formatMoney(latestOp.value, reportingCurrency);
        metricHighlights.push(`Operating Income: ${oDisp} (${om.toFixed(1)}% margin)`);
        keyMetrics.push({
          id: 'opinc',
          label: 'Operating Income',
          value: oDisp,
          period: `FY${latestOp.year}`,
          status: 'verified',
          changeLabel: `${om.toFixed(1)}% margin`,
          changeDirection: latestOp.value >= 0 ? 'up' : 'down',
          plainNote: 'Core business profit before interest and income taxes.',
          sourceId: 'sec-edgar',
          relatedJargonId: 'operating-margin',
        });
      }
      if (latestNet) {
        const nm = (latestNet.value / latestRev.value) * 100;
        const nDisp = formatMoney(latestNet.value, reportingCurrency);
        metricHighlights.push(`Net Income: ${nDisp} (${nm.toFixed(1)}% net margin)`);
        keyMetrics.push({
          id: 'netinc',
          label: 'Net Income',
          value: nDisp,
          period: `FY${latestNet.year}`,
          status: 'verified',
          changeLabel: `${nm.toFixed(1)}% net margin`,
          changeDirection: latestNet.value >= 0 ? 'up' : 'down',
          plainNote: 'Bottom-line profit (or loss) after taxes and all expenses.',
          sourceId: 'sec-edgar',
          relatedJargonId: 'net-margin',
        });
      }
      if (latestCash) {
        balanceSheet.push({
          id: 'cash', label: 'Cash & Equivalents', value: formatMoney(latestCash.value, reportingCurrency),
          period: `FY${latestCash.year}`, status: 'verified',
          plainNote: 'Liquid cash on the balance sheet from the latest annual filing.', sourceId: 'sec-edgar',
        });
      }
      if (latestAssets) {
        balanceSheet.push({
          id: 'assets', label: 'Total Assets', value: formatMoney(latestAssets.value, reportingCurrency),
          period: `FY${latestAssets.year}`, status: 'verified',
          plainNote: 'Everything the company owns (cash, property, inventory, receivables).', sourceId: 'sec-edgar',
        });
      }
      if (latestEq) {
        balanceSheet.push({
          id: 'equity', label: 'Stockholders’ Equity', value: formatMoney(latestEq.value, reportingCurrency),
          period: `FY${latestEq.year}`, status: 'verified',
          plainNote: 'Assets minus liabilities — book value belonging to shareholders.', sourceId: 'sec-edgar',
        });
      }
      if (latestRd) {
        const rdPct = (latestRd.value / latestRev.value) * 100;
        balanceSheet.push({
          id: 'rd', label: 'R&D Expense', value: formatMoney(latestRd.value, reportingCurrency),
          period: `FY${latestRd.year} (${rdPct.toFixed(1)}% of rev)`, status: 'verified',
          plainNote: 'Investment in developing new products and technology.', sourceId: 'sec-edgar', relatedJargonId: 'rd-ratio',
        });
      }
      const opByYear = new Map(opSeries.map((p) => [p.year, p.value]));
      const netByYear = new Map(netSeries.map((p) => [p.year, p.value]));
      for (const r of revSeries) {
        annualSeries.push({
          period: `FY${r.year}`,
          revenue: Number((r.value / 1e9).toFixed(2)),
          operatingIncome: opByYear.has(r.year) ? Number(((opByYear.get(r.year) as number) / 1e9).toFixed(2)) : undefined,
          netIncome: netByYear.has(r.year) ? Number(((netByYear.get(r.year) as number) / 1e9).toFixed(2)) : undefined,
        });
      }
    } else {
      const regHint =
        countryCode === 'IN'
          ? 'India’s NSE, BSE, SEBI, and MCA21 portals do not offer free open public REST APIs for automated financial pulls.'
          : esef
            ? 'An official European ESEF report link is provided on Sources; inline XBRL line-item parsing is pending.'
            : 'No free official structured filing feed returned annual figures for this company.';
      keyMetrics.push(
        {
          id: 'rev', label: 'Annual Revenue', value: 'Unavailable', period: 'Not retrieved', status: 'unavailable',
          plainNote: `${regHint} BizJargon never fabricates revenue.`, relatedJargonId: 'revenue',
        },
        {
          id: 'netinc', label: 'Profit / Net Income', value: 'Unavailable', period: 'Not retrieved', status: 'unavailable',
          plainNote: 'Review the company’s official Investor Relations or local exchange portal linked on Sources.', relatedJargonId: 'net-margin',
        }
      );
      balanceSheet.push({
        id: 'bs-unavail', label: 'Balance Sheet Snapshot', value: 'Unavailable', period: 'Not retrieved', status: 'unavailable',
        plainNote: 'Structured balance sheet figures were unavailable via free official APIs.',
      });
    }

    keyMetrics.push(
      {
        id: 'mcap', label: 'Live Market Cap', value: 'Unavailable', period: 'Live quote required', status: 'unavailable',
        plainNote: 'BizJargon operates on strictly free public sources without a paid real-time stock feed.', relatedJargonId: 'market-cap',
      },
      {
        id: 'cac', label: 'CAC / LTV / Churn', value: 'Unavailable', period: 'Not disclosed', status: 'unavailable',
        plainNote: 'Unit economics like CAC and LTV are rarely published inside standard annual filings.', relatedJargonId: 'cac',
      }
    );

    // Sources ordered by authority tier
    const sources: any[] = [];
    if (hasEdgar && edgar?.edgarUrl) {
      sources.push({
        id: 'sec-edgar', title: `${edgar.title} XBRL Company Facts (${edgar.taxonomy})`, publisher: 'U.S. SEC EDGAR',
        type: 'SEC Filing', covers: `Audited multi-year financials in ${reportingCurrency}`, period: `Up to FY${latestRev?.year}`,
        status: 'verified', url: edgar.edgarUrl,
      });
    }
    if (esef) {
      sources.push({
        id: 'esef', title: esef.title, publisher: 'filings.xbrl.org (ESEF / UKSEF)',
        type: 'Investor Relations', covers: 'Official European/UK Inline XBRL annual report archive',
        period: esef.periodEnd || 'Annual', status: 'verified', url: esef.url,
      });
    }
    if (ukReg) {
      sources.push({
        id: 'uk-ch', title: `${ukReg.title} (${ukReg.companyNumber})`, publisher: 'UK Companies House',
        type: 'Structured Data', covers: `Official UK registry status (${ukReg.status}); OGL v3.0`,
        period: ukReg.incorporatedOn ? `Inc. ${ukReg.incorporatedOn}` : 'Active record', status: 'verified', url: ukReg.url,
      });
    }
    if (gleif) {
      sources.push({
        id: 'gleif', title: `${gleif.legalName} — LEI ${gleif.lei}`, publisher: 'GLEIF (Global LEI Foundation)',
        type: 'Structured Data', covers: `Official legal entity ID & jurisdiction (${gleif.countryCode || 'Global'}); CC0`,
        period: gleif.status || 'Active', status: 'verified', url: gleif.url,
      });
    }
    if (countryCode === 'IN' && ticker) {
      sources.push({
        id: 'in-nse', title: `NSE India — ${summary.title} (${ticker})`, publisher: 'National Stock Exchange of India',
        type: 'Investor Relations', covers: 'Official exchange listing page (browser view only; no open API)',
        period: 'Ongoing', status: 'verified', url: `https://www.nseindia.com/get-quotes/equity?symbol=${encodeURIComponent(ticker)}`,
      });
    }
    if (wikidataUrl) {
      sources.push({
        id: 'wikidata', title: `${summary.title} (${entityId}) Structured Facts`, publisher: 'Wikidata',
        type: 'Structured Data', covers: 'Founded date, HQ, CEO, exchange, ISIN, LEI, employee count',
        period: 'Live lookup', status: 'verified', url: wikidataUrl,
      });
    }
    sources.push({
      id: 'wiki', title: `${summary.title} — Public Encyclopedia Summary`, publisher: 'Wikipedia',
      type: 'Public Encyclopedia', covers: 'Plain-language company verification and background (CC BY-SA)',
      period: 'Live lookup', status: 'verified',
      url: summary.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(bestHit.title)}`,
    });

    const isPublic = Boolean(hasEdgar || ticker || exchangeLabel || isin);
    const sectorKey = detectSector(`${combinedText} ${countryCode === 'IN' ? 'india' : ''}`);
    const extractSentences = String(summary.extract || '').split(/(?<=[.!?])\s+/).filter(Boolean);
    const fallbackOneLiner = extractSentences[0] || summary.description || `${summary.title} verified via public records.`;
    const shortDesc = extractSentences.slice(0, 3).join(' ');

    // Grounded Gemini Free-Tier Synthesis (falls back cleanly to deterministic prose!)
    const synth = await synthesizeWithGeminiFree(admin, {
      name: summary.title,
      industry,
      countryCode,
      currency: reportingCurrency,
      summaryExtract: String(summary.extract || ''),
      metricHighlights,
    });
    if (synth.mode === 'gemini_free') adaptersUsed.push('gemini-free');

    const liveSlug = `live-${slugify(summary.title)}`;
    const dataOrigin = hasEdgar ? 'live-sec' : 'live-wiki';
    const verifiedParts = [
      hasEdgar ? `SEC ${edgar!.taxonomy}` : null,
      gleif ? 'GLEIF LEI' : null,
      ukReg ? 'UK Companies House' : null,
      esef ? 'ESEF' : null,
      !hasEdgar && !gleif && !ukReg ? 'Wikipedia + Wikidata' : null,
    ].filter(Boolean);

    const company = {
      id: liveSlug,
      name: summary.title,
      legalName: gleif?.legalName || edgar?.title || summary.title,
      ticker,
      exchange: exchangeLabel || (hasEdgar ? 'U.S. SEC filer' : isPublic ? 'Publicly listed' : null),
      ownershipType: isPublic ? 'Public' : 'Private',
      industry,
      sectorKey,
      founded,
      headquarters,
      ceo,
      employees,
      website: website || summary.content_urls?.desktop?.page || '',
      logoUrl: summary.thumbnail?.source,
      monogram: (summary.title || 'C').charAt(0).toUpperCase(),
      accentHue: '#164B35',
      oneLiner: synth.result?.oneLiner || fallbackOneLiner,
      quoteSummary:
        hasEdgar && latestRev
          ? `Verified from U.S. SEC EDGAR (${latestRev.form}, ${edgar!.taxonomy}, ended ${latestRev.end}) in ${reportingCurrency}${gleif ? ` · LEI ${gleif.lei}` : ''}.`
          : `Entity verified via ${verifiedParts.join(' + ')}. Structured audited filings were unavailable in free APIs, so missing figures stay blank.`,
      description: shortDesc,
      businessModelLabel: synth.result?.businessModelLabel || industry,
      businessModelSummary: synth.result?.businessModelSummary || fallbackOneLiner,
      moneySteps: synth.result?.moneySteps || [
        { step: '01', title: 'Core offering', detail: summary.description || `Operates within ${industry}.` },
        {
          step: '02',
          title: 'Public financial trail',
          detail: hasEdgar && latestRev
            ? `SEC filings report ${formatMoney(latestRev.value, reportingCurrency)} in FY${latestRev.year} revenue.`
            : 'No free structured filing API returned income statements here — inspect official investor relations on Sources.',
        },
        {
          step: '03',
          title: 'Undisclosed metrics',
          detail: 'Unit economics (CAC, LTV, exact market share) are rarely disclosed and marked unavailable.',
        },
      ],
      products: synth.result?.products || [
        { name: summary.title, category: industry, summary: summary.description || 'See the official website and public filings for product details.' },
      ],
      currency: reportingCurrency,
      currencySymbol,
      fiscalYearLabel: hasEdgar && latestRev ? `FY${latestRev.year} (${latestRev.form}, ended ${latestRev.end})` : 'Annual filing unavailable',
      keyMetrics,
      annualSeries,
      segments: [],
      segmentsNote: 'Product-level segment splits require reading the full annual report notes.',
      balanceSheet,
      marginsNote: hasEdgar
        ? `Figures extracted from SEC EDGAR (${edgar!.taxonomy}, ${reportingCurrency}). Verify one-time items in the full filing.`
        : `No free official API returned audited statements for ${summary.title}${countryCode ? ` (${countryCode})` : ''}.`,
      marketShareNote: {
        status: 'unavailable',
        summary: 'Audited market share figures are rarely disclosed directly and were not retrieved in this lookup.',
      },
      fundingNote: {
        status: hasEdgar || gleif || ukReg ? 'verified' : 'unavailable',
        summary: [
          gleif ? `LEI ${gleif.lei} (${gleif.countryCode || 'Global'})` : null,
          edgar?.cik ? `SEC CIK ${edgar.cik}` : null,
          ukReg ? `UK Co. No. ${ukReg.companyNumber}` : null,
        ]
          .filter(Boolean)
          .join(' · ') || 'Registry ownership and funding history were not retrieved from free public APIs.',
      },
      jargonLinks: synth.result?.jargonLinks.length ? synth.result.jargonLinks : buildDynamicJargon(sectorKey, hasEdgar, reportingCurrency),
      unavailableItems: [
        { metric: 'Live Market Cap & Share Price', reason: 'BizJargon avoids paid real-time quote APIs (₹0 budget).', alternative: ticker ? `Check ${exchangeLabel || 'your exchange'} ticker ${ticker} directly.` : 'Check private funding disclosures.' },
        { metric: 'CAC, LTV & Churn', reason: 'Rarely disclosed in statutory annual filings.', alternative: 'Follow revenue growth and operating margin trends.' },
        ...(!hasEdgar
          ? [{
              metric: 'Audited Financial Statements',
              reason: countryCode === 'IN'
                ? 'India’s NSE/BSE/SEBI/MCA21 do not provide free open public REST APIs.'
                : 'No matching free structured XBRL filing API returned annual statements.',
              alternative: esef ? 'Open the linked ESEF Inline XBRL report on Sources.' : 'Inspect the company’s official Investor Relations page.',
            }]
          : []),
      ],
      sources,
      dataOrigin,
      verifiedAtLabel: `${verifiedParts.join(' + ')} verified`,
      beginnerTakeaways: synth.result?.beginnerTakeaways.length
        ? synth.result.beginnerTakeaways
        : [
            hasEdgar && latestRev
              ? `Verified FY${latestRev.year} revenue of ${formatMoney(latestRev.value, reportingCurrency)} from SEC EDGAR (${edgar!.taxonomy}).`
              : 'Company identity is verified while unretrieved financials remain honestly blank.',
            'Always cross-check headline figures against the linked primary documents on Sources.',
            'Prose explanations use grounded synthesis or deterministic templates — never fabricated numbers.',
          ],
    };

    // Persist to Supabase cache (never overwrite curated rows!)
    if (admin) {
      const ttlDays = hasEdgar ? 7 : 3;
      const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000).toISOString();
      const cacheKey = `live:${slugify(summary.title)}`;

      const { data: existingCurated } = await admin
        .from('companies')
        .select('id, data_origin')
        .eq('slug', slugify(summary.title))
        .maybeSingle();

      if (!existingCurated || existingCurated.data_origin !== 'curated') {
        const { data: companyRow } = await admin
          .from('companies')
          .upsert(
            {
              slug: liveSlug,
              name: company.name,
              legal_name: company.legalName,
              ticker: company.ticker,
              exchange: company.exchange,
              primary_exchange: exchangeLabel,
              ownership_type: company.ownershipType,
              industry: company.industry,
              sector_key: company.sectorKey,
              country_code: countryCode,
              jurisdiction: gleif?.jurisdiction || countryCode,
              lei,
              isin,
              cik: edgar?.cik ?? null,
              accounting_standard: hasEdgar ? edgar!.taxonomy : null,
              source_tier: hasEdgar ? 'primary_filing' : gleif || ukReg ? 'official_registry' : 'encyclopedia',
              founded: company.founded,
              headquarters: company.headquarters,
              ceo: company.ceo,
              employees: company.employees,
              website: company.website,
              logo_url: company.logoUrl ?? null,
              monogram: company.monogram,
              accent_hue: company.accentHue,
              one_liner: company.oneLiner,
              quote_summary: company.quoteSummary,
              description: company.description,
              business_model_label: company.businessModelLabel,
              business_model_summary: company.businessModelSummary,
              currency: company.currency,
              currency_symbol: company.currencySymbol,
              fiscal_year_label: company.fiscalYearLabel,
              margins_note: company.marginsNote,
              segments_note: company.segmentsNote,
              market_share_status: company.marketShareNote.status,
              market_share_summary: company.marketShareNote.summary,
              funding_status: company.fundingNote.status,
              funding_summary: company.fundingNote.summary,
              money_steps: company.moneySteps,
              products: company.products,
              segments: company.segments,
              jargon_links: company.jargonLinks,
              unavailable_items: company.unavailableItems,
              beginner_takeaways: company.beginnerTakeaways,
              data_origin: dataOrigin,
              verified_at_label: company.verifiedAtLabel,
              verified_at: new Date().toISOString(),
            },
            { onConflict: 'slug' }
          )
          .select('id')
          .single();

        if (companyRow?.id) {
          const metricRows = [
            ...keyMetrics.map((m, idx) => ({
              company_id: companyRow.id,
              metric_group: 'key',
              metric_key: m.id,
              label: m.label,
              value_display: m.value,
              raw_number: m.rawNumber ?? null,
              unit: m.unit ?? null,
              period: m.period,
              currency_code: reportingCurrency,
              status: m.status,
              provenance: m.status === 'verified' ? 'verified_fact' : m.status === 'estimate' ? 'estimate' : 'unavailable',
              change_label: m.changeLabel ?? null,
              change_direction: m.changeDirection ?? null,
              plain_note: m.plainNote,
              source_key: m.sourceId ?? null,
              related_jargon_id: m.relatedJargonId ?? null,
              sort_order: idx,
            })),
            ...balanceSheet.map((m, idx) => ({
              company_id: companyRow.id,
              metric_group: 'balance_sheet',
              metric_key: m.id,
              label: m.label,
              value_display: m.value,
              raw_number: m.rawNumber ?? null,
              unit: m.unit ?? null,
              period: m.period,
              currency_code: reportingCurrency,
              status: m.status,
              provenance: m.status === 'verified' ? 'verified_fact' : m.status === 'estimate' ? 'estimate' : 'unavailable',
              change_label: m.changeLabel ?? null,
              change_direction: m.changeDirection ?? null,
              plain_note: m.plainNote,
              source_key: m.sourceId ?? null,
              related_jargon_id: m.relatedJargonId ?? null,
              sort_order: idx,
            })),
          ];
          await admin.from('company_financial_metrics').upsert(metricRows, { onConflict: 'company_id,metric_group,metric_key' });

          if (annualSeries.length > 0) {
            await admin.from('company_annual_series').upsert(
              annualSeries.map((pt) => {
                const fyMatch = String(pt.period).match(/(\d{4})/);
                return {
                  company_id: companyRow.id,
                  period: pt.period,
                  fiscal_year: fyMatch ? Number(fyMatch[1]) : null,
                  currency_code: reportingCurrency,
                  unit_scale: 'billions',
                  revenue: pt.revenue,
                  operating_income: pt.operatingIncome ?? null,
                  net_income: pt.netIncome ?? null,
                  gross_profit: pt.grossProfit ?? null,
                };
              }),
              { onConflict: 'company_id,period' }
            );
          }

          await admin.from('company_sources').upsert(
            sources.map((s, idx) => ({
              company_id: companyRow.id,
              source_key: s.id,
              title: s.title,
              publisher: s.publisher,
              source_type: s.type,
              source_tier:
                s.id === 'sec-edgar' || s.id === 'esef'
                  ? 'primary_filing'
                  : s.id === 'gleif' || s.id === 'uk-ch' || s.id === 'in-nse'
                    ? 'official_registry'
                    : 'encyclopedia',
              covers: s.covers,
              period: s.period,
              status: s.status,
              url: s.url,
              sort_order: idx,
            })),
            { onConflict: 'company_id,source_key' }
          );

          // Store canonical aliases (query, title, ticker, LEI, CIK, ISIN)
          const aliases: Array<{ company_id: string; alias_normalized: string; alias_type: string }> = [
            { company_id: companyRow.id, alias_normalized: normalized, alias_type: 'name' },
            { company_id: companyRow.id, alias_normalized: normalizeQuery(summary.title), alias_type: 'name' },
            { company_id: companyRow.id, alias_normalized: liveSlug, alias_type: 'slug' },
          ];
          if (ticker) aliases.push({ company_id: companyRow.id, alias_normalized: ticker.toLowerCase(), alias_type: 'ticker' });
          if (lei) aliases.push({ company_id: companyRow.id, alias_normalized: lei.toLowerCase(), alias_type: 'lei' });
          if (isin) aliases.push({ company_id: companyRow.id, alias_normalized: isin.toLowerCase(), alias_type: 'isin' });
          if (edgar?.cik) aliases.push({ company_id: companyRow.id, alias_normalized: edgar.cik, alias_type: 'cik' });
          await admin.from('company_aliases').upsert(aliases, { onConflict: 'alias_normalized,alias_type' });

          await admin.from('generated_dossiers').upsert(
            {
              company_id: companyRow.id,
              cache_key: cacheKey,
              query_normalized: normalized,
              data_origin: dataOrigin,
              interpretation_mode: synth.mode,
              interpretation_model: synth.model,
              checked_sources: adaptersUsed,
              payload: company,
              source_count: sources.length,
              hit_count: 1,
              generated_at: new Date().toISOString(),
              expires_at: expiresAt,
            },
            { onConflict: 'cache_key' }
          );
        }
      }
    }

    return {
      httpStatus: 200,
      body: {
        status: 'ok',
        company,
        cached: false,
        interpretationMode: synth.mode,
        sourcesChecked: adaptersUsed,
      },
      adaptersUsed,
      resolvedSlug: liveSlug,
      countryCode,
      interpretationMode: synth.mode,
    };
  };

  try {
    let p = inFlight.get(normalized);
    if (!p) {
      p = runPipeline().finally(() => {
        inFlight.delete(normalized);
      });
      inFlight.set(normalized, p);
    }
    const result = (await p) as any;
    await logFetch({
      resolvedSlug: result.resolvedSlug,
      countryCode: result.countryCode,
      cacheHit: false,
      adaptersUsed: result.adaptersUsed || [],
      interpretationMode: result.interpretationMode,
      status: result.body?.status || 'ok',
    });
    return jsonResponse(req, result.body, result.httpStatus);
  } catch (err: any) {
    await logFetch({ cacheHit: false, adaptersUsed: [], status: 'error', errorCode: 'UNHANDLED' });
    return jsonResponse(req, { status: 'error', message: err?.message || 'Unable to verify company right now.' }, 500);
  }
});
