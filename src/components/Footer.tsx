import type { AppTab } from '../types/bizjargon';

interface FooterProps {
  onSelectTab: (tab: AppTab) => void;
}

export function Footer({ onSelectTab }: FooterProps) {
  return (
    <footer
      style={{
        borderTop: '1px solid rgba(255, 255, 255, 0.1)',
        backgroundColor: '#000000',
      }}
    >
      <div className="w-[94%] max-w-[1340px] mx-auto py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="font-semibold text-[0.95rem] text-white">
            Biz<span style={{ color: '#78A987' }}>Jargon.</span>
          </div>
          <p className="text-[0.83rem] mt-1 max-w-[54ch]" style={{ color: '#9a9a94' }}>
            Educational business research using public SEC filings, annual letters, Wikipedia, and Wikidata.
            Not financial advice — always verify primary sources directly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[0.875rem] font-medium shrink-0" style={{ color: '#c4c4bd' }}>
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="hover:text-[var(--brand-700)] cursor-pointer whitespace-nowrap focus-ring rounded"
          >
            Search
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('jargon')}
            className="hover:text-[var(--brand-700)] cursor-pointer whitespace-nowrap focus-ring rounded"
          >
            Glossary
          </button>
          <a
            href="https://www.sec.gov/edgar/search/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--brand-700)] whitespace-nowrap focus-ring rounded"
          >
            SEC EDGAR
          </a>
        </div>
      </div>
    </footer>
  );
}
