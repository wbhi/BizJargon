import { ArrowRight, BookOpen, CheckCircle2, FileSearch, LineChart } from 'lucide-react';
import { CURATED_COMPANIES, FEATURED_COMPANY_IDS } from '../data/companies';
import { JARGON_BY_ID } from '../data/jargon';
import type { SearchCandidate } from '../types/bizjargon';
import { CompanyLogo } from './CompanyLogo';
import { MatrixNumbersWord } from './MatrixNumbersWord';
import { SearchBar } from './SearchBar';
import { StatusBadge } from './StatusBadge';

const QUICK_PICKS = ['Apple', 'NVIDIA', 'Spotify', 'Costco', 'Stripe', 'Nike'];

interface HomeDossierSheetProps {
  onSearch: (query: string) => void;
  isLoading: boolean;
  errorMessage: string | null;
  onClearError: () => void;
  candidates: SearchCandidate[];
  inputRef: React.RefObject<HTMLInputElement>;
}

export function HomeDossierSheet({
  onSearch,
  isLoading,
  errorMessage,
  onClearError,
  candidates,
  inputRef,
}: HomeDossierSheetProps) {
  return (
    <div className="flex-1 flex flex-col justify-between">
      <div>
        <p
          className="mono-num text-[0.56rem] sm:text-[0.7rem] lg:text-[0.75rem] font-medium tracking-[0.14em] sm:tracking-[0.2em] uppercase mb-3 sm:mb-5"
          style={{ color: 'var(--grey-500)' }}
        >
          File No. 001 &mdash; Company Research
        </p>

        <h1
          className="font-extrabold tracking-[-0.036em] leading-[1.08] sm:leading-[1.06] mb-3 sm:mb-5"
          style={{
            fontSize: 'clamp(1.38rem, 4.3vw, 3.5rem)',
            color: '#191919',
          }}
        >
          <span className="block">Understand any company.</span>
          <span className="block" style={{ color: '#164B35' }}>
            Its <MatrixNumbersWord />. Its jargon.
          </span>
        </h1>

        <p
          className="text-[0.76rem] sm:text-[0.94rem] lg:text-[1rem] leading-[1.52] sm:leading-[1.58] max-w-[64ch] mb-5 sm:mb-8"
          style={{ color: 'var(--grey-600)' }}
        >
          Enter a company name. We check public filings, break down
          <br className="hidden lg:inline" /> the business model and translate the jargon (terminology) in plain English.
        </p>

        <div className="w-full">
          <SearchBar
            onSearch={onSearch}
            isLoading={isLoading}
            errorMessage={errorMessage}
            onClearError={onClearError}
            inputRefExternal={inputRef}
            size="hero"
            placeholder="Enter a company name..."
            submitLabel="Explore"
          />

          {candidates.length > 0 && (
            <div
              className="mt-4 p-4 rounded-xl bg-white text-left reveal"
              style={{
                border: '1px solid var(--border-default)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <p className="text-[0.875rem] font-semibold mb-2.5" style={{ color: 'var(--grey-800)' }}>
                Suggested companies to explore
              </p>
              <div className="flex flex-wrap gap-2">
                {candidates.map((cand) => (
                  <button
                    key={`${cand.source}-${cand.id}`}
                    type="button"
                    disabled={isLoading}
                    onClick={() => onSearch(cand.name)}
                    className="btn-base btn-secondary text-[0.85rem] py-2 px-3 disabled:opacity-60"
                  >
                    <span>{cand.name}</span>
                    {cand.ticker && (
                      <span className="mono-num text-[0.75rem]" style={{ color: 'var(--grey-500)' }}>
                        {cand.ticker}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <p
        className="mt-5 sm:mt-8 lg:mt-10 pt-2 text-[0.58rem] sm:text-[0.72rem] lg:text-[0.76rem] font-medium tracking-[0.14em] sm:tracking-[0.18em] uppercase"
        style={{ color: 'var(--grey-500)' }}
      >
        Public Records
      </p>
    </div>
  );
}

interface HomeBelowSectionsProps {
  onSearch: (query: string) => void;
  onOpenGlossary: () => void;
  isLoading: boolean;
}

export function HomeBelowSections({
  onSearch,
  onOpenGlossary,
  isLoading,
}: HomeBelowSectionsProps) {
  const featured = FEATURED_COMPANY_IDS.map((id) =>
    CURATED_COMPANIES.find((c) => c.id === id)
  ).filter((c): c is NonNullable<typeof c> => Boolean(c));

  const spotlightTerms = ['gross-margin', 'ltv-cac', 'runway']
    .map((id) => JARGON_BY_ID[id])
    .filter(Boolean);

  return (
    <div className="space-y-12">
      {/* Quick picks strip neatly below the physical dossier stack */}
      <div className="flex flex-wrap items-center gap-2.5">
        <StatusBadge status="verified" label="Public-source verified" />
        <span className="text-[0.84rem] font-medium ml-1" style={{ color: 'var(--grey-600)' }}>
          Try:
        </span>
        {QUICK_PICKS.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => onSearch(name)}
            disabled={isLoading}
            className="inline-flex items-center whitespace-nowrap px-3 py-1.5 rounded-full text-[0.82rem] font-medium bg-[#faf9f5] hover:border-[var(--brand-600)] hover:text-[var(--brand-600)] transition-colors cursor-pointer disabled:opacity-50 focus-ring"
            style={{
              border: '1px solid var(--border-strong)',
              color: 'var(--grey-800)',
            }}
          >
            {name}
          </button>
        ))}
      </div>

      {/* How BizJargon works */}
      <section>
        <div className="mb-5">
          <h2 className="text-[1.4rem] font-semibold tracking-tight" style={{ color: 'var(--grey-900)' }}>
            How BizJargon works
          </h2>
          <p className="text-[0.95rem] mt-1" style={{ color: 'var(--grey-600)' }}>
            Three clear steps from a company name to plain-English understanding.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              Icon: FileSearch,
              step: '01',
              title: 'Verify public records',
              preview:
                'Checks curated SEC Form 10-K/20-F profiles first, then queries live Wikipedia, Wikidata, and SEC EDGAR for any other company.',
            },
            {
              Icon: LineChart,
              step: '02',
              title: 'Separate fact from gap',
              preview:
                'Every metric carries a clear Verified, Estimate, or Unavailable badge. If a company keeps CAC or private profit hidden, we say so.',
            },
            {
              Icon: BookOpen,
              step: '03',
              title: 'Translate the jargon',
              preview:
                'Connects real numbers to everyday concepts — like gross margin, ARR, burn rate, and LTV — with interactive calculators.',
            },
          ].map(({ Icon, step, title, preview }) => (
            <div key={step} className="card-outline p-6 flex flex-col" style={{ backgroundColor: 'var(--paper-front)' }}>
              <div className="flex items-center justify-between mb-4">
                <span
                  className="w-9 h-9 rounded-lg flex items-center justify-center"
                  style={{
                    backgroundColor: 'var(--brand-50)',
                    border: '1px solid var(--brand-100)',
                    color: 'var(--brand-600)',
                  }}
                >
                  <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
                </span>
                <span className="mono-num text-[0.8rem] font-medium" style={{ color: 'var(--grey-400)' }}>
                  {step}
                </span>
              </div>
              <h3 className="text-[1.05rem] font-semibold mb-1.5" style={{ color: 'var(--grey-900)' }}>
                {title}
              </h3>
              <p className="text-[0.92rem] leading-[1.58]" style={{ color: 'var(--grey-600)' }}>
                {preview}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Verified Companies */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
          <div>
            <h2 className="text-[1.4rem] font-semibold tracking-tight" style={{ color: 'var(--grey-900)' }}>
              Verified company profiles
            </h2>
            <p className="text-[0.95rem] mt-1" style={{ color: 'var(--grey-600)' }}>
              Audited FY2025/FY2026 snapshots — covering public giants, euros, and private companies.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-[0.82rem] font-medium" style={{ color: 'var(--grey-600)' }}>
            <CheckCircle2 size={14} style={{ color: 'var(--brand-600)' }} aria-hidden="true" />
            <span>11 instant profiles + live search</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featured.map((company) => {
            const headlineMetric = company.keyMetrics[0];
            return (
              <button
                key={company.id}
                type="button"
                onClick={() => onSearch(company.name)}
                className="card-outline card-outline-interactive p-5 text-left flex flex-col justify-between cursor-pointer focus-ring min-h-[178px]"
                style={{ backgroundColor: 'var(--paper-front)' }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <CompanyLogo name={company.name} monogram={company.monogram} size="sm" />
                    <StatusBadge
                      status={company.ownershipType === 'Private' ? 'estimate' : 'verified'}
                      label={company.ticker || 'Private'}
                      compact
                    />
                  </div>
                  <h3 className="text-[1.03rem] font-semibold" style={{ color: 'var(--grey-900)' }}>
                    {company.name}
                  </h3>
                  <p className="text-[0.83rem] mt-0.5 line-clamp-2 leading-[1.45]" style={{ color: 'var(--grey-500)' }}>
                    {company.businessModelLabel}
                  </p>
                </div>

                <div
                  className="pt-3 mt-3 flex items-end justify-between gap-2"
                  style={{ borderTop: '1px solid var(--border-subtle)' }}
                >
                  <div>
                    <div className="text-[0.72rem] font-medium" style={{ color: 'var(--grey-500)' }}>
                      {headlineMetric.label}
                    </div>
                    <div className="mono-num text-[1rem] font-semibold mt-0.5" style={{ color: 'var(--grey-900)' }}>
                      {headlineMetric.value}
                    </div>
                  </div>
                  <ArrowRight size={14} style={{ color: 'var(--brand-600)' }} aria-hidden="true" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Jargon Spotlight */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="text-[1.4rem] font-semibold tracking-tight" style={{ color: 'var(--grey-900)' }}>
              Business jargon, decoded
            </h2>
            <p className="text-[0.95rem] mt-1" style={{ color: 'var(--grey-600)' }}>
              Short everyday analogies — plus interactive calculators to play with the numbers.
            </p>
          </div>
          <button type="button" onClick={onOpenGlossary} className="btn-base btn-secondary self-start sm:self-auto text-[0.875rem]">
            <span>Browse all 28 terms</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {spotlightTerms.map((term) => (
            <button
              key={term.id}
              type="button"
              onClick={onOpenGlossary}
              className="card-outline card-outline-interactive p-5 text-left flex flex-col cursor-pointer focus-ring"
              style={{ backgroundColor: 'var(--paper-front)' }}
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span
                  className="text-[0.72rem] font-semibold px-2.5 py-0.5 rounded-full"
                  style={{
                    backgroundColor: 'var(--grey-100)',
                    color: 'var(--grey-600)',
                  }}
                >
                  {term.category}
                </span>
                {term.calculatorId && (
                  <span className="text-[0.72rem] font-medium" style={{ color: 'var(--brand-600)' }}>
                    Interactive
                  </span>
                )}
              </div>
              <h3 className="text-[1.0625rem] font-semibold" style={{ color: 'var(--grey-900)' }}>
                {term.term}
              </h3>
              <p className="text-[0.78rem] font-medium mb-2.5" style={{ color: 'var(--grey-500)' }}>
                {term.fullName}
              </p>
              <blockquote
                className="hang-quote text-[0.9rem] leading-[1.52] mt-auto pt-2.5"
                style={{
                  color: 'var(--grey-700)',
                  borderTop: '1px solid var(--border-subtle)',
                  fontFamily: 'var(--font-serif)',
                }}
              >
                &ldquo;{term.analogy}&rdquo;
              </blockquote>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
