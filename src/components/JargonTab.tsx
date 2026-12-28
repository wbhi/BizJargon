import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Calculator, Search, X } from 'lucide-react';
import { JARGON_BY_ID, JARGON_CATEGORIES, JARGON_TERMS } from '../data/jargon';
import type { CalculatorId, CompanyProfile } from '../types/bizjargon';
import { StatusBadge } from './StatusBadge';

interface JargonTabProps {
  company: CompanyProfile | null;
  highlightedTermId?: string | null;
  onClearHighlight?: () => void;
}

const CALC_OPTIONS: Array<{ id: CalculatorId; label: string }> = [
  { id: 'gross-margin', label: 'Gross Margin' },
  { id: 'ltv-cac', label: 'LTV : CAC' },
  { id: 'runway', label: 'Burn & Runway' },
  { id: 'rule-of-40', label: 'Rule of 40' },
  { id: 'roi', label: 'ROI' },
];

function scrollToCalculator() {
  const el = document.getElementById('jargon-calculator');
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function MiniCalculator({
  activeCalc,
  onSelectCalc,
}: {
  activeCalc: CalculatorId;
  onSelectCalc: (id: CalculatorId) => void;
}) {
  // Inputs stored as strings so users can clear & type freely with validation
  const [gmRev, setGmRev] = useState('100');
  const [gmCogs, setGmCogs] = useState('35');

  const [ltvVal, setLtvVal] = useState('900');
  const [cacVal, setCacVal] = useState('250');

  const [cashVal, setCashVal] = useState('600000');
  const [burnVal, setBurnVal] = useState('50000');

  const [r40Growth, setR40Growth] = useState('22');
  const [r40Margin, setR40Margin] = useState('24');

  const [roiCost, setRoiCost] = useState('1000');
  const [roiReturn, setRoiReturn] = useState('1450');

  const result = useMemo((): {
    headline: string;
    label: string;
    verdict: string;
    tone: 'good' | 'caution' | 'neutral';
    error?: string;
  } => {
    if (activeCalc === 'gross-margin') {
      const r = Number(gmRev);
      const c = Number(gmCogs);
      if (Number.isNaN(r) || Number.isNaN(c) || r <= 0) {
        return { headline: '—', label: 'Gross Margin', verdict: '', tone: 'neutral', error: 'Revenue must be greater than zero to calculate a margin.' };
      }
      if (c < 0) {
        return { headline: '—', label: 'Gross Margin', verdict: '', tone: 'neutral', error: 'Direct cost (COGS) cannot be negative.' };
      }
      const gm = ((r - c) / r) * 100;
      const gp = r - c;
      return {
        headline: `${gm.toFixed(1)}%`,
        label: `Gross Margin (${gp.toFixed(2)} gross profit per ${r})`,
        verdict:
          gm >= 65
            ? 'Software-like margin — plenty of room to fund R&D, marketing, and overhead.'
            : gm >= 35
              ? 'Solid middle ground — common for consumer brands, hardware, and services.'
              : 'Thin product margin — relies on high volume and tight cost discipline (like Costco or grocery retail).',
        tone: gm >= 50 ? 'good' : gm >= 25 ? 'caution' : 'neutral',
      };
    }

    if (activeCalc === 'ltv-cac') {
      const l = Number(ltvVal);
      const c = Number(cacVal);
      if (Number.isNaN(l) || Number.isNaN(c) || c <= 0) {
        return { headline: '—', label: 'LTV : CAC Ratio', verdict: '', tone: 'neutral', error: 'Customer acquisition cost (CAC) must be greater than zero.' };
      }
      if (l < 0) {
        return { headline: '—', label: 'LTV : CAC Ratio', verdict: '', tone: 'neutral', error: 'Lifetime value (LTV) cannot be negative.' };
      }
      const ratio = l / c;
      return {
        headline: `${ratio.toFixed(2)} : 1`,
        label: 'LTV to CAC Ratio',
        verdict:
          ratio >= 3
            ? 'Healthy unit economics — every $1 spent acquiring a customer returns at least $3 in gross profit.'
            : ratio >= 1.5
              ? 'Borderline — the business makes money back, though payback may be slow.'
              : 'Warning zone — acquisition spending risks eating all customer profit.',
        tone: ratio >= 3 ? 'good' : 'caution',
      };
    }

    if (activeCalc === 'runway') {
      const cash = Number(cashVal);
      const burn = Number(burnVal);
      if (Number.isNaN(cash) || cash < 0) {
        return { headline: '—', label: 'Cash Runway', verdict: '', tone: 'neutral', error: 'Cash on hand cannot be negative.' };
      }
      if (Number.isNaN(burn)) {
        return { headline: '—', label: 'Cash Runway', verdict: '', tone: 'neutral', error: 'Enter a valid monthly net burn amount.' };
      }
      if (burn <= 0) {
        return {
          headline: 'Infinite',
          label: 'Profitable / Break-even',
          verdict: 'Zero net monthly burn means cash is stable or growing — no runway countdown.',
          tone: 'good',
        };
      }
      const months = cash / burn;
      return {
        headline: `${months.toFixed(1)} mo`,
        label: 'Estimated Cash Runway',
        verdict:
          months >= 18
            ? 'Comfortable cushion — time to execute plans without panic fundraising.'
            : months >= 9
              ? 'Watch closely — typical moment to start trimming burn or lining up new capital.'
              : 'Tight runway — under 9 months left before cash runs out at this pace.',
        tone: months >= 12 ? 'good' : 'caution',
      };
    }

    if (activeCalc === 'rule-of-40') {
      const g = Number(r40Growth);
      const m = Number(r40Margin);
      if (Number.isNaN(g) || Number.isNaN(m)) {
        return { headline: '—', label: 'Rule of 40 Score', verdict: '', tone: 'neutral', error: 'Enter valid numbers for both growth % and profit margin %.' };
      }
      const score = g + m;
      return {
        headline: `${score.toFixed(1)}%`,
        label: 'Growth + Profit Margin Score',
        verdict:
          score >= 40
            ? 'Passes the Rule of 40 — healthy balance between growth speed and profitability.'
            : 'Below 40% — either growth is slowing or losses are outweighing growth.',
        tone: score >= 40 ? 'good' : 'caution',
      };
    }

    // ROI
    const cost = Number(roiCost);
    const ret = Number(roiReturn);
    if (Number.isNaN(cost) || cost <= 0) {
      return { headline: '—', label: 'ROI', verdict: '', tone: 'neutral', error: 'Investment cost must be greater than zero.' };
    }
    if (Number.isNaN(ret)) {
      return { headline: '—', label: 'ROI', verdict: '', tone: 'neutral', error: 'Enter a valid total amount returned.' };
    }
    const roi = ((ret - cost) / cost) * 100;
    const profit = ret - cost;
    return {
      headline: `${roi >= 0 ? '+' : ''}${roi.toFixed(1)}%`,
      label: `Return on Investment (${profit >= 0 ? '+' : ''}${profit.toLocaleString('en-US', { maximumFractionDigits: 2 })} net)`,
      verdict:
        roi > 0
          ? 'Positive return — you ended up with more than you put in.'
          : roi === 0
            ? 'Break-even — you recovered the exact amount invested.'
            : 'Negative return — the investment returned less than it cost.',
      tone: roi > 0 ? 'good' : 'caution',
    };
  }, [activeCalc, gmRev, gmCogs, ltvVal, cacVal, cashVal, burnVal, r40Growth, r40Margin, roiCost, roiReturn]);

  return (
    <section id="jargon-calculator" className="jargon-panel p-5 sm:p-6 scroll-mt-6">
      <div className="flex items-start gap-3 mb-5">
        <span
          className="w-10 h-10 rounded-[5px] flex items-center justify-center shrink-0"
          style={{
            backgroundColor: '#ffffff',
            color: '#164B35',
          }}
        >
          <Calculator size={18} strokeWidth={2.2} aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-[1.2rem] font-extrabold tracking-[-0.02em]" style={{ color: '#191919' }}>
            Interactive formula sandbox
          </h2>
          <p className="text-[0.9rem] font-medium mt-0.5" style={{ color: 'var(--grey-600)' }}>
            Tweak real numbers to build intuition for each business ratio.
          </p>
        </div>
      </div>

      {/* Tactile calc selector buttons */}
      <div className="flex flex-wrap gap-2.5 mb-5">
        {CALC_OPTIONS.map((opt) => {
          const active = activeCalc === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectCalc(opt.id)}
              className={`jargon-btn text-[0.84rem] py-2.5 px-3.5 ${active ? 'jargon-btn-active' : ''}`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 items-stretch">
        {/* Inputs */}
        <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {activeCalc === 'gross-margin' && (
            <>
              <label className="block">
                <span className="text-[0.82rem] font-bold" style={{ color: '#191919' }}>
                  Product Revenue ($)
                </span>
                <input
                  type="number"
                  value={gmRev}
                  onChange={(e) => setGmRev(e.target.value)}
                  className="mt-1.5 w-full px-3.5 py-2.5 mono-num text-[0.95rem] font-semibold jargon-input"
                />
              </label>
              <label className="block">
                <span className="text-[0.82rem] font-bold" style={{ color: '#191919' }}>
                  Direct Cost / COGS ($)
                </span>
                <input
                  type="number"
                  value={gmCogs}
                  onChange={(e) => setGmCogs(e.target.value)}
                  className="mt-1.5 w-full px-3.5 py-2.5 mono-num text-[0.95rem] font-semibold jargon-input"
                />
              </label>
            </>
          )}

          {activeCalc === 'ltv-cac' && (
            <>
              <label className="block">
                <span className="text-[0.82rem] font-bold" style={{ color: '#191919' }}>
                  Customer LTV ($)
                </span>
                <input
                  type="number"
                  value={ltvVal}
                  onChange={(e) => setLtvVal(e.target.value)}
                  className="mt-1.5 w-full px-3.5 py-2.5 mono-num text-[0.95rem] font-semibold jargon-input"
                />
              </label>
              <label className="block">
                <span className="text-[0.82rem] font-bold" style={{ color: '#191919' }}>
                  Acquisition Cost / CAC ($)
                </span>
                <input
                  type="number"
                  value={cacVal}
                  onChange={(e) => setCacVal(e.target.value)}
                  className="mt-1.5 w-full px-3.5 py-2.5 mono-num text-[0.95rem] font-semibold jargon-input"
                />
              </label>
            </>
          )}

          {activeCalc === 'runway' && (
            <>
              <label className="block">
                <span className="text-[0.82rem] font-bold" style={{ color: '#191919' }}>
                  Cash on Hand ($)
                </span>
                <input
                  type="number"
                  value={cashVal}
                  onChange={(e) => setCashVal(e.target.value)}
                  className="mt-1.5 w-full px-3.5 py-2.5 mono-num text-[0.95rem] font-semibold jargon-input"
                />
              </label>
              <label className="block">
                <span className="text-[0.82rem] font-bold" style={{ color: '#191919' }}>
                  Monthly Net Burn ($)
                </span>
                <input
                  type="number"
                  value={burnVal}
                  onChange={(e) => setBurnVal(e.target.value)}
                  className="mt-1.5 w-full px-3.5 py-2.5 mono-num text-[0.95rem] font-semibold jargon-input"
                />
              </label>
            </>
          )}

          {activeCalc === 'rule-of-40' && (
            <>
              <label className="block">
                <span className="text-[0.82rem] font-bold" style={{ color: '#191919' }}>
                  YoY Revenue Growth (%)
                </span>
                <input
                  type="number"
                  value={r40Growth}
                  onChange={(e) => setR40Growth(e.target.value)}
                  className="mt-1.5 w-full px-3.5 py-2.5 mono-num text-[0.95rem] font-semibold jargon-input"
                />
              </label>
              <label className="block">
                <span className="text-[0.82rem] font-bold" style={{ color: '#191919' }}>
                  Profit or FCF Margin (%)
                </span>
                <input
                  type="number"
                  value={r40Margin}
                  onChange={(e) => setR40Margin(e.target.value)}
                  className="mt-1.5 w-full px-3.5 py-2.5 mono-num text-[0.95rem] font-semibold jargon-input"
                />
              </label>
            </>
          )}

          {activeCalc === 'roi' && (
            <>
              <label className="block">
                <span className="text-[0.82rem] font-bold" style={{ color: '#191919' }}>
                  Amount Invested ($)
                </span>
                <input
                  type="number"
                  value={roiCost}
                  onChange={(e) => setRoiCost(e.target.value)}
                  className="mt-1.5 w-full px-3.5 py-2.5 mono-num text-[0.95rem] font-semibold jargon-input"
                />
              </label>
              <label className="block">
                <span className="text-[0.82rem] font-bold" style={{ color: '#191919' }}>
                  Total Return ($)
                </span>
                <input
                  type="number"
                  value={roiReturn}
                  onChange={(e) => setRoiReturn(e.target.value)}
                  className="mt-1.5 w-full px-3.5 py-2.5 mono-num text-[0.95rem] font-semibold jargon-input"
                />
              </label>
            </>
          )}
        </div>

        {/* Result readout — flat hard-shadow box matching reference */}
        <div
          className="lg:col-span-2 p-4 flex flex-col justify-center min-h-[124px] jargon-inset"
          style={{
            backgroundColor: result.error
              ? '#fbedec'
              : result.tone === 'good'
                ? '#edf3ef'
                : result.tone === 'caution'
                  ? '#fbf4e8'
                  : '#ffffff',
          }}
        >
          {result.error ? (
            <div className="flex items-start gap-2 text-[0.875rem] font-bold" style={{ color: '#872d26' }}>
              <AlertCircle size={16} strokeWidth={2.2} className="shrink-0 mt-0.5" aria-hidden="true" />
              <span>{result.error}</span>
            </div>
          ) : (
            <>
              <div className="mono-num text-[0.74rem] font-semibold uppercase tracking-[0.06em]" style={{ color: 'var(--grey-600)' }}>
                {result.label}
              </div>
              <div
                className="mono-num text-[1.95rem] font-extrabold leading-tight my-1"
                style={{
                  color:
                    result.tone === 'good'
                      ? '#164B35'
                      : result.tone === 'caution'
                        ? '#7c4509'
                        : '#191919',
                }}
              >
                {result.headline}
              </div>
              <p className="text-[0.85rem] font-medium leading-[1.45]" style={{ color: 'var(--grey-700)' }}>
                {result.verdict}
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export function JargonTab({ company, highlightedTermId, onClearHighlight }: JargonTabProps) {
  const [filterText, setFilterText] = useState('');
  const [category, setCategory] = useState<(typeof JARGON_CATEGORIES)[number]>('All');
  const [activeCalc, setActiveCalc] = useState<CalculatorId>('gross-margin');

  useEffect(() => {
    if (highlightedTermId) {
      const term = JARGON_BY_ID[highlightedTermId];
      if (term) {
        setCategory('All');
        setFilterText('');
        if (term.calculatorId && CALC_OPTIONS.some((o) => o.id === term.calculatorId)) {
          setActiveCalc(term.calculatorId);
        }
        const el = document.getElementById(`jargon-${highlightedTermId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    }
  }, [highlightedTermId]);

  const filteredTerms = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return JARGON_TERMS.filter((t) => {
      if (category !== 'All' && t.category !== category) return false;
      if (!q) return true;
      return [t.term, t.fullName, t.shortDefinition, t.plainEnglish, t.category]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [filterText, category]);

  return (
    <div className="space-y-6 reveal" style={{ fontFamily: 'var(--font-sans)' }}>
      {/* Header panel */}
      <section className="jargon-panel p-5 sm:p-6">
        <p
          className="mono-num text-[0.72rem] font-semibold tracking-[0.18em] uppercase mb-2"
          style={{ color: 'var(--grey-600)' }}
        >
          Reference Glossary
        </p>
        <h1 className="text-[1.55rem] sm:text-[1.75rem] font-extrabold tracking-[-0.03em]" style={{ color: '#191919' }}>
          {company ? `Business jargon for ${company.name}` : 'Business jargon dictionary'}
        </h1>
        <p className="text-[0.96rem] font-medium mt-1.5 max-w-[65ch]" style={{ color: '#3b3b36' }}>
          Plain-English definitions, real everyday analogies, and interactive formulas — no finance degree required.
        </p>
      </section>

      {/* Company-specific jargon bridge */}
      {company && company.jargonLinks.length > 0 && (
        <section className="jargon-panel p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-[1.2rem] font-extrabold tracking-[-0.02em]" style={{ color: '#191919' }}>
              Terms that actually matter for {company.name}
            </h2>
            <p className="text-[0.9rem] font-medium mt-0.5" style={{ color: 'var(--grey-600)' }}>
              How each concept shows up inside {company.name}’s real business model.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {company.jargonLinks.map((link) => {
              const term = JARGON_BY_ID[link.termId];
              if (!term) return null;
              return (
                <div key={link.termId} className="jargon-card p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <div className="flex flex-wrap items-baseline gap-2 min-w-0">
                        <span className="font-extrabold text-[1rem]" style={{ color: '#191919' }}>
                          {term.term}
                        </span>
                        <span className="text-[0.8rem] font-medium" style={{ color: 'var(--grey-600)' }}>
                          {term.fullName}
                        </span>
                      </div>
                      {link.status && <StatusBadge status={link.status} compact />}
                    </div>
                    <p className="text-[0.9rem] leading-[1.55]" style={{ color: 'var(--grey-700)' }}>
                      {link.application}
                    </p>
                  </div>
                  {term.calculatorId && CALC_OPTIONS.some((o) => o.id === term.calculatorId) && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCalc(term.calculatorId!);
                        scrollToCalculator();
                      }}
                      className="jargon-btn mt-3.5 text-[0.78rem] py-2 px-3 self-start"
                    >
                      <Calculator size={13} strokeWidth={2.2} aria-hidden="true" />
                      <span>Try in calculator</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 1. Interactive Formula Sandbox UP FIRST */}
      <MiniCalculator activeCalc={activeCalc} onSelectCalc={setActiveCalc} />

      {/* 2. Plain-English Glossary DOWN — one card per row */}
      <section className="space-y-5">
        <div className="jargon-panel p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="text-[1.25rem] font-extrabold tracking-[-0.02em]" style={{ color: '#191919' }}>
                Plain-English glossary ({filteredTerms.length})
              </h2>
              <p className="text-[0.92rem] font-medium mt-0.5" style={{ color: '#3b3b36' }}>
                Filter by category or search any acronym like ARR, EBITDA, CAC, or LTV.
              </p>
            </div>

            <div className="flex items-center gap-2 px-3 py-2 w-full sm:w-[270px] jargon-input">
              <Search size={15} strokeWidth={2.2} style={{ color: '#191919' }} className="shrink-0" aria-hidden="true" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => {
                  setFilterText(e.target.value);
                  onClearHighlight?.();
                }}
                placeholder="Filter terms..."
                aria-label="Filter glossary terms"
                className="w-full min-w-0 bg-transparent outline-none text-[0.9rem] font-semibold"
                style={{ color: '#191919' }}
              />
              {filterText && (
                <button
                  type="button"
                  onClick={() => setFilterText('')}
                  aria-label="Clear filter"
                  className="cursor-pointer p-0.5"
                  style={{ color: '#191919' }}
                >
                  <X size={15} strokeWidth={2.2} />
                </button>
              )}
            </div>
          </div>

          {/* Tactile category buttons */}
          <div className="flex flex-wrap gap-2.5">
            {JARGON_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    onClearHighlight?.();
                  }}
                  className={`jargon-btn text-[0.8rem] py-2 px-3 ${active ? 'jargon-btn-active' : ''}`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Glossary Cards — ONE card per row */}
        {filteredTerms.length === 0 ? (
          <div className="jargon-panel p-8 text-center">
            <p className="font-bold text-[1rem]" style={{ color: '#191919' }}>
              No terms matched &ldquo;{filterText}&rdquo; in {category}.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilterText('');
                setCategory('All');
              }}
              className="jargon-btn mt-4 py-2.5 px-4 text-[0.875rem]"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredTerms.map((term) => {
              const isHighlighted = highlightedTermId === term.id;
              return (
                <article
                  key={term.id}
                  id={`jargon-${term.id}`}
                  className={`p-5 sm:p-6 flex flex-col justify-between min-w-0 ${
                    isHighlighted ? 'jargon-card-highlight' : 'jargon-card'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <h3 className="text-[1.25rem] font-extrabold tracking-[-0.025em]" style={{ color: '#191919' }}>
                          {term.term}
                        </h3>
                        <p
                          className="mono-num text-[0.76rem] font-semibold uppercase tracking-[0.06em] mt-0.5"
                          style={{ color: '#164B35' }}
                        >
                          {term.fullName}
                        </p>
                      </div>
                      <span className="jargon-tag">{term.category}</span>
                    </div>

                    <p
                      className="text-[0.98rem] font-medium leading-[1.62] tracking-[-0.008em] mt-3 max-w-[76ch]"
                      style={{ color: '#242421' }}
                    >
                      {term.plainEnglish}
                    </p>

                    {term.formula && (
                      <div
                        className="mt-3.5 px-3.5 py-2.5 mono-num text-[0.84rem] font-semibold"
                        style={{
                          backgroundColor: '#f5f4ef',
                          borderRadius: '6px',
                          color: '#191919',
                        }}
                      >
                        {term.formula}
                      </div>
                    )}

                    <blockquote
                      className="mt-3.5 px-4 py-2.5 text-[0.92rem] font-medium leading-[1.55] rounded-[4px]"
                      style={{
                        backgroundColor: '#f5f4ef',
                        borderLeft: '3px solid #164B35',
                        color: '#2f2f2b',
                        fontFamily: 'var(--font-sans)',
                      }}
                    >
                      &ldquo;{term.analogy}&rdquo;
                    </blockquote>
                  </div>

                  <div
                    className="mt-4 pt-3.5 flex flex-wrap items-center justify-between gap-3 text-[0.85rem] font-semibold"
                    style={{ borderTop: '1px solid #ecebe4', color: '#454540' }}
                  >
                    <span className="max-w-[68ch]">{term.whyItMatters}</span>
                    {term.calculatorId && CALC_OPTIONS.some((o) => o.id === term.calculatorId) && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveCalc(term.calculatorId!);
                          scrollToCalculator();
                        }}
                        className="jargon-btn text-[0.8rem] py-2 px-3.5"
                      >
                        <Calculator size={13} strokeWidth={2.2} aria-hidden="true" />
                        <span>Calculate</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
