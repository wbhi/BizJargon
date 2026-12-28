import { ArrowRight } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { JARGON_BY_ID } from '../data/jargon';
import type { CompanyProfile, FinancialMetric } from '../types/bizjargon';
import { STATUS_META, StatusMarker } from './StatusMarker';

interface FinancialsTabProps {
  company: CompanyProfile;
  onInspectJargon: (termId: string) => void;
  onOpenSources: () => void;
}

const ARCHIVE_CARD_STYLE = {
  backgroundColor: '#ffffff',
  border: '1px solid var(--border-default)',
  boxShadow: '0 1px 2px rgba(22, 75, 53, 0.04), 0 10px 24px -18px rgba(22, 75, 53, 0.14)',
};

function MetricCell({
  metric,
  idx,
  onInspectJargon,
}: {
  metric: FinancialMetric;
  idx: number;
  onInspectJargon: (termId: string) => void;
}) {
  const isUnavailable = metric.status === 'unavailable';
  const meta = STATUS_META[metric.status];
  const changeColor =
    metric.changeDirection === 'up'
      ? '#164B35'
      : metric.changeDirection === 'down'
        ? '#872d26'
        : '#4f4f4a';
  const changePrefix =
    metric.changeDirection === 'up'
      ? '↗ '
      : metric.changeDirection === 'down'
        ? '↘ '
        : metric.changeDirection === 'flat'
          ? '— '
          : '';

  return (
    <div
      className={`relative p-5 flex flex-col justify-between min-h-[184px] min-w-0 ${
        idx > 0 ? 'border-t border-[var(--border-subtle)]' : ''
      } ${idx === 1 ? 'sm:border-t-0' : ''} ${idx === 2 ? 'lg:border-t-0' : ''} ${
        idx % 2 === 1 ? 'sm:border-l sm:border-[var(--border-subtle)]' : ''
      } ${idx % 3 !== 0 ? 'lg:border-l lg:border-[var(--border-subtle)]' : 'lg:border-l-0'}`}
      style={{
        backgroundColor: metric.status === 'estimate' ? '#fdfaf3' : isUnavailable ? '#faf9f5' : '#ffffff',
        boxShadow: `inset 0 2px 0 ${meta.bar}`,
      }}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span
            className="mono-num text-[0.75rem] font-semibold uppercase tracking-[0.06em]"
            style={{ color: 'var(--grey-600)' }}
          >
            {metric.label}
          </span>
          <StatusMarker status={metric.status} />
        </div>

        <div
          className="mono-num font-bold tracking-tight leading-[1.1] break-words"
          style={{
            fontSize: isUnavailable ? '1.15rem' : '1.7rem',
            color: isUnavailable ? 'var(--grey-500)' : 'var(--grey-900)',
          }}
        >
          {metric.value}
        </div>

        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mt-2 mb-3.5">
          <span className="mono-num text-[0.78rem] font-medium" style={{ color: 'var(--grey-500)' }}>
            {metric.period}
          </span>
          {metric.changeLabel && (
            <span
              className="mono-num text-[0.78rem] font-semibold whitespace-nowrap"
              style={{ color: changeColor }}
            >
              {changePrefix}
              {metric.changeLabel}
            </span>
          )}
        </div>
      </div>

      <div className="pt-3" style={{ borderTop: '1px solid var(--border-subtle)' }}>
        <p className="text-[0.875rem] leading-[1.52]" style={{ color: 'var(--grey-700)' }}>
          {metric.plainNote}
        </p>
        {metric.relatedJargonId && JARGON_BY_ID[metric.relatedJargonId] && (
          <button
            type="button"
            onClick={() => onInspectJargon(metric.relatedJargonId!)}
            className="inline-flex items-center gap-1 whitespace-nowrap mt-3 text-[0.8125rem] font-semibold cursor-pointer focus-ring hover:underline underline-offset-4"
            style={{ color: 'var(--brand-600)' }}
          >
            <span>Explain {JARGON_BY_ID[metric.relatedJargonId].term}</span>
            <ArrowRight size={13} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

export function FinancialsTab({ company, onInspectJargon, onOpenSources }: FinancialsTabProps) {
  const hasOperatingSeries = company.annualSeries.some((p) => typeof p.operatingIncome === 'number');
  const isStripeTpv = company.id === 'stripe';
  const yTickFormat = (v: number) =>
    isStripeTpv ? `$${v}T` : `${company.currencySymbol}${v}B`;

  const tooltipFormatter = (value: number, name: string) => {
    const label =
      name === 'revenue'
        ? isStripeTpv
          ? 'Payment Volume (TPV)'
          : 'Revenue'
        : name === 'operatingIncome'
          ? 'Operating Income'
          : name;
    return [`${isStripeTpv ? '$' : company.currencySymbol}${value.toFixed(1)}${isStripeTpv ? 'T' : 'B'}`, label];
  };

  return (
    <div className="space-y-8 reveal" style={{ fontFamily: 'var(--font-sans)' }}>
      {/* Header panel */}
      <header
        className="rounded-[8px] overflow-hidden"
        style={{
          background: 'linear-gradient(180deg, #ffffff 0%, #f8f7f2 100%)',
          border: '1px solid var(--border-default)',
          boxShadow: '0 1px 2px rgba(22, 75, 53, 0.04), 0 10px 24px -18px rgba(22, 75, 53, 0.14)',
        }}
      >
        <div className="p-5 sm:p-6 lg:p-7 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="min-w-0 max-w-[64ch]">
            <p
              className="mono-num text-[0.75rem] font-semibold tracking-[0.16em] uppercase mb-2.5"
              style={{ color: 'var(--grey-600)' }}
            >
              Financial Ledger
            </p>
            <h1
              className="text-[1.65rem] sm:text-[1.95rem] font-extrabold tracking-[-0.03em] leading-[1.14] break-words"
              style={{ color: 'var(--grey-900)' }}
            >
              Financials for {company.name}
            </h1>
            <p className="text-[0.95rem] leading-[1.58] mt-2.5" style={{ color: 'var(--grey-700)' }}>
              Latest period: <strong style={{ color: 'var(--grey-900)' }}>{company.fiscalYearLabel}</strong> ({company.currency}).
              Missing figures are marked unavailable rather than guessed.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenSources}
            className="btn-base text-[0.875rem] py-2.5 px-3.5 self-start lg:self-end bg-white hover:bg-[var(--brand-50)] hover:text-[var(--brand-600)] hover:border-[var(--brand-200)]"
            style={{
              color: 'var(--grey-900)',
              border: '1px solid var(--border-default)',
              borderRadius: '6px',
            }}
          >
            <span>Inspect sources</span>
            <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {/* Status key strip — flat, zero pills */}
        <div
          className="px-5 sm:px-6 lg:px-7 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-2.5 text-[0.84rem]"
          style={{
            borderTop: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--grey-50)',
            color: 'var(--grey-700)',
          }}
        >
          <div className="space-y-0.5">
            <StatusMarker status="verified" />
            <p className="text-[0.8125rem]" style={{ color: 'var(--grey-600)' }}>
              Official filings or disclosures
            </p>
          </div>
          <div className="space-y-0.5">
            <StatusMarker status="estimate" />
            <p className="text-[0.8125rem]" style={{ color: 'var(--grey-600)' }}>
              Reported range, proxy, or press estimate
            </p>
          </div>
          <div className="space-y-0.5">
            <StatusMarker status="unavailable" />
            <p className="text-[0.8125rem]" style={{ color: 'var(--grey-600)' }}>
              Not publicly disclosed or not live here
            </p>
          </div>
        </div>
      </header>

      {/* Key Metrics — Ruled Grid */}
      <section aria-labelledby="financials-metrics-heading" className="space-y-4">
        <div>
          <h2
            id="financials-metrics-heading"
            className="text-[1.25rem] font-extrabold tracking-[-0.02em]"
            style={{ color: 'var(--grey-900)' }}
          >
            Key numbers at a glance
          </h2>
          <p className="text-[0.9375rem] mt-1" style={{ color: 'var(--grey-600)' }}>
            Select &ldquo;Explain&rdquo; on any metric to read its plain-English definition.
          </p>
        </div>

        <div
          className="rounded-[8px] overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          style={ARCHIVE_CARD_STYLE}
        >
          {company.keyMetrics.map((metric, idx) => (
            <MetricCell key={metric.id} metric={metric} idx={idx} onInspectJargon={onInspectJargon} />
          ))}
        </div>
      </section>

      {/* Annual Performance Chart */}
      <section aria-labelledby="financials-chart-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2
              id="financials-chart-heading"
              className="text-[1.25rem] font-extrabold tracking-[-0.02em]"
              style={{ color: 'var(--grey-900)' }}
            >
              {isStripeTpv
                ? 'Total Payment Volume (TPV) trend'
                : hasOperatingSeries
                  ? 'Revenue vs. Operating Income'
                  : 'Annual revenue trend'}
            </h2>
            <p className="text-[0.9375rem] mt-1" style={{ color: 'var(--grey-600)' }}>
              {company.annualSeries.length > 0
                ? isStripeTpv
                  ? 'Total dollars processed across Stripe in trillions USD (not net revenue).'
                  : `Multi-year historical performance in billions (${company.currency}).`
                : 'Historical multi-year filing chart is unavailable for this lookup.'}
            </p>
          </div>
          {company.annualSeries.length > 0 && (
            <div className="flex flex-wrap items-center gap-4 text-[0.8125rem] font-semibold shrink-0" style={{ color: 'var(--grey-700)' }}>
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <span className="w-2.5 h-2.5 shrink-0" style={{ backgroundColor: '#164B35' }} aria-hidden="true" />
                {isStripeTpv ? 'TPV' : 'Revenue'}
              </span>
              {hasOperatingSeries && (
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <span className="w-2.5 h-2.5 shrink-0" style={{ backgroundColor: '#7aa68e' }} aria-hidden="true" />
                  Operating Income
                </span>
              )}
            </div>
          )}
        </div>

        <div className="rounded-[8px] overflow-hidden" style={ARCHIVE_CARD_STYLE}>
          <div className="p-4 sm:p-6">
            {company.annualSeries.length > 0 ? (
              <div className="w-full h-[250px] sm:h-[290px]" aria-label="Annual financial chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={company.annualSeries}
                    margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
                    barGap={6}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ecebe4" />
                    <XAxis
                      dataKey="period"
                      tick={{ fill: '#4f4f4a', fontSize: 12, fontWeight: 600 }}
                      axisLine={{ stroke: '#d8d6cd' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#4f4f4a', fontSize: 12, fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                      width={60}
                      tickFormatter={yTickFormat}
                    />
                    <Tooltip
                      formatter={tooltipFormatter}
                      cursor={{ fill: 'rgba(22, 75, 53, 0.05)' }}
                      contentStyle={{
                        borderRadius: '6px',
                        border: '1px solid #d8d6cd',
                        boxShadow: '0 8px 24px -12px rgba(22, 75, 53, 0.18)',
                        fontSize: '0.875rem',
                        fontVariantNumeric: 'tabular-nums slashed-zero',
                      }}
                    />
                    <Bar
                      dataKey="revenue"
                      name="revenue"
                      fill="#164B35"
                      radius={[2, 2, 0, 0]}
                      maxBarSize={56}
                      isAnimationActive={false}
                    />
                    {hasOperatingSeries && (
                      <Bar
                        dataKey="operatingIncome"
                        name="operatingIncome"
                        fill="#7aa68e"
                        radius={[2, 2, 0, 0]}
                        maxBarSize={56}
                        isAnimationActive={false}
                      />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div
                className="min-h-[180px] flex flex-col items-start justify-center p-4 sm:p-6"
                style={{ backgroundColor: 'var(--grey-50)' }}
              >
                <StatusMarker status="unavailable" label="No multi-year chart available" />
                <p className="text-[0.92rem] leading-[1.55] mt-2.5 max-w-[56ch]" style={{ color: 'var(--grey-700)' }}>
                  BizJargon only plots historical charts backed by verified filings. See the Sources tab for direct public registries.
                </p>
              </div>
            )}
          </div>

          <div
            className="px-5 sm:px-6 py-4"
            style={{
              background: 'linear-gradient(180deg, #faf9f5 0%, #f5f4ef 100%)',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <blockquote
              className="hang-quote-mark text-[0.94rem] font-medium leading-[1.55]"
              style={{ color: 'var(--grey-800)' }}
            >
              {company.marginsNote}”
            </blockquote>
          </div>
        </div>
      </section>

      {/* Revenue Segments + Balance Sheet / Funding & Market Share */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Segment Breakdown */}
        <section aria-labelledby="financials-segments-heading" className="space-y-4">
          <div>
            <h2
              id="financials-segments-heading"
              className="text-[1.25rem] font-extrabold tracking-[-0.02em]"
              style={{ color: 'var(--grey-900)' }}
            >
              Where revenue comes from
            </h2>
            <p className="text-[0.9375rem] mt-1" style={{ color: 'var(--grey-600)' }}>
              Segment breakdown when publicly disclosed.
            </p>
          </div>

          <div className="rounded-[8px] overflow-hidden" style={ARCHIVE_CARD_STYLE}>
            {company.segments.length > 0 ? (
              <div>
                {company.segments.map((seg, idx) => (
                  <div
                    key={seg.name}
                    className="px-5 py-4"
                    style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)' }}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                      <span className="text-[0.94rem] font-bold" style={{ color: 'var(--grey-900)' }}>
                        {seg.name}
                      </span>
                      <span className="mono-num text-[0.84rem] font-bold whitespace-nowrap" style={{ color: 'var(--grey-900)' }}>
                        {company.currencySymbol}
                        {seg.value.toFixed(1)}B{' '}
                        <span className="font-medium" style={{ color: 'var(--grey-500)' }}>
                          ({seg.sharePct.toFixed(1)}%)
                        </span>
                      </span>
                    </div>
                    <div className="w-full h-2 overflow-hidden" style={{ backgroundColor: 'var(--grey-100)' }}>
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${Math.max(seg.sharePct, 2)}%`,
                          backgroundColor: '#164B35',
                        }}
                      />
                    </div>
                    <p className="text-[0.85rem] leading-[1.48] mt-1.5" style={{ color: 'var(--grey-600)' }}>
                      {seg.note}
                    </p>
                  </div>
                ))}
                {company.segmentsNote && (
                  <p
                    className="px-5 py-3.5 text-[0.8125rem] leading-[1.5]"
                    style={{
                      backgroundColor: 'var(--grey-50)',
                      borderTop: '1px solid var(--border-subtle)',
                      color: 'var(--grey-600)',
                    }}
                  >
                    {company.segmentsNote}
                  </p>
                )}
              </div>
            ) : (
              <div className="p-5 sm:p-6">
                <StatusMarker status="unavailable" label="Segment split omitted" />
                <p className="text-[0.9rem] leading-[1.56] mt-2.5" style={{ color: 'var(--grey-700)' }}>
                  {company.segmentsNote || 'Detailed product-line splits are not included here — check the official annual report.'}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Balance Sheet / Funding / Market Share */}
        <section aria-labelledby="financials-balance-heading" className="space-y-4">
          <div>
            <h2
              id="financials-balance-heading"
              className="text-[1.25rem] font-extrabold tracking-[-0.02em]"
              style={{ color: 'var(--grey-900)' }}
            >
              Cash, funding &amp; market share
            </h2>
            <p className="text-[0.9375rem] mt-1" style={{ color: 'var(--grey-600)' }}>
              Additional health checks with transparent disclosure notes.
            </p>
          </div>

          <div className="rounded-[8px] overflow-hidden" style={ARCHIVE_CARD_STYLE}>
            <div>
              {company.balanceSheet.map((item, idx) => (
                <div
                  key={item.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-4"
                  style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)' }}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-[0.94rem] font-bold" style={{ color: 'var(--grey-900)' }}>
                        {item.label}
                      </span>
                      <StatusMarker status={item.status} />
                    </div>
                    <p className="text-[0.85rem] leading-[1.5]" style={{ color: 'var(--grey-600)' }}>
                      {item.plainNote}
                    </p>
                  </div>
                  <div
                    className="mono-num font-bold text-[1.02rem] whitespace-nowrap shrink-0 sm:pt-0.5"
                    style={{ color: item.status === 'unavailable' ? 'var(--grey-500)' : 'var(--grey-900)' }}
                  >
                    {item.value}
                  </div>
                </div>
              ))}
            </div>

            <div
              className="grid grid-cols-1 sm:grid-cols-2"
              style={{
                borderTop: '1px solid var(--border-default)',
                backgroundColor: 'var(--grey-50)',
              }}
            >
              <div className="px-5 py-4 space-y-1.5">
                <span className="block mono-num text-[0.75rem] font-semibold uppercase tracking-[0.08em]" style={{ color: 'var(--grey-600)' }}>
                  Funding / Ownership
                </span>
                <StatusMarker status={company.fundingNote.status} />
                <p className="text-[0.85rem] leading-[1.52] pt-1" style={{ color: 'var(--grey-700)' }}>
                  {company.fundingNote.summary}
                </p>
              </div>
              <div className="px-5 py-4 space-y-1.5 border-t sm:border-t-0 sm:border-l border-[var(--border-subtle)]">
                <span className="block mono-num text-[0.75rem] font-semibold uppercase tracking-[0.08em]" style={{ color: 'var(--grey-600)' }}>
                  Market Share
                </span>
                <StatusMarker status={company.marketShareNote.status} />
                <p className="text-[0.85rem] leading-[1.52] pt-1" style={{ color: 'var(--grey-700)' }}>
                  {company.marketShareNote.summary}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
