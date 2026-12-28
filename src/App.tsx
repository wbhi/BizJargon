import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { findCuratedCompany } from './data/companies';
import { lookupCompany } from './services/companyLookup';
import { recordSearchHistory } from './services/userWorkspaceService';
import type { AppTab, CompanyProfile, SearchCandidate } from './types/bizjargon';
import { DossierShell } from './components/DossierShell';
import { FinancialsTab } from './components/FinancialsTab';
import { Footer } from './components/Footer';
import { HomeDossierSheet } from './components/HomeView';
import { JargonTab } from './components/JargonTab';
import { OverviewTab } from './components/OverviewTab';
import { SearchBar } from './components/SearchBar';
import { SourcesTab } from './components/SourcesTab';

const QUICK_SELECT = ['Apple', 'Microsoft', 'NVIDIA', 'Spotify', 'Costco', 'Stripe'];

function CompanySkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Verifying company from public sources">
      <div className="card-outline p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-4">
          <div className="skeleton w-14 h-14 rounded-2xl shrink-0" />
          <div className="flex-1 space-y-2.5">
            <div className="skeleton h-7 w-48" />
            <div className="skeleton h-4 w-72 max-w-full" />
            <div className="skeleton h-4 w-full max-w-[540px]" />
          </div>
        </div>
        <div className="pt-4" style={{ borderTop: '1px solid var(--border-subtle)' }}>
          <div className="skeleton h-6 w-3/4 max-w-[520px]" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="card-outline p-5 min-h-[140px] space-y-3">
            <div className="skeleton h-4 w-28" />
            <div className="skeleton h-8 w-36" />
            <div className="skeleton h-3.5 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptySheetPrompt({
  sheetName,
  onSearch,
  isLoading,
}: {
  sheetName: string;
  onSearch: (query: string) => void;
  isLoading: boolean;
}) {
  return (
    <div className="py-6 sm:py-10 max-w-[640px]">
      <p
        className="mono-num text-[0.72rem] font-medium tracking-[0.15em] uppercase mb-3"
        style={{ color: 'var(--grey-500)' }}
      >
        Sheet Pending Selection
      </p>
      <h1 className="text-[1.8rem] sm:text-[2.15rem] font-bold tracking-[-0.03em] mb-3" style={{ color: 'var(--grey-900)' }}>
        Open a company dossier for {sheetName}.
      </h1>
      <p className="text-[0.98rem] leading-[1.6] mb-6" style={{ color: 'var(--grey-600)' }}>
        Enter a company name or ticker below and BizJargon will verify its public records and populate this sheet automatically.
      </p>
      <SearchBar
        onSearch={onSearch}
        isLoading={isLoading}
        size="compact"
        placeholder="Enter a company name..."
      />
      <div className="flex flex-wrap items-center gap-2 mt-1">
        <span className="text-[0.8rem] font-medium" style={{ color: 'var(--grey-500)' }}>
          Quick dossiers:
        </span>
        {QUICK_SELECT.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => onSearch(name)}
            disabled={isLoading}
            className="inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-[6px] text-[0.78rem] font-medium bg-white hover:border-[var(--brand-600)] hover:text-[var(--brand-600)] transition-colors cursor-pointer disabled:opacity-50 focus-ring"
            style={{
              border: '1px solid var(--border-default)',
              color: 'var(--grey-700)',
            }}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<SearchCandidate[]>([]);
  const [highlightedTermId, setHighlightedTermId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const heroInputRef = useRef<HTMLInputElement>(null);

  const handleSearch = useCallback(async (query: string, targetTab: AppTab = 'overview') => {
    setErrorMessage(null);
    setCandidates([]);
    setHighlightedTermId(null);
    setSearchOpen(false);
    setIsLoading(true);
    setActiveTab(targetTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const res = await lookupCompany(query);
    setIsLoading(false);

    // Silently record search history when a user is signed in (no-op for guests)
    void recordSearchHistory({
      query,
      resultStatus: res.status,
      resolvedCompanySlug: res.company?.id ?? null,
    });

    if (res.status === 'ok' && res.company) {
      setCompany(res.company);
      setActiveTab(targetTab === 'home' ? 'overview' : targetTab);
      const slug = encodeURIComponent(res.company.id.startsWith('live-') ? res.company.name : res.company.id);
      window.history.replaceState(null, '', `#company=${slug}&tab=${targetTab === 'home' ? 'overview' : targetTab}`);
      return;
    }

    setCompany(null);
    setActiveTab('home');
    setErrorMessage(res.message || 'Unable to verify that company. Try another name or ticker.');
    setCandidates(res.candidates || []);
    window.history.replaceState(null, '', '#');
  }, []);

  useEffect(() => {
    const rawHash = window.location.hash.replace(/^#/, '');
    if (!rawHash) return;
    const params = new URLSearchParams(rawHash);
    const compParam = params.get('company');
    const tabParam = params.get('tab') as AppTab | null;
    const validTab: AppTab =
      tabParam && ['home', 'overview', 'financials', 'jargon', 'sources'].includes(tabParam)
        ? tabParam
        : 'overview';

    if (compParam) {
      const quick = findCuratedCompany(decodeURIComponent(compParam));
      if (quick) {
        setCompany(quick);
        setActiveTab(validTab === 'home' ? 'overview' : validTab);
      } else {
        void handleSearch(decodeURIComponent(compParam), validTab === 'home' ? 'overview' : validTab);
      }
    } else if (validTab === 'jargon') {
      setActiveTab('jargon');
    }
  }, [handleSearch]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
        return;
      }
      if (
        event.key === '/' &&
        !(event.target instanceof HTMLInputElement) &&
        !(event.target instanceof HTMLTextAreaElement)
      ) {
        event.preventDefault();
        if (activeTab === 'home') {
          heroInputRef.current?.focus();
        } else {
          setSearchOpen(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, searchOpen]);

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    setHighlightedTermId(null);
    if (company && tab !== 'home') {
      const slug = encodeURIComponent(company.id.startsWith('live-') ? company.name : company.id);
      window.history.replaceState(null, '', `#company=${slug}&tab=${tab}`);
    } else if (tab !== 'home') {
      window.history.replaceState(null, '', `#tab=${tab}`);
    } else {
      window.history.replaceState(null, '', '#');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInspectJargon = (termId: string) => {
    setHighlightedTermId(termId);
    setActiveTab('jargon');
    if (company) {
      const slug = encodeURIComponent(company.id.startsWith('live-') ? company.name : company.id);
      window.history.replaceState(null, '', `#company=${slug}&tab=jargon`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Quick search overlay for inner sheets */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center pt-20 px-4"
          style={{ backgroundColor: 'rgba(18, 19, 17, 0.34)', backdropFilter: 'blur(3px)' }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSearchOpen(false);
          }}
        >
          <div
            className="w-full max-w-[640px] bg-white rounded-2xl p-5 reveal"
            style={{
              border: '1px solid var(--border-default)',
              boxShadow: '0 24px 60px -20px rgba(18, 19, 17, 0.28)',
            }}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[1.05rem] font-semibold" style={{ color: 'var(--grey-900)' }}>
                Switch company
              </h2>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1.5 rounded-lg hover:bg-[var(--grey-100)] cursor-pointer"
                style={{ color: 'var(--grey-500)' }}
              >
                <X size={18} />
              </button>
            </div>
            <SearchBar
              onSearch={(q) => void handleSearch(q, activeTab === 'home' ? 'overview' : activeTab)}
              isLoading={isLoading}
              size="compact"
              autoFocus
            />
          </div>
        </div>
      )}

      <main className="flex-1">
        <DossierShell
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          company={company}
          onOpenSearch={() => setSearchOpen(true)}
        >
          {isLoading ? (
            <CompanySkeleton />
          ) : (
            <>
              {activeTab === 'home' && (
                <HomeDossierSheet
                  onSearch={(q) => void handleSearch(q, 'overview')}
                  isLoading={isLoading}
                  errorMessage={errorMessage}
                  onClearError={() => setErrorMessage(null)}
                  candidates={candidates}
                  inputRef={heroInputRef}
                />
              )}
              {activeTab === 'overview' &&
                (company ? (
                  <OverviewTab company={company} onNavigateTab={handleSelectTab} />
                ) : (
                  <EmptySheetPrompt
                    sheetName="Overview"
                    onSearch={(q) => void handleSearch(q, 'overview')}
                    isLoading={isLoading}
                  />
                ))}
              {activeTab === 'financials' &&
                (company ? (
                  <FinancialsTab
                    company={company}
                    onInspectJargon={handleInspectJargon}
                    onOpenSources={() => handleSelectTab('sources')}
                  />
                ) : (
                  <EmptySheetPrompt
                    sheetName="Financials"
                    onSearch={(q) => void handleSearch(q, 'financials')}
                    isLoading={isLoading}
                  />
                ))}
              {activeTab === 'jargon' && (
                <JargonTab
                  company={company}
                  highlightedTermId={highlightedTermId}
                  onClearHighlight={() => setHighlightedTermId(null)}
                />
              )}
              {activeTab === 'sources' &&
                (company ? (
                  <SourcesTab company={company} />
                ) : (
                  <EmptySheetPrompt
                    sheetName="Sources"
                    onSearch={(q) => void handleSearch(q, 'sources')}
                    isLoading={isLoading}
                  />
                ))}
            </>
          )}
        </DossierShell>
      </main>

      <Footer onSelectTab={handleSelectTab} />
    </div>
  );
}
