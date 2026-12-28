import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { AppTab, CompanyProfile } from '../types/bizjargon';
import { StatusMarker } from './StatusMarker';

interface OverviewTabProps {
  company: CompanyProfile;
  onNavigateTab: (tab: AppTab) => void;
}

const ARCHIVE_CARD_STYLE = {
  backgroundColor: '#ffffff',
  border: '1px solid var(--border-default)',
  boxShadow: '0 1px 2px rgba(22, 75, 53, 0.04), 0 10px 24px -18px rgba(22, 75, 53, 0.14)',
};

export function OverviewTab({ company, onNavigateTab }: OverviewTabProps) {
  const facts = [
    { label: 'Industry', value: company.industry },
    { label: 'Founded', value: company.founded },
    { label: 'Headquarters', value: company.headquarters },
    { label: 'Chief Executive', value: company.ceo },
    { label: 'Employees', value: company.employees },
    {
      label: 'Ownership',
      value: company.ticker
        ? `${company.ownershipType} (${company.exchange ? `${company.exchange}: ` : ''}${company.ticker})`
        : company.ownershipType,
    },
  ];

  const identityLine = [
    company.legalName,
    company.ticker ? `${company.exchange ? `${company.exchange}: ` : ''}${company.ticker}` : null,
    company.industry,
  ]
    .filter(Boolean)
    .join(' · ');

  const statusType = company.dataOrigin === 'live-wiki' ? 'estimate' : 'verified';

  return (
    <div className="space-y-8 reveal" style={{ fontFamily: 'var(--font-sans)' }}>
      {/* Company Profile Header */}
      <header
        className="rounded-[8px] overflow-hidden"
        style={{
          background: 'linear-gradient(180deg, #ffffff 0%, #f8f7f2 100%)',
          border: '1px solid var(--border-default)',
          boxShadow: '0 1px 2px rgba(22, 75, 53, 0.04), 0 10px 24px -18px rgba(22, 75, 53, 0.14)',
        }}
      >
        <div className="p-5 sm:p-6 lg:p-7 flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="min-w-0 max-w-[64ch]">
            <p
              className="mono-num text-[0.75rem] font-semibold tracking-[0.16em] uppercase mb-2.5"
              style={{ color: 'var(--grey-600)' }}
            >
              Company Profile
            </p>
            <h1
              className="text-[1.7rem] sm:text-[2.05rem] font-extrabold tracking-[-0.03em] leading-[1.12] break-words"
              style={{ color: 'var(--grey-900)' }}
            >
              {company.name}
            </h1>
            <p
              className="mono-num text-[0.78rem] font-medium mt-2 leading-[1.45] break-words"
              style={{ color: 'var(--brand-600)' }}
            >
              {identityLine}
            </p>
            <p
              className="text-[0.96rem] font-normal leading-[1.6] mt-3"
              style={{ color: 'var(--grey-700)' }}
            >
              {company.oneLiner}
            </p>
          </div>

          <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('financials')}
              className="btn-base btn-primary text-[0.875rem] py-2.5 px-3.5 rounded-[6px]"
            >
              <span>See financials</span>
              <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
            </button>
            {company.website && (
              <a
                href={company.website}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-base text-[0.875rem] py-2.5 px-3.5 bg-white hover:bg-[var(--brand-50)] hover:text-[var(--brand-600)] hover:border-[var(--brand-200)]"
                style={{
                  color: 'var(--grey-900)',
                  border: '1px solid var(--border-default)',
                  borderRadius: '6px',
                }}
              >
                <span>Official site</span>
                <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        {/* Metadata baseline */}
        <div
          className="px-5 sm:px-6 lg:px-7 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-3"
          style={{
            borderTop: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--grey-50)',
          }}
        >
          <div className="min-w-0">
            <span
              className="block mono-num text-[0.75rem] font-medium uppercase tracking-[0.08em] mb-1"
              style={{ color: 'var(--grey-500)' }}
            >
              Status
            </span>
            <StatusMarker status={statusType} />
          </div>
          <div className="min-w-0">
            <span
              className="block mono-num text-[0.75rem] font-medium uppercase tracking-[0.08em]"
              style={{ color: 'var(--grey-500)' }}
            >
              Record basis
            </span>
            <span
              className="block mono-num text-[0.875rem] font-semibold mt-0.5 leading-[1.35]"
              style={{ color: 'var(--grey-900)' }}
            >
              {company.verifiedAtLabel}
            </span>
          </div>
          <div className="min-w-0">
            <span
              className="block mono-num text-[0.75rem] font-medium uppercase tracking-[0.08em]"
              style={{ color: 'var(--grey-500)' }}
            >
              Business model
            </span>
            <span
              className="block text-[0.875rem] font-semibold mt-0.5 leading-[1.35]"
              style={{ color: 'var(--grey-900)' }}
            >
              {company.businessModelLabel}
            </span>
          </div>
        </div>

        {/* Plain-English takeaway hanging quote */}
        <div
          className="px-5 sm:px-6 lg:px-7 py-4"
          style={{
            borderTop: '1px solid var(--border-subtle)',
            backgroundColor: '#ffffff',
          }}
        >
          <p
            className="mono-num text-[0.75rem] font-semibold uppercase tracking-[0.1em] mb-1.5"
            style={{ color: 'var(--brand-600)' }}
          >
            Plain-English takeaway
          </p>
          <blockquote
            className="hang-quote-mark text-[0.98rem] font-medium leading-[1.55]"
            style={{ color: 'var(--grey-900)' }}
          >
            {company.quoteSummary}”
          </blockquote>
        </div>
      </header>

      {/* Company Snapshot — Ruled Fact Ledger */}
      <section aria-labelledby="overview-snapshot-heading" className="space-y-4">
        <div>
          <h2
            id="overview-snapshot-heading"
            className="text-[1.25rem] font-extrabold tracking-[-0.02em]"
            style={{ color: 'var(--grey-900)' }}
          >
            Company snapshot
          </h2>
          <p className="text-[0.9375rem] mt-1" style={{ color: 'var(--grey-600)' }}>
            Core public identity facts used to verify this business.
          </p>
        </div>

        <dl className="rounded-[8px] overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" style={ARCHIVE_CARD_STYLE}>
          {facts.map((fact, idx) => (
            <div
              key={fact.label}
              className={`px-5 py-4 min-w-0 ${idx > 0 ? 'border-t border-[var(--border-subtle)]' : ''} ${
                idx >= 1 && idx < 2 ? 'sm:border-t-0' : ''
              } ${idx >= 2 && idx < 3 ? 'lg:border-t-0' : ''} ${
                idx % 2 === 1 ? 'sm:border-l sm:border-[var(--border-subtle)]' : ''
              } ${idx % 3 !== 0 ? 'lg:border-l lg:border-[var(--border-subtle)]' : 'lg:border-l-0'}`}
            >
              <dt
                className="mono-num text-[0.75rem] font-semibold uppercase tracking-[0.08em]"
                style={{ color: 'var(--grey-500)' }}
              >
                {fact.label}
              </dt>
              <dd
                className="text-[0.95rem] font-semibold leading-[1.4] mt-1.5 num break-words"
                style={{ color: fact.value === 'Unavailable' ? 'var(--grey-500)' : 'var(--grey-900)' }}
              >
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* How It Makes Money — Ruled 3-Step Flow */}
      <section aria-labelledby="overview-model-heading" className="space-y-4">
        <div>
          <h2
            id="overview-model-heading"
            className="text-[1.25rem] font-extrabold tracking-[-0.02em]"
            style={{ color: 'var(--grey-900)' }}
          >
            How it makes money
          </h2>
          <p className="text-[0.9375rem] mt-1" style={{ color: 'var(--grey-600)' }}>
            {company.businessModelLabel} broken down into clear, plain steps.
          </p>
        </div>

        <div className="rounded-[8px] overflow-hidden" style={ARCHIVE_CARD_STYLE}>
          <div
            className="px-5 sm:px-6 py-4"
            style={{
              backgroundColor: 'var(--grey-50)',
              borderBottom: '1px solid var(--border-default)',
            }}
          >
            <p className="text-[0.94rem] leading-[1.58] max-w-[72ch]" style={{ color: 'var(--grey-800)' }}>
              {company.businessModelSummary}
            </p>
          </div>

          <div
            className="hidden md:grid items-center gap-5 px-6 py-2.5"
            style={{
              gridTemplateColumns: '44px minmax(0, 220px) minmax(0, 1fr)',
              backgroundColor: '#faf9f5',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <span className="mono-num text-[0.75rem] font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--grey-500)' }}>
              Step
            </span>
            <span className="mono-num text-[0.75rem] font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--grey-500)' }}>
              Stage
            </span>
            <span className="mono-num text-[0.75rem] font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--grey-500)' }}>
              How it works
            </span>
          </div>

          <div>
            {company.moneySteps.map((s, idx) => (
              <div
                key={s.step}
                className="grid grid-cols-1 md:grid-cols-[44px_minmax(0,220px)_minmax(0,1fr)] gap-2 md:gap-5 px-5 sm:px-6 py-4.5 items-start"
                style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)' }}
              >
                <span
                  className="hidden md:block mono-num text-[0.85rem] font-semibold pt-0.5"
                  style={{ color: 'var(--brand-600)' }}
                >
                  {s.step}
                </span>
                <div className="flex items-baseline gap-2.5 min-w-0">
                  <span
                    className="md:hidden mono-num text-[0.8rem] font-semibold shrink-0"
                    style={{ color: 'var(--brand-600)' }}
                  >
                    {s.step}
                  </span>
                  <h3 className="text-[0.96rem] font-bold leading-[1.35]" style={{ color: 'var(--grey-900)' }}>
                    {s.title}
                  </h3>
                </div>
                <p className="text-[0.92rem] leading-[1.56]" style={{ color: 'var(--grey-700)' }}>
                  {s.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Products + Beginner Takeaways */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        <section aria-labelledby="overview-products-heading" className="lg:col-span-3 space-y-4">
          <div>
            <h2
              id="overview-products-heading"
              className="text-[1.25rem] font-extrabold tracking-[-0.02em]"
              style={{ color: 'var(--grey-900)' }}
            >
              Core products &amp; services
            </h2>
            <p className="text-[0.9375rem] mt-1" style={{ color: 'var(--grey-600)' }}>
              What customers actually buy or use.
            </p>
          </div>

          <div className="rounded-[8px] overflow-hidden" style={ARCHIVE_CARD_STYLE}>
            {company.products.map((prod, idx) => (
              <div
                key={prod.name}
                className="px-5 sm:px-6 py-4"
                style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)' }}
              >
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4">
                  <h3 className="text-[0.96rem] font-bold leading-[1.35]" style={{ color: 'var(--grey-900)' }}>
                    {prod.name}
                  </h3>
                  <span
                    className="mono-num text-[0.75rem] font-medium uppercase tracking-[0.06em] shrink-0"
                    style={{ color: 'var(--brand-600)' }}
                  >
                    {prod.category}
                  </span>
                </div>
                <p className="text-[0.9rem] leading-[1.54] mt-1" style={{ color: 'var(--grey-700)' }}>
                  {prod.summary}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="overview-takeaways-heading" className="lg:col-span-2 space-y-4">
          <div>
            <h2
              id="overview-takeaways-heading"
              className="text-[1.25rem] font-extrabold tracking-[-0.02em]"
              style={{ color: 'var(--grey-900)' }}
            >
              Beginner takeaways
            </h2>
            <p className="text-[0.9375rem] mt-1" style={{ color: 'var(--grey-600)' }}>
              Three things worth remembering.
            </p>
          </div>

          <div
            className="rounded-[8px] overflow-hidden"
            style={{
              ...ARCHIVE_CARD_STYLE,
              boxShadow: 'inset 0 3px 0 #164B35, 0 1px 2px rgba(22, 75, 53, 0.04), 0 10px 24px -18px rgba(22, 75, 53, 0.14)',
            }}
          >
            <ol className="divide-y divide-[var(--border-subtle)]">
              {company.beginnerTakeaways.map((tip, i) => (
                <li key={i} className="px-5 py-4 flex items-start gap-3">
                  <span
                    className="mono-num text-[0.8rem] font-semibold pt-0.5 shrink-0"
                    style={{ color: 'var(--brand-600)' }}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="text-[0.9rem] leading-[1.55]" style={{ color: 'var(--grey-800)' }}>
                    {tip}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>

      {/* Background */}
      <section aria-labelledby="overview-background-heading" className="space-y-4">
        <div>
          <h2
            id="overview-background-heading"
            className="text-[1.25rem] font-extrabold tracking-[-0.02em]"
            style={{ color: 'var(--grey-900)' }}
          >
            Background
          </h2>
          <p className="text-[0.9375rem] mt-1" style={{ color: 'var(--grey-600)' }}>
            Plain context before diving into the numbers.
          </p>
        </div>

        <div className="rounded-[8px] overflow-hidden" style={ARCHIVE_CARD_STYLE}>
          <div className="p-5 sm:p-6">
            <p className="text-[0.96rem] leading-[1.66] max-w-[76ch]" style={{ color: 'var(--grey-800)' }}>
              {company.description}
            </p>
          </div>

          <div
            className="px-5 sm:px-6 py-4 flex flex-wrap gap-3"
            style={{
              backgroundColor: 'var(--grey-50)',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <button
              type="button"
              onClick={() => onNavigateTab('jargon')}
              className="btn-base text-[0.875rem] py-2 px-3.5 bg-white hover:bg-[var(--brand-50)] hover:text-[var(--brand-600)] hover:border-[var(--brand-200)]"
              style={{
                color: 'var(--grey-900)',
                border: '1px solid var(--border-default)',
                borderRadius: '6px',
              }}
            >
              <span>Learn jargon</span>
              <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('sources')}
              className="btn-base text-[0.875rem] py-2 px-3.5 bg-white hover:bg-[var(--brand-50)] hover:text-[var(--brand-600)] hover:border-[var(--brand-200)]"
              style={{
                color: 'var(--grey-900)',
                border: '1px solid var(--border-default)',
                borderRadius: '6px',
              }}
            >
              <span>View {company.sources.length} sources</span>
              <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
