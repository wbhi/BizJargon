import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { CompanyProfile, DataStatus } from '../types/bizjargon';
import { STATUS_META, StatusMarker } from './StatusMarker';

interface SourcesTabProps {
  company: CompanyProfile;
}

type StatusFilter = 'all' | 'verified' | 'estimate';

const ORIGIN_LABELS: Record<CompanyProfile['dataOrigin'], string> = {
  curated: 'Curated filing',
  'live-sec': 'Live SEC EDGAR',
  'live-wiki': 'Wikipedia & Wikidata',
};

export function SourcesTab({ company }: SourcesTabProps) {
  const [filter, setFilter] = useState<StatusFilter>('all');

  const counts = useMemo(() => {
    const verified = company.keyMetrics.filter((m) => m.status === 'verified').length;
    const estimate = company.keyMetrics.filter((m) => m.status === 'estimate').length;
    const unavailable = company.keyMetrics.filter((m) => m.status === 'unavailable').length;
    return { verified, estimate, unavailable };
  }, [company.keyMetrics]);

  const sourceCounts = useMemo(() => {
    const verified = company.sources.filter((s) => s.status === 'verified').length;
    const estimate = company.sources.filter((s) => s.status === 'estimate').length;
    return { all: company.sources.length, verified, estimate };
  }, [company.sources]);

  const filteredSources = useMemo(() => {
    if (filter === 'all') return company.sources;
    return company.sources.filter((s) => s.status === filter);
  }, [company.sources, filter]);

  const filterTabs: Array<{ id: StatusFilter; label: string; count: number }> = [
    { id: 'all', label: 'All', count: sourceCounts.all },
    { id: 'verified', label: 'Verified', count: sourceCounts.verified },
    { id: 'estimate', label: 'Estimate', count: sourceCounts.estimate },
  ];

  return (
    <div className="space-y-8 reveal" style={{ fontFamily: 'var(--font-sans)' }}>
      {/* Verification Header + Ruled Metric Audit Strip */}
      <header
        className="rounded-[8px] overflow-hidden"
        style={{
          background: 'linear-gradient(180deg, #ffffff 0%, #f8f7f2 100%)',
          border: '1px solid var(--border-default)',
          boxShadow: '0 1px 2px rgba(22, 75, 53, 0.04), 0 10px 24px -18px rgba(22, 75, 53, 0.14)',
        }}
      >
        <div className="p-5 sm:p-6 lg:p-7 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="min-w-0 max-w-[60ch]">
            <p
              className="mono-num text-[0.75rem] font-semibold tracking-[0.16em] uppercase mb-2.5"
              style={{ color: 'var(--grey-600)' }}
            >
              Verification Audit
            </p>
            <h1
              className="text-[1.65rem] sm:text-[1.95rem] font-extrabold tracking-[-0.03em] leading-[1.14]"
              style={{ color: 'var(--grey-900)' }}
            >
              Sources for {company.name}
            </h1>
            <p
              className="text-[0.95rem] font-normal leading-[1.58] mt-2.5"
              style={{ color: 'var(--grey-700)' }}
            >
              Every headline metric traces to a public filing, release, or clearly marked estimate.
              When a figure is not disclosed, we leave it blank and explain why.
            </p>
          </div>

          {/* Flat 3-column audit counters — stacks cleanly as ruled rows on narrow mobile */}
          <dl className="grid grid-cols-1 sm:grid-cols-3 shrink-0 lg:min-w-[330px]">
            {[
              { key: 'verified' as DataStatus, label: 'Verified', value: counts.verified },
              { key: 'estimate' as DataStatus, label: 'Estimate', value: counts.estimate },
              { key: 'unavailable' as DataStatus, label: 'Unavailable', value: counts.unavailable },
            ].map((stat, idx) => (
              <div
                key={stat.key}
                className={`relative flex items-center justify-between py-2.5 pl-3 sm:block sm:py-0 sm:pt-3 sm:pb-1 sm:px-4 ${
                  idx > 0
                    ? 'border-t sm:border-t-0 sm:border-l border-[var(--border-subtle)]'
                    : ''
                } ${idx === 0 ? 'sm:pl-0' : ''}`}
              >
                <span
                  aria-hidden="true"
                  className="hidden sm:block absolute top-0 left-0 right-0 h-[2px]"
                  style={{ backgroundColor: STATUS_META[stat.key].bar }}
                />
                <span
                  aria-hidden="true"
                  className="sm:hidden absolute left-0 top-2 bottom-2 w-[3px]"
                  style={{ backgroundColor: STATUS_META[stat.key].bar }}
                />
                <dt
                  className="mono-num text-[0.75rem] font-semibold uppercase tracking-[0.06em]"
                  style={{ color: STATUS_META[stat.key].color }}
                >
                  {stat.label}
                </dt>
                <dd
                  className="mono-num text-[1.45rem] sm:text-[1.85rem] font-bold leading-[1.15] sm:mt-1 shrink-0"
                  style={{ color: 'var(--grey-900)' }}
                >
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Aligned metadata baseline — full readable text, no truncation */}
        <div
          className="px-5 sm:px-6 lg:px-7 py-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1.5fr_1.1fr_auto] gap-x-6 gap-y-3"
          style={{
            borderTop: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--grey-50)',
          }}
        >
          <div className="min-w-0">
            <span
              className="block mono-num text-[0.75rem] font-medium uppercase tracking-[0.08em]"
              style={{ color: 'var(--grey-500)' }}
            >
              Origin
            </span>
            <span className="block text-[0.875rem] font-semibold mt-0.5 leading-[1.35]" style={{ color: 'var(--grey-900)' }}>
              {ORIGIN_LABELS[company.dataOrigin]}
            </span>
          </div>
          <div className="min-w-0">
            <span
              className="block mono-num text-[0.75rem] font-medium uppercase tracking-[0.08em]"
              style={{ color: 'var(--grey-500)' }}
            >
              Reviewed
            </span>
            <span className="block mono-num text-[0.875rem] font-semibold mt-0.5 leading-[1.35]" style={{ color: 'var(--grey-900)' }}>
              {company.verifiedAtLabel}
            </span>
          </div>
          <div className="min-w-0">
            <span
              className="block mono-num text-[0.75rem] font-medium uppercase tracking-[0.08em]"
              style={{ color: 'var(--grey-500)' }}
            >
              Period
            </span>
            <span className="block mono-num text-[0.875rem] font-semibold mt-0.5 leading-[1.35]" style={{ color: 'var(--grey-900)' }}>
              {company.fiscalYearLabel}
            </span>
          </div>
          <div className="min-w-0 lg:text-right">
            <span
              className="block mono-num text-[0.75rem] font-medium uppercase tracking-[0.08em]"
              style={{ color: 'var(--grey-500)' }}
            >
              Documents
            </span>
            <span className="block mono-num text-[0.875rem] font-semibold mt-0.5 leading-[1.35]" style={{ color: 'var(--grey-900)' }}>
              {String(company.sources.length).padStart(2, '0')}
            </span>
          </div>
        </div>
      </header>

      {/* Section 1: Referenced Sources — Ruled Filing Index */}
      <section aria-labelledby="sources-index-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2
              id="sources-index-heading"
              className="text-[1.25rem] font-extrabold tracking-[-0.02em]"
              style={{ color: 'var(--grey-900)' }}
            >
              Referenced sources
            </h2>
            <p className="text-[0.9375rem] mt-1" style={{ color: 'var(--grey-600)' }}>
              Open any primary filing or reference directly to double-check the numbers.
            </p>
          </div>

          {/* Underline filter strip — flat, wrapped safely on narrow mobile, no pills */}
          {company.sources.length > 0 && (
            <div
              role="tablist"
              aria-label="Filter sources by status"
              className="flex flex-wrap items-center gap-x-3.5 sm:gap-x-5 gap-y-2 shrink-0 sm:border-b sm:border-[var(--border-default)]"
            >
              {filterTabs.map((tab) => {
                const isActive = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    onClick={() => setFilter(tab.id)}
                    className="inline-flex items-center gap-1 whitespace-nowrap pb-2 -mb-[1px] text-[0.78rem] sm:text-[0.875rem] font-semibold cursor-pointer focus-ring"
                    style={{
                      color: isActive ? 'var(--brand-600)' : 'var(--grey-600)',
                      borderBottom: isActive ? '2px solid var(--brand-600)' : '2px solid transparent',
                      transition: 'color 160ms var(--ease-smooth), border-color 160ms var(--ease-smooth)',
                    }}
                  >
                    <span>{tab.label}</span>
                    <span
                      className="mono-num text-[0.78rem] font-medium"
                      style={{ color: isActive ? 'var(--brand-600)' : 'var(--grey-500)' }}
                    >
                      ({tab.count})
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div
          className="rounded-[8px] overflow-hidden"
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid var(--border-default)',
            boxShadow: '0 1px 2px rgba(22, 75, 53, 0.04), 0 10px 24px -18px rgba(22, 75, 53, 0.14)',
          }}
        >
          {/* Desktop table column header */}
          <div
            className="hidden md:grid items-center gap-5 px-6 py-3"
            style={{
              gridTemplateColumns: '44px minmax(0, 1fr) 120px 132px',
              backgroundColor: 'var(--grey-50)',
              borderBottom: '1px solid var(--border-default)',
            }}
          >
            <span className="mono-num text-[0.75rem] font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--grey-500)' }}>
              No.
            </span>
            <span className="mono-num text-[0.75rem] font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--grey-500)' }}>
              Document &amp; coverage
            </span>
            <span className="mono-num text-[0.75rem] font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--grey-500)' }}>
              Status
            </span>
            <span className="mono-num text-[0.75rem] font-semibold uppercase tracking-[0.1em] text-right" style={{ color: 'var(--grey-500)' }}>
              Reference
            </span>
          </div>

          {company.sources.length === 0 ? (
            <div className="px-6 py-8">
              <p className="text-[0.95rem] font-semibold" style={{ color: 'var(--grey-900)' }}>
                No linked source documents found.
              </p>
              <p className="text-[0.9rem] mt-1" style={{ color: 'var(--grey-600)' }}>
                We could not retrieve public reference URLs for {company.name} in this lookup. Try searching using the company’s full legal name or stock ticker.
              </p>
            </div>
          ) : filteredSources.length === 0 ? (
            <div className="px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-[0.95rem] font-semibold" style={{ color: 'var(--grey-900)' }}>
                  No {filter} sources listed for {company.name}.
                </p>
                <p className="text-[0.9rem] mt-1" style={{ color: 'var(--grey-600)' }}>
                  Every cited document currently falls under a different verification status.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="btn-base btn-secondary text-[0.875rem] self-start sm:self-center"
              >
                Show all sources
              </button>
            </div>
          ) : (
            <div>
              {filteredSources.map((src, idx) => (
                <article
                  key={src.id}
                  className="grid grid-cols-1 md:grid-cols-[44px_minmax(0,1fr)_120px_132px] items-start md:items-center gap-3 md:gap-5 px-5 sm:px-6 py-5 transition-colors hover:bg-[var(--grey-50)]"
                  style={{
                    borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)',
                  }}
                >
                  {/* Row index */}
                  <span
                    className="hidden md:block mono-num text-[0.85rem] font-medium"
                    style={{ color: 'var(--grey-500)' }}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>

                  {/* Document details — zero pills */}
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-baseline gap-2.5">
                      <span
                        className="md:hidden mono-num text-[0.8rem] font-medium shrink-0"
                        style={{ color: 'var(--grey-500)' }}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <h3
                        className="text-[1rem] font-bold tracking-[-0.015em] leading-[1.35] break-words"
                        style={{ color: 'var(--grey-900)' }}
                      >
                        {src.title}
                      </h3>
                    </div>

                    <p
                      className="mono-num text-[0.78rem] font-medium leading-[1.45] break-words"
                      style={{ color: 'var(--brand-600)' }}
                    >
                      {src.publisher} · {src.type} · {src.period}
                    </p>

                    <p
                      className="text-[0.9rem] font-normal leading-[1.55] max-w-[64ch]"
                      style={{ color: 'var(--grey-700)' }}
                    >
                      {src.covers}
                    </p>
                  </div>

                  {/* Status label */}
                  <div className="md:justify-self-start pt-0.5 md:pt-0">
                    <StatusMarker status={src.status} />
                  </div>

                  {/* Action button on one line */}
                  <div className="md:justify-self-end pt-1 md:pt-0">
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-base text-[0.85rem] py-2 px-3 bg-white hover:bg-[var(--brand-50)] hover:text-[var(--brand-600)] hover:border-[var(--brand-200)]"
                      style={{
                        color: 'var(--grey-900)',
                        border: '1px solid var(--border-default)',
                        borderRadius: '6px',
                      }}
                    >
                      <span>Open source</span>
                      <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 2: Undisclosed & Unavailable Data — Ruled Gap Ledger */}
      <section aria-labelledby="sources-gaps-heading" className="space-y-4">
        <div>
          <h2
            id="sources-gaps-heading"
            className="text-[1.25rem] font-extrabold tracking-[-0.02em]"
            style={{ color: 'var(--grey-900)' }}
          >
            What is unavailable — and why
          </h2>
          <p className="text-[0.9375rem] mt-1" style={{ color: 'var(--grey-600)' }}>
            Knowing what a company does not disclose is just as useful as reading what it publishes.
          </p>
        </div>

        <div
          className="rounded-[8px] overflow-hidden"
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid var(--border-default)',
            boxShadow: '0 1px 2px rgba(22, 75, 53, 0.04), 0 10px 24px -18px rgba(22, 75, 53, 0.14)',
          }}
        >
          <div
            className="hidden md:grid items-center gap-6 px-6 py-3"
            style={{
              gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 1.6fr) minmax(0, 1.4fr)',
              backgroundColor: 'var(--grey-50)',
              borderBottom: '1px solid var(--border-default)',
            }}
          >
            <span className="mono-num text-[0.75rem] font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--grey-500)' }}>
              Metric
            </span>
            <span className="mono-num text-[0.75rem] font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--grey-500)' }}>
              Why missing
            </span>
            <span className="mono-num text-[0.75rem] font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--grey-500)' }}>
              Watch instead
            </span>
          </div>

          {company.unavailableItems.length === 0 ? (
            <div className="px-6 py-6">
              <p className="text-[0.92rem]" style={{ color: 'var(--grey-600)' }}>
                No major disclosure gaps are flagged for this profile.
              </p>
            </div>
          ) : (
            <div>
              {company.unavailableItems.map((item, idx) => (
                <div
                  key={item.metric}
                  className="grid grid-cols-1 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.6fr)_minmax(0,1.4fr)] gap-3 md:gap-6 px-5 sm:px-6 py-4.5"
                  style={{
                    borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="min-w-0">
                    <h3 className="text-[0.95rem] font-bold leading-[1.38]" style={{ color: 'var(--grey-900)' }}>
                      {item.metric}
                    </h3>
                    <span
                      className="block mono-num text-[0.75rem] font-medium uppercase tracking-[0.06em] mt-1"
                      style={{ color: 'var(--grey-500)' }}
                    >
                      Not disclosed
                    </span>
                  </div>

                  <p className="text-[0.9rem] leading-[1.56]" style={{ color: 'var(--grey-700)' }}>
                    <span className="md:hidden font-semibold" style={{ color: 'var(--grey-900)' }}>
                      Why missing:{' '}
                    </span>
                    {item.reason}
                  </p>

                  <p
                    className="text-[0.9rem] leading-[1.56] pl-3 md:pl-0 border-l-2 border-[#164B35] md:border-l-0"
                    style={{ color: 'var(--grey-800)' }}
                  >
                    <span className="md:hidden font-semibold" style={{ color: 'var(--brand-600)' }}>
                      Watch instead:{' '}
                    </span>
                    {item.alternative}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 3: Labeling Standard — Clean 3-Column Reference */}
      <section aria-labelledby="sources-standard-heading" className="space-y-4">
        <div>
          <h2
            id="sources-standard-heading"
            className="text-[1.25rem] font-extrabold tracking-[-0.02em]"
            style={{ color: 'var(--grey-900)' }}
          >
            Our labeling standard
          </h2>
          <p className="text-[0.9375rem] mt-1" style={{ color: 'var(--grey-600)' }}>
            Every figure shown anywhere in BizJargon falls into one of three categories.
          </p>
        </div>

        <div
          className="rounded-[8px] overflow-hidden"
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid var(--border-default)',
            boxShadow: '0 1px 2px rgba(22, 75, 53, 0.04), 0 10px 24px -18px rgba(22, 75, 53, 0.14)',
          }}
        >
          <div className="grid grid-cols-1 md:grid-cols-3">
            {[
              {
                status: 'verified' as DataStatus,
                body: 'Taken directly from official SEC Form 10-K or 20-F filings, earnings releases, annual letters, or structured public records.',
              },
              {
                status: 'estimate' as DataStatus,
                body: 'Grounded in credible press reporting, valuation ranges, or derived proxy ratios clearly marked as approximate.',
              },
              {
                status: 'unavailable' as DataStatus,
                body: 'Private, undisclosed, non-applicable (such as burn rate for profitable firms), or requiring a live feed we do not simulate.',
              },
            ].map((rule, idx) => (
              <div
                key={rule.status}
                className={`p-5 sm:p-6 ${idx > 0 ? 'md:border-l border-[var(--border-subtle)]' : ''}`}
                style={{
                  boxShadow: `inset 0 3px 0 ${STATUS_META[rule.status].bar}`,
                }}
              >
                <StatusMarker status={rule.status} />
                <p className="text-[0.9rem] leading-[1.58] mt-3" style={{ color: 'var(--grey-700)' }}>
                  {rule.body}
                </p>
              </div>
            ))}
          </div>

          <div
            className="px-5 sm:px-6 py-4"
            style={{
              background: 'linear-gradient(180deg, #faf9f5 0%, #f5f4ef 100%)',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <blockquote
              className="hang-quote-mark text-[0.95rem] font-medium leading-[1.55]"
              style={{ color: 'var(--grey-800)' }}
            >
              If a number cannot be traced to a public record or a clearly labeled estimate, it stays blank.”
            </blockquote>
          </div>
        </div>
      </section>
    </div>
  );
}
