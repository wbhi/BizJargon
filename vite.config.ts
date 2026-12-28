import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const SEC_USER_AGENT = 'BizJargonResearchApp/1.0 (contact: research@bizjargon.app)';

interface EdgarTickerEntry {
  cik_str: number;
  ticker: string;
  title: string;
}

let cachedTickers: EdgarTickerEntry[] | null = null;
let cachedTickersAt = 0;

async function getEdgarTickers(): Promise<EdgarTickerEntry[]> {
  const now = Date.now();
  if (cachedTickers && now - cachedTickersAt < 1000 * 60 * 60 * 6) {
    return cachedTickers;
  }
  const res = await fetch('https://www.sec.gov/files/company_tickers.json', {
    headers: { 'User-Agent': SEC_USER_AGENT, Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`SEC tickers request failed (${res.status})`);
  }
  const data = (await res.json()) as Record<string, EdgarTickerEntry>;
  cachedTickers = Object.values(data);
  cachedTickersAt = now;
  return cachedTickers;
}

function pickAnnualSeries(
  facts: Record<string, any>,
  tags: string[],
  unit: 'USD' | 'shares' = 'USD'
): Array<{ year: number; value: number; end: string; filed: string; form: string }> {
  const gaap = facts?.['us-gaap'];
  if (!gaap) return [];

  for (const tag of tags) {
    const entry = gaap[tag];
    const items: any[] | undefined = entry?.units?.[unit];
    if (!Array.isArray(items) || items.length === 0) continue;

    // Filter to 10-K full-year filings (roughly 340–380 days span or instant balance sheet items)
    const annualByYear = new Map<number, { year: number; value: number; end: string; filed: string; form: string }>();

    for (const item of items) {
      if (item.form !== '10-K' && item.form !== '10-K/A' && item.form !== '20-F') continue;
      if (typeof item.val !== 'number' || !item.end) continue;

      if (item.start) {
        const days = (new Date(item.end).getTime() - new Date(item.start).getTime()) / (1000 * 60 * 60 * 24);
        if (days < 330 || days > 390) continue;
      }

      const endYear = Number(String(item.end).slice(0, 4));
      if (!Number.isFinite(endYear) || endYear < 1990) continue;

      const existing = annualByYear.get(endYear);
      if (!existing || item.filed > existing.filed) {
        annualByYear.set(endYear, {
          year: endYear,
          value: item.val,
          end: item.end,
          filed: item.filed || '',
          form: item.form,
        });
      }
    }

    const sorted = Array.from(annualByYear.values())
      .sort((a, b) => a.year - b.year)
      .slice(-5);

    if (sorted.length > 0) return sorted;
  }

  return [];
}

function bizJargonApiPlugin(): Plugin {
  const attach = (middlewares: any) => {
    middlewares.use(async (req: any, res: any, next: any) => {
      const reqUrl = new URL(req.url || '/', 'http://localhost');
      if (reqUrl.pathname !== '/api/edgar') return next();

      const query = (reqUrl.searchParams.get('q') || '').trim();
      const tickerParam = (reqUrl.searchParams.get('ticker') || '').trim().toUpperCase();

      res.setHeader('Content-Type', 'application/json');
      if (!query && !tickerParam) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: 'Provide a company name or ticker symbol.' }));
        return;
      }

      try {
        const tickers = await getEdgarTickers();
        const qLower = query.toLowerCase();

        let match: EdgarTickerEntry | undefined;
        if (tickerParam) {
          match = tickers.find((t) => t.ticker.toUpperCase() === tickerParam);
        }
        if (!match && qLower) {
          const clean = (s: string) =>
            s
              .toLowerCase()
              .replace(/^the\s+/, '')
              .replace(/[-.,/]/g, ' ')
              .replace(/\s+(inc|corp|corporation|co|company|plc|ltd|sa|nv|group|holdings)\b/g, '')
              .replace(/\s+/g, ' ')
              .trim();
          const qClean = clean(qLower);

          const exactTicker = tickers.find((t) => t.ticker.toLowerCase() === qLower);
          const exactClean = tickers.find((t) => clean(t.title) === qClean);
          const exactRaw = tickers.find((t) => t.title.toLowerCase() === qLower);
          const prefixMatches = tickers
            .filter((t) => clean(t.title).startsWith(qClean + ' ') || t.title.toLowerCase().startsWith(qLower + ' '))
            .sort((a, b) => a.title.length - b.title.length);
          const containsMatches = tickers
            .filter((t) => t.title.toLowerCase().includes(qLower))
            .sort((a, b) => a.title.length - b.title.length);

          match = exactTicker || exactRaw || exactClean || prefixMatches[0] || containsMatches[0];
        }

        if (!match) {
          res.statusCode = 200;
          res.end(JSON.stringify({ found: false }));
          return;
        }

        const cikPadded = String(match.cik_str).padStart(10, '0');
        const factsRes = await fetch(`https://data.sec.gov/api/xbrl/companyfacts/CIK${cikPadded}.json`, {
          headers: { 'User-Agent': SEC_USER_AGENT, Accept: 'application/json' },
        });
        if (!factsRes.ok) {
          res.statusCode = 200;
          res.end(JSON.stringify({ found: true, ticker: match.ticker, title: match.title, cik: cikPadded, facts: null }));
          return;
        }

        const factsJson = (await factsRes.json()) as any;
        const facts = factsJson?.facts || {};

        const revenue = pickAnnualSeries(facts, [
          'RevenueFromContractWithCustomerExcludingAssessedTax',
          'Revenues',
          'SalesRevenueNet',
          'RevenueFromContractWithCustomerIncludingAssessedTax',
        ]);
        const grossProfit = pickAnnualSeries(facts, ['GrossProfit']);
        const operatingIncome = pickAnnualSeries(facts, ['OperatingIncomeLoss']);
        const netIncome = pickAnnualSeries(facts, ['NetIncomeLoss', 'ProfitLoss']);
        const cash = pickAnnualSeries(facts, [
          'CashAndCashEquivalentsAtCarryingValue',
          'CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents',
        ]);
        const totalAssets = pickAnnualSeries(facts, ['Assets']);
        const totalLiabilities = pickAnnualSeries(facts, ['Liabilities']);
        const equity = pickAnnualSeries(facts, [
          'StockholdersEquity',
          'StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest',
        ]);
        const rd = pickAnnualSeries(facts, ['ResearchAndDevelopmentExpense']);

        res.statusCode = 200;
        res.end(
          JSON.stringify({
            found: true,
            ticker: match.ticker,
            title: factsJson.entityName || match.title,
            cik: cikPadded,
            edgarUrl: `https://www.sec.gov/edgar/browse/?CIK=${cikPadded}`,
            series: {
              revenue,
              grossProfit,
              operatingIncome,
              netIncome,
              cash,
              totalAssets,
              totalLiabilities,
              equity,
              rd,
            },
          })
        );
      } catch (err: any) {
        res.statusCode = 502;
        res.end(JSON.stringify({ error: err?.message || 'SEC EDGAR lookup failed.' }));
      }
    });
  };

  return {
    name: 'bizjargon-edgar-api',
    configureServer(server) {
      attach(server.middlewares);
    },
    configurePreviewServer(server) {
      attach(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), bizJargonApiPlugin()],
  server: {
    port: 5173,
    host: true,
  },
});
