import { findCuratedCompany, matchCuratedSuggestions } from '../data/companies';
import { getCachedDossier, resolveDossierViaEdge } from './dossierRepository';
import type {
  AnnualFinancialPoint,
  CompanyJargonLink,
  CompanyProfile,
  FinancialMetric,
  LookupResult,
  SearchCandidate,
  SourceRef,
} from '../types/bizjargon';

interface WikiSearchHit {
  title: string;
  snippet: string;
  pageid: number;
}

interface EdgarPoint {
  year: number;
  value: number;
  end: string;
  filed: string;
  form: string;
}

interface EdgarResponse {
  found: boolean;
  ticker?: string;
  title?: string;
  cik?: string;
  edgarUrl?: string;
  series?: {
    revenue?: EdgarPoint[];
    grossProfit?: EdgarPoint[];
    operatingIncome?: EdgarPoint[];
    netIncome?: EdgarPoint[];
    cash?: EdgarPoint[];
    totalAssets?: EdgarPoint[];
    totalLiabilities?: EdgarPoint[];
    equity?: EdgarPoint[];
    rd?: EdgarPoint[];
  };
}

function stripHtml(input: string): string {
  return input
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}

function formatBillions(value: number, currencySymbol = '$'): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e12) return `${sign}${currencySymbol}${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}${currencySymbol}${(abs / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `${sign}${currencySymbol}${(abs / 1e6).toFixed(1)}M`;
  return `${sign}${currencySymbol}${abs.toLocaleString('en-US')}`;
}

function detectSector(text: string): CompanyProfile['sectorKey'] {
  const t = text.toLowerCase();
  if (/\b(semiconductor|chip|gpu|processor|intel|amd|qualcomm|broadcom)\b/.test(t)) return 'semiconductors';
  if (/\b(bank|payment|fintech|credit card|visa|mastercard|paypal|brokerage|insurance)\b/.test(t)) return 'fintech';
  if (/\b(software|cloud|saas|database|cybersecurity|enterprise|salesforce|adobe|oracle)\b/.test(t)) return 'software';
  if (/\b(stream|streaming|music|film|television|entertainment|media|gaming|video game)\b/.test(t)) return 'streaming';
  if (/\b(retail|supermarket|store|apparel|clothing|footwear|beverage|restaurant|coffee|grocery|nike|walmart)\b/.test(t)) return 'retail';
  if (/\b(e-commerce|marketplace|online retail|delivery|logistics|shopify|ebay)\b/.test(t)) return 'ecommerce';
  if (/\b(automotive|car|vehicle|electric vehicle|ev|motor|airline|aerospace)\b/.test(t)) return 'automotive';
  if (/\b(advertising|advertiser|social media|search engine)\b/.test(t)) return 'advertising';
  if (/\b(hardware|smartphone|electronics|computer|consumer device)\b/.test(t)) return 'hardware';
  return 'general';
}

function buildDynamicJargon(sector: CompanyProfile['sectorKey'], hasEdgar: boolean): CompanyJargonLink[] {
  const bySector: Record<CompanyProfile['sectorKey'], CompanyJargonLink[]> = {
    software: [
      { termId: 'arr', application: 'Subscription software companies often rely on predictable recurring annual contracts.' },
      { termId: 'gross-margin', application: 'Software typically earns higher gross margins than physical manufacturing or retail.' },
      { termId: 'rule-of-40', application: 'Balances revenue growth speed against profit margin discipline.' },
      { termId: 'nrr', application: 'Shows whether existing customers expand their spending faster than others cancel.' },
    ],
    fintech: [
      { termId: 'tpv', application: 'Total transaction volume is much larger than actual net revenue — never confuse the two.' },
      { termId: 'take-rate', application: 'Small percentage fees on huge payment volume drive top-line revenue.' },
      { termId: 'moat', application: 'Trust, regulation, and merchant integrations create high switching costs.' },
    ],
    retail: [
      { termId: 'gross-margin', application: 'Shows how much markup remains after buying inventory or manufacturing goods.' },
      { termId: 'cogs', application: 'Wholesale merchandise, raw ingredients, and freight make up the largest share of costs.' },
      { termId: 'net-margin', application: 'Retail often wins on high inventory turnover rather than wide percentage margins.' },
    ],
    ecommerce: [
      { termId: 'tpv', application: 'Platforms track total merchandise sold alongside their own fee revenue.' },
      { termId: 'take-rate', application: 'Commission and fulfillment fees determine how much of each order the platform keeps.' },
      { termId: 'cac', application: 'Winning repeat shoppers profitably depends on acquisition cost vs lifetime spend.' },
    ],
    semiconductors: [
      { termId: 'rd-ratio', application: 'Designing next-generation chips demands major ongoing R&D investment.' },
      { termId: 'gross-margin', application: 'Measures pricing power against manufacturing, wafer, and packaging costs.' },
      { termId: 'moat', application: 'Patents, software ecosystems, and supply chain scale defend chip margins.' },
    ],
    automotive: [
      { termId: 'cogs', application: 'Batteries, steel, labor, and plant depreciation weigh heavily on direct vehicle costs.' },
      { termId: 'operating-margin', application: 'Tracks how resilient profits stay when pricing or demand softens.' },
      { termId: 'fcf', application: 'Factory expansion requires heavy capital spending, making Free Cash Flow essential.' },
    ],
    streaming: [
      { termId: 'mau', application: 'Active audience size drives ad reach and subscription conversion.' },
      { termId: 'churn', application: 'Keeping subscribers month after month matters as much as signing up new ones.' },
      { termId: 'arpu', application: 'Measures average revenue earned per active user or paying member.' },
    ],
    advertising: [
      { termId: 'mau', application: 'Larger active audiences attract larger advertising budgets.' },
      { termId: 'arpu', application: 'Higher ad relevance raises revenue per user without charging consumers.' },
      { termId: 'roi', application: 'Advertisers keep spending only when campaigns generate profitable returns.' },
    ],
    hardware: [
      { termId: 'gross-margin', application: 'Hardware margins balance component costs against brand pricing power.' },
      { termId: 'rd-ratio', application: 'Ongoing engineering keeps product generations competitive.' },
      { termId: 'moat', application: 'Pairing devices with services creates stickier customer relationships.' },
    ],
    general: [
      { termId: 'revenue', application: 'Start with total sales before subtracting any expenses.' },
      { termId: 'operating-margin', application: 'Shows how much core profit remains from each sales dollar.' },
      { termId: 'moat', application: 'Ask what stops a rival from copying this company’s offer tomorrow.' },
    ],
  };

  const list = [...bySector[sector]];
  if (hasEdgar) {
    list.unshift({
      termId: 'yoy',
      application: 'Compare the most recent SEC 10-K fiscal year directly against the prior year to gauge momentum.',
    });
  } else {
    list.push({
      termId: 'valuation',
      application: 'Because audited filings were not retrieved here, avoid guessing valuation from headlines.',
      status: 'unavailable',
    });
  }
  return list.slice(0, 6);
}

async function fetchWikidataLabel(id: string): Promise<string | null> {
  if (!/^Q\d+$/.test(id)) return null;
  try {
    const res = await fetch(
      `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${id}&props=labels&languages=en&format=json&origin=*`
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
    const match = val.time.match(/\+(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);
    if (!match) return null;
    if (match[2] && match[2] !== '00' && match[3] && match[3] !== '00') {
      return `${match[1]}-${match[2]}-${match[3]}`;
    }
    return match[1];
  }
  if (typeof val?.amount === 'string') {
    const num = Number(val.amount);
    if (!Number.isNaN(num)) return num.toLocaleString('en-US');
  }
  return null;
}

function getClaimEntityId(claims: any, prop: string): string | null {
  const arr = claims?.[prop];
  if (!Array.isArray(arr) || arr.length === 0) return null;
  // Prefer preferred rank if available
  const preferred = arr.find((c: any) => c.rank === 'preferred') || arr[0];
  return preferred?.mainsnak?.datavalue?.value?.id || null;
}

async function fetchEdgarData(query: string, ticker?: string | null): Promise<EdgarResponse | null> {
  // Local /api/edgar Vite middleware only exists during development.
  // In production (Cloudflare Pages), all SEC EDGAR lookups run through Supabase Edge Functions.
  if (!import.meta.env.DEV) {
    return null;
  }
  try {
    const params = new URLSearchParams();
    if (ticker) params.set('ticker', ticker);
    params.set('q', query);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);
    const res = await fetch(`/api/edgar?${params.toString()}`, { signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as EdgarResponse;
    return data?.found ? data : null;
  } catch {
    return null;
  }
}

export async function lookupCompany(rawQuery: string): Promise<LookupResult> {
  const query = rawQuery.trim();
  if (!query) {
    return {
      status: 'error',
      message: 'Please enter a company name or stock ticker (for example, Apple, Stripe, or Nike).',
    };
  }
  if (query.length < 2) {
    return {
      status: 'error',
      message: 'Enter at least 2 characters so BizJargon can verify the right company.',
    };
  }

  // 1. Check Supabase canonical alias + fresh cache FIRST (enables DB updates without redeploys)
  const cached = await getCachedDossier(query);
  if (cached) {
    return { status: 'ok', company: cached };
  }

  // 2. Fallback to bundled curated verified profiles if offline / cache unavailable
  const curated = findCuratedCompany(query);
  if (curated) {
    return { status: 'ok', company: curated };
  }

  // 3. Authoritative server-side global verification & caching via Supabase Edge Function
  const edgeResult = await resolveDossierViaEdge(query);
  if (edgeResult && edgeResult.status === 'ok' && edgeResult.company) {
    return edgeResult;
  }
  if (edgeResult && (edgeResult.status === 'ambiguous' || edgeResult.status === 'not-found')) {
    return edgeResult;
  }
  if (edgeResult && edgeResult.status === 'error' && edgeResult.message?.toLowerCase().includes('limit')) {
    return edgeResult;
  }

  // 4. Offline resilience fallback: browser Wikipedia API + local /api/edgar middleware
  try {
    const searchRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        query + ' company'
      )}&srlimit=6&format=json&origin=*`
    );
    if (!searchRes.ok) {
      throw new Error('Public verification service returned an error.');
    }
    const searchJson = await searchRes.json();
    const hits: WikiSearchHit[] = searchJson?.query?.search || [];

    if (hits.length === 0) {
      const fallbacks = matchCuratedSuggestions(query);
      return {
        status: 'not-found',
        message: `We couldn't verify a company matching "${query}" in public sources. Check the spelling or try a full corporate name.`,
        candidates: fallbacks.map((c) => ({
          id: c.id,
          name: c.name,
          description: c.industry,
          source: 'curated',
          ticker: c.ticker,
        })),
      };
    }

    // Also run direct exact search without "company" suffix in case the query is already exact (e.g. "Nike, Inc.")
    const qLower = query.toLowerCase();
    const bestHit =
      hits.find((h) => h.title.toLowerCase() === qLower) ||
      hits.find((h) => h.title.toLowerCase().startsWith(qLower)) ||
      hits.find((h) =>
        /company|corporation|inc\.|corp\.|ltd\.|plc|group|bank|technologies|motors|airlines|retail|software|payments|founded|headquartered|public/i.test(
          stripHtml(h.snippet) + ' ' + h.title
        )
      ) ||
      hits[0];

    const summaryRes = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(bestHit.title)}`
    );
    if (!summaryRes.ok) {
      throw new Error('Unable to read public company summary.');
    }
    const summary = await summaryRes.json();

    if (summary.type === 'disambiguation') {
      const candidates: SearchCandidate[] = hits
        .filter((h) => {
          const tLower = h.title.toLowerCase();
          const snip = stripHtml(h.snippet).toLowerCase();
          return (
            tLower !== String(summary.title || '').toLowerCase() &&
            tLower !== qLower &&
            !snip.includes('may refer to') &&
            !/cruise ship|vessel|album|song|novel|video game|movie|film|tv series|episode|mountain|peak/.test(snip)
          );
        })
        .slice(0, 5)
        .map((h) => ({
          id: h.title,
          name: h.title,
          description: stripHtml(h.snippet),
          source: 'wikipedia',
        }));
      return {
        status: 'ambiguous',
        message: `"${query}" matches multiple topics. Pick the company you want to research:`,
        candidates,
      };
    }

    // Check if the summary is plausibly a business/company/organization
    const descLower = String(summary.description || '').toLowerCase();
    const isObviouslyNotCompany = /\b(cruise ship|passenger ship|vessel|warship|album|song|single|novel|book|film|movie|television series|video game|fictional|mountain|peak|hill|river|lake|city|town|village|county|airport|aircraft|rocket|person|actor|athlete)\b/.test(
      descLower
    );
    const combinedText = `${summary.title || ''} ${summary.description || ''} ${summary.extract || ''}`;
    const looksLikeCompany =
      !isObviouslyNotCompany &&
      /company|corporation|multinational|enterprise|manufacturer|retailer|bank|fintech|provider|firm|airline|startup|conglomerate|subsidiary|brand|business|software|semiconductor|publicly traded|inc\.|corp\.|llc|plc|s\.a\.|ag\b|gmbh|n\.v\.|limited|pvt/i.test(
        combinedText
      );

    if (!looksLikeCompany) {
      const curatedFallbacks = matchCuratedSuggestions('').slice(0, 4);
      const wikiCandidates: SearchCandidate[] = hits
        .slice(0, 3)
        .filter((h) => h.title !== summary.title)
        .map((h) => ({
          id: h.title,
          name: h.title,
          description: stripHtml(h.snippet),
          source: 'wikipedia',
        }));
      return {
        status: 'not-found',
        message: `"${summary.title}" doesn't look like a verified business or company. Try searching a company name or ticker symbol.`,
        candidates: [
          ...wikiCandidates,
          ...curatedFallbacks.map((c) => ({
            id: c.id,
            name: c.name,
            description: c.industry,
            source: 'curated' as const,
            ticker: c.ticker,
          })),
        ].slice(0, 5),
      };
    }

    // 3. Enrich from Wikidata if wikibase_item exists
    let founded = 'Unavailable';
    let headquarters = 'Unavailable';
    let ceo = 'Unavailable';
    let industry = summary.description || 'Verified public entity';
    let website = '';
    let employees = 'Unavailable';
    let ticker: string | null = null;
    let wikidataUrl = '';

    const entityId: string | undefined = summary.wikibase_item;
    if (entityId) {
      wikidataUrl = `https://www.wikidata.org/wiki/${entityId}`;
      try {
        const wdRes = await fetch(
          `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${entityId}&props=claims&format=json&origin=*`
        );
        if (wdRes.ok) {
          const wdJson = await wdRes.json();
          const claims = wdJson?.entities?.[entityId]?.claims || {};

          founded = getClaimString(claims, 'P571') || 'Unavailable';
          website = getClaimString(claims, 'P856') || '';
          const empStr = getClaimString(claims, 'P1128');
          if (empStr) employees = `${empStr} (Wikidata public record)`;

          const hqId = getClaimEntityId(claims, 'P159');
          const ceoId = getClaimEntityId(claims, 'P169');
          const indId = getClaimEntityId(claims, 'P452');

          const [hqLabel, ceoLabel, indLabel] = await Promise.all([
            hqId ? fetchWikidataLabel(hqId) : Promise.resolve(null),
            ceoId ? fetchWikidataLabel(ceoId) : Promise.resolve(null),
            indId ? fetchWikidataLabel(indId) : Promise.resolve(null),
          ]);

          if (hqLabel) headquarters = hqLabel;
          if (ceoLabel) ceo = ceoLabel;
          if (indLabel) industry = indLabel;

          // Ticker may sit as qualifier P249 on P414 stock exchange claim
          const p414 = claims?.P414;
          if (Array.isArray(p414)) {
            for (const c of p414) {
              const tVal = c?.qualifiers?.P249?.[0]?.datavalue?.value;
              if (typeof tVal === 'string' && tVal.length > 0 && tVal.length <= 6) {
                ticker = tVal.toUpperCase();
                break;
              }
            }
          }
        }
      } catch {
        // Non-fatal: continue with verified Wikipedia summary
      }
    }

    // 4. Attempt live SEC EDGAR XBRL lookup via local server proxy
    const edgar = await fetchEdgarData(summary.title || query, ticker);
    const revSeries = edgar?.series?.revenue || [];
    const opSeries = edgar?.series?.operatingIncome || [];
    const netSeries = edgar?.series?.netIncome || [];
    const grossSeries = edgar?.series?.grossProfit || [];
    const cashSeries = edgar?.series?.cash || [];
    const assetsSeries = edgar?.series?.totalAssets || [];
    const eqSeries = edgar?.series?.equity || [];
    const rdSeries = edgar?.series?.rd || [];

    const hasEdgar = Boolean(edgar && revSeries.length > 0);
    if (edgar?.ticker && !ticker) ticker = edgar.ticker;

    const latestRev = revSeries[revSeries.length - 1];
    const prevRev = revSeries.length >= 2 ? revSeries[revSeries.length - 2] : undefined;
    const latestGross = grossSeries[grossSeries.length - 1];
    const latestOp = opSeries[opSeries.length - 1];
    const latestNet = netSeries[netSeries.length - 1];
    const latestCash = cashSeries[cashSeries.length - 1];
    const latestAssets = assetsSeries[assetsSeries.length - 1];
    const latestEq = eqSeries[eqSeries.length - 1];
    const latestRd = rdSeries[rdSeries.length - 1];

    const keyMetrics: FinancialMetric[] = [];
    const balanceSheet: FinancialMetric[] = [];
    const annualSeries: AnnualFinancialPoint[] = [];

    if (hasEdgar && latestRev) {
      const yoy =
        prevRev && prevRev.value !== 0
          ? ((latestRev.value - prevRev.value) / Math.abs(prevRev.value)) * 100
          : null;

      keyMetrics.push({
        id: 'rev',
        label: 'Annual Revenue',
        value: formatBillions(latestRev.value, '$'),
        rawNumber: Number((latestRev.value / 1e9).toFixed(2)),
        period: `FY${latestRev.year} (${latestRev.form})`,
        status: 'verified',
        changeLabel: yoy !== null ? `${yoy >= 0 ? '+' : ''}${yoy.toFixed(1)}% YoY` : undefined,
        changeDirection: yoy === null ? undefined : yoy > 0 ? 'up' : yoy < 0 ? 'down' : 'flat',
        plainNote: `Pulled directly from SEC EDGAR XBRL ${latestRev.form} filing (ended ${latestRev.end}).`,
        sourceId: 'sec-edgar',
        relatedJargonId: 'revenue',
      });

      if (latestGross) {
        const gm = (latestGross.value / latestRev.value) * 100;
        keyMetrics.push({
          id: 'gross',
          label: 'Gross Profit',
          value: formatBillions(latestGross.value, '$'),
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
        keyMetrics.push({
          id: 'opinc',
          label: 'Operating Income',
          value: formatBillions(latestOp.value, '$'),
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
        keyMetrics.push({
          id: 'netinc',
          label: 'Net Income',
          value: formatBillions(latestNet.value, '$'),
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
          id: 'cash',
          label: 'Cash & Equivalents',
          value: formatBillions(latestCash.value, '$'),
          period: `FY${latestCash.year}`,
          status: 'verified',
          plainNote: 'Liquid cash on the balance sheet from the latest annual filing.',
          sourceId: 'sec-edgar',
        });
      }
      if (latestAssets) {
        balanceSheet.push({
          id: 'assets',
          label: 'Total Assets',
          value: formatBillions(latestAssets.value, '$'),
          period: `FY${latestAssets.year}`,
          status: 'verified',
          plainNote: 'Everything the company owns (cash, factories, inventory, receivables).',
          sourceId: 'sec-edgar',
        });
      }
      if (latestEq) {
        balanceSheet.push({
          id: 'equity',
          label: 'Stockholders’ Equity',
          value: formatBillions(latestEq.value, '$'),
          period: `FY${latestEq.year}`,
          status: 'verified',
          plainNote: 'Assets minus liabilities — book value belonging to owners.',
          sourceId: 'sec-edgar',
        });
      }
      if (latestRd) {
        const rdPct = (latestRd.value / latestRev.value) * 100;
        balanceSheet.push({
          id: 'rd',
          label: 'R&D Expense',
          value: formatBillions(latestRd.value, '$'),
          period: `FY${latestRd.year} (${rdPct.toFixed(1)}% of rev)`,
          status: 'verified',
          plainNote: 'Money invested into inventing new products and technology.',
          sourceId: 'sec-edgar',
          relatedJargonId: 'rd-ratio',
        });
      }

      // Build aligned annual chart points
      const opByYear = new Map(opSeries.map((p) => [p.year, p.value]));
      const netByYear = new Map(netSeries.map((p) => [p.year, p.value]));
      for (const r of revSeries) {
        annualSeries.push({
          period: `FY${r.year}`,
          revenue: Number((r.value / 1e9).toFixed(2)),
          operatingIncome: opByYear.has(r.year)
            ? Number(((opByYear.get(r.year) as number) / 1e9).toFixed(2))
            : undefined,
          netIncome: netByYear.has(r.year)
            ? Number(((netByYear.get(r.year) as number) / 1e9).toFixed(2))
            : undefined,
        });
      }
    } else {
      keyMetrics.push(
        {
          id: 'rev',
          label: 'Annual Revenue',
          value: 'Unavailable',
          period: 'Not retrieved',
          status: 'unavailable',
          plainNote: 'No matching U.S. SEC EDGAR 10-K/20-F XBRL filing was retrieved. BizJargon never invents revenue.',
          relatedJargonId: 'revenue',
        },
        {
          id: 'netinc',
          label: 'Profit / Net Income',
          value: 'Unavailable',
          period: 'Not retrieved',
          status: 'unavailable',
          plainNote: 'Check the company’s official investor relations page or local stock exchange filings.',
          relatedJargonId: 'net-margin',
        }
      );
      balanceSheet.push({
        id: 'bs-unavail',
        label: 'Balance Sheet Snapshot',
        value: 'Unavailable',
        period: 'Not retrieved',
        status: 'unavailable',
        plainNote: 'Audited balance sheet figures were unavailable for this lookup.',
      });
    }

    keyMetrics.push(
      {
        id: 'mcap',
        label: 'Live Market Cap',
        value: 'Unavailable',
        period: 'Live quote required',
        status: 'unavailable',
        plainNote: 'BizJargon does not connect to a paid real-time stock feed; market cap changes every second.',
        relatedJargonId: 'market-cap',
      },
      {
        id: 'cac',
        label: 'CAC / LTV / Churn',
        value: 'Unavailable',
        period: 'Not disclosed',
        status: 'unavailable',
        plainNote: 'Unit economics like CAC and LTV are rarely published in standard annual filings.',
        relatedJargonId: 'cac',
      }
    );

    const sources: SourceRef[] = [
      {
        id: 'wiki',
        title: `${summary.title} — Public Encyclopedia Summary`,
        publisher: 'Wikipedia',
        type: 'Public Encyclopedia',
        covers: 'Company verification, overview, and background',
        period: 'Live lookup',
        status: 'verified',
        url: summary.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(bestHit.title)}`,
      },
    ];

    if (wikidataUrl) {
      sources.push({
        id: 'wikidata',
        title: `${summary.title} (${entityId}) Structured Facts`,
        publisher: 'Wikidata',
        type: 'Structured Data',
        covers: 'Founded date, HQ, CEO, industry, website, employee count',
        period: 'Live lookup',
        status: 'verified',
        url: wikidataUrl,
      });
    }

    if (hasEdgar && edgar?.edgarUrl) {
      sources.push({
        id: 'sec-edgar',
        title: `${edgar.title || summary.title} XBRL Company Facts`,
        publisher: 'U.S. SEC EDGAR',
        type: 'SEC Filing',
        covers: 'Audited multi-year revenue, income, cash & balance sheet facts',
        period: `Up to FY${latestRev?.year}`,
        status: 'verified',
        url: edgar.edgarUrl,
      });
    }

    const sectorKey = detectSector(combinedText);
    const extractSentences = String(summary.extract || '')
      .split(/(?<=[.!?])\s+/)
      .filter(Boolean);
    const oneLiner = extractSentences[0] || summary.description || `${summary.title} verified via public records.`;
    const shortDesc = extractSentences.slice(0, 3).join(' ');

    const company: CompanyProfile = {
      id: `live-${summary.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name: summary.title,
      legalName: edgar?.title || summary.title,
      ticker,
      exchange: ticker ? 'Publicly listed' : null,
      ownershipType: hasEdgar || ticker ? 'Public' : 'Private',
      industry,
      sectorKey,
      founded,
      headquarters,
      ceo,
      employees,
      website: website || summary.content_urls?.desktop?.page || '',
      logoUrl: summary.thumbnail?.source,
      monogram: (summary.title || 'C').charAt(0).toUpperCase(),
      accentHue: '#0f5c4d',
      oneLiner,
      quoteSummary:
        hasEdgar && latestRev
          ? `Verified directly from U.S. SEC EDGAR filings (${latestRev.form}, ended ${latestRev.end}) paired with public Wikipedia & Wikidata records.`
          : 'Verified company identity via Wikipedia & Wikidata. Live audited financial filings were unavailable, so BizJargon leaves missing numbers blank instead of guessing.',
      description: shortDesc,
      businessModelLabel: industry,
      businessModelSummary: oneLiner,
      moneySteps: [
        { step: '01', title: 'Core offering', detail: summary.description || `Operates within ${industry}.` },
        {
          step: '02',
          title: 'Public financial trail',
          detail: hasEdgar && latestRev
            ? `SEC filings show ${formatBillions(latestRev.value)} in FY${latestRev.year} revenue.`
            : 'No U.S. SEC EDGAR filing was retrieved in this lookup — review official investor relations for audited statements.',
        },
        {
          step: '03',
          title: 'What stays undisclosed',
          detail: 'Granular unit metrics (CAC, LTV, exact market share) are rarely disclosed and marked unavailable.',
        },
      ],
      products: [
        {
          name: summary.title,
          category: industry,
          summary: summary.description || 'See the official website and public filings for a full product catalog.',
        },
      ],
      currency: 'USD',
      currencySymbol: '$',
      fiscalYearLabel: hasEdgar && latestRev ? `FY${latestRev.year} (SEC ${latestRev.form})` : 'Annual filing unavailable',
      keyMetrics,
      annualSeries,
      segments: [],
      segmentsNote: 'Product-level segment breakdowns require reading individual notes inside the company’s full annual report.',
      balanceSheet,
      marginsNote: hasEdgar
        ? 'Financials above were pulled automatically from SEC EDGAR XBRL tags. Always confirm special one-time items in the full filing.'
        : 'Audited financial statements were not available via SEC EDGAR for this company (it may be private, non-U.S., or listed under a subsidiary name).',
      marketShareNote: {
        status: 'unavailable',
        summary: 'Audited market share figures are rarely published directly by companies and were not retrieved in this live lookup.',
      },
      fundingNote: {
        status: hasEdgar ? 'verified' : 'unavailable',
        summary: hasEdgar && edgar?.cik
          ? `Registered with the U.S. SEC (CIK ${edgar.cik}). Review EDGAR filings for equity, debt, and share history.`
          : 'Funding rounds and investor ownership history were not retrieved from this lookup.',
      },
      jargonLinks: buildDynamicJargon(sectorKey, hasEdgar),
      unavailableItems: [
        { metric: 'Live Market Cap & Share Price', reason: 'No real-time market quote feed connected.', alternative: ticker ? `Search ticker ${ticker} on your brokerage or exchange.` : 'Check private funding news if privately held.' },
        { metric: 'CAC, LTV & Churn', reason: 'Almost never disclosed inside standard filings.', alternative: 'Use revenue growth and margin trends as proxies.' },
        { metric: 'Exact Market Share %', reason: 'Third-party estimates vary widely by definition.', alternative: 'Compare revenue against direct competitors.' },
        ...(!hasEdgar
          ? [{ metric: 'Audited Income Statement & Balance Sheet', reason: 'Company may be private, non-U.S., or unavailable via SEC EDGAR XBRL.', alternative: 'Check the company’s official Investor Relations or local registry.' }]
          : []),
      ],
      sources,
      dataOrigin: hasEdgar ? 'live-sec' : 'live-wiki',
      verifiedAtLabel: hasEdgar ? 'Live SEC EDGAR + Wikipedia verified' : 'Live Wikipedia + Wikidata verified',
      beginnerTakeaways: [
        hasEdgar && latestRev
          ? `Verified annual revenue of ${formatBillions(latestRev.value)} in FY${latestRev.year} directly from SEC EDGAR.`
          : 'Company identity is verified, while audited financials remain unavailable — zero numbers were invented.',
        'Always cross-check key figures directly with linked primary sources on the Sources tab.',
        'Use the Jargon tab to explore terms specific to this industry with plain-English analogies.',
      ],
    };

    return { status: 'ok', company };
  } catch (err: any) {
    return {
      status: 'error',
      message:
        err?.message ||
        'Could not reach public verification services right now. Check your connection, or explore one of our verified starter companies.',
      candidates: matchCuratedSuggestions(query).map((c) => ({
        id: c.id,
        name: c.name,
        description: c.industry,
        source: 'curated',
        ticker: c.ticker,
      })),
    };
  }
}
