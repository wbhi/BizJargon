# BizJargon

**Enter a company name. Understand its business. Understand its numbers. Understand its jargon.**

BizJargon is a zero-cost company research and business-literacy web application built with React, Vite, TypeScript, Tailwind CSS, Recharts, and Supabase. It verifies companies against public filings and open registries, separates verified facts from estimates and unavailable data, and explains financial terminology in plain English.

## Architecture (₹0 Free Tier)

- **Frontend:** React 18 + Vite 6 + TypeScript + Tailwind CSS v4 (hosted on Cloudflare Pages `*.pages.dev`)
- **Backend & Caching:** Supabase Free Tier (`public` schema with Row Level Security + explicit Data API grants)
  - `companies`, `company_financial_metrics`, `company_annual_series`, `company_sources`, `company_aliases` (public read-only)
  - `generated_dossiers` (TTL-cached reports; fresh rows only)
  - `profiles`, `user_preferences`, `search_history`, `saved_companies` (authenticated user-scoped via RLS)
  - `api_rate_limits`, `dossier_fetch_logs` (locked down to `service_role` only)
- **Server-Side Research Function:** `supabase/functions/resolve-dossier`
  - Checks canonical aliases and cached dossiers first to minimize external API calls
  - Verifies companies server-side using free public sources: **U.S. SEC EDGAR** (`us-gaap` & `ifrs-full`, multi-currency), **GLEIF LEI** (`CC0`), **ESEF (`filings.xbrl.org`)**, **Wikipedia**, **Wikidata**, optional **UK Companies House** (`OGL v3.0`), and optional **Japan EDINET** (`PDL`)
  - Includes hashed-IP rate limiting, daily free-tier circuit breakers, and in-flight request deduplication
  - Optional grounded prose synthesis via **Gemini Free Tier** (`GEMINI_API_KEY`) with automatic deterministic fallback when unset or quota-exhausted

## Local Development

```bash
npm install
cp .env.example .env.local
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (sb_publishable_...)
npm run dev
```

Build and preview production bundle:

```bash
npm run build
npm run preview
```

## Environment Variables

**Frontend (safe to expose in browser — protected by RLS):**
- `VITE_SUPABASE_URL` — Your Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` — Modern Supabase publishable key (`sb_publishable_...`)

Never put `sb_secret_...`, `service_role`, or private API keys in `VITE_*` variables or committed files.

**Optional Supabase Edge Function Secrets (all ₹0, no billing required):**
- `GEMINI_API_KEY` — Google AI Studio free tier for grounded business-model/jargon prose
- `COMPANIES_HOUSE_API_KEY` — Free UK Companies House API key
- `EDINET_API_KEY` — Free Japan FSA EDINET API key
- `SEC_USER_AGENT` — Contact header required by SEC EDGAR and Wikimedia
- `ALLOWED_ORIGINS` — Comma-separated production origins (e.g., `https://bizjargon.pages.dev`)

## Deploying on Cloudflare Pages (Free)

1. Push this repository to a **private** GitHub repository named `bizjargon`.
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, select `bizjargon`.
3. Configure build settings:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Add environment variables in **Settings → Environment variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
5. Deploy. SPA fallback (`public/_redirects`) and security/cache headers (`public/_headers`) are included automatically.

## License & Data Attribution

- Public filings and metadata retain their respective licenses: U.S. SEC EDGAR, GLEIF (`CC0`), UK Companies House (`OGL v3.0`), Japan EDINET (`PDL`), Wikidata (`CC0`), Wikipedia (`CC BY-SA`).
- Educational research tool — not financial advice. Always verify headline figures against linked primary sources.
