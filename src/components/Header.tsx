import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  FileText,
  Home,
  LineChart,
  Menu,
  Search,
  X,
} from 'lucide-react';
import type { AppTab, CompanyProfile } from '../types/bizjargon';

interface HeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  company: CompanyProfile | null;
  onOpenSearch: () => void;
}

function NavThumbnail({ id }: { id: AppTab }) {
  if (id === 'home') {
    return (
      <div
        className="w-12 h-8 rounded-[6px] shrink-0 overflow-hidden p-1.5 flex flex-col justify-between"
        style={{ backgroundColor: '#1d222b', border: '1px solid #2d3340' }}
        aria-hidden="true"
      >
        <div className="w-6 h-1 rounded-full bg-white/85" />
        <div className="flex items-center gap-1">
          <div className="w-1.5 h-1.5 rounded-[1px]" style={{ backgroundColor: '#2457ff' }} />
          <div className="w-5 h-0.5 rounded-full bg-white/45" />
        </div>
      </div>
    );
  }
  if (id === 'overview') {
    return (
      <div
        className="w-12 h-8 rounded-[6px] shrink-0 overflow-hidden p-1.5 flex items-end justify-between gap-1"
        style={{ backgroundColor: '#ebeae6', border: '1px solid var(--border-default)' }}
        aria-hidden="true"
      >
        <div className="w-4 h-4 rounded-[2px] bg-white border border-[#d6d6d2]" />
        <div className="flex-1 space-y-1">
          <div className="h-1 rounded-full bg-[#111215]/70 w-full" />
          <div className="h-1 rounded-full bg-[#2457ff] w-2/3" />
        </div>
      </div>
    );
  }
  if (id === 'financials') {
    return (
      <div
        className="w-12 h-8 rounded-[6px] shrink-0 overflow-hidden p-1.5 flex items-end gap-[3px]"
        style={{ backgroundColor: '#f3f4f8', border: '1px solid var(--border-default)' }}
        aria-hidden="true"
      >
        <div className="flex-1 h-2 rounded-[1px] bg-[#9bb2ff]" />
        <div className="flex-1 h-3.5 rounded-[1px] bg-[#5c82ff]" />
        <div className="flex-1 h-5 rounded-[1px] bg-[#2457ff]" />
        <div className="flex-1 h-4 rounded-[1px] bg-[#111215]/75" />
      </div>
    );
  }
  if (id === 'jargon') {
    return (
      <div
        className="w-12 h-8 rounded-[6px] shrink-0 overflow-hidden p-1.5 flex flex-col justify-center gap-1"
        style={{ backgroundColor: '#ffffff', border: '1px solid var(--border-default)' }}
        aria-hidden="true"
      >
        <div className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-[1px]" style={{ backgroundColor: '#2457ff' }} />
          <div className="h-1 rounded-full bg-[#111215]/80 flex-1" />
        </div>
        <div className="h-1 rounded-full bg-[#9aa0aa] w-4/5" />
        <div className="h-1 rounded-full bg-[#d0d3d9] w-3/5" />
      </div>
    );
  }
  return (
    <div
      className="w-12 h-8 rounded-[6px] shrink-0 overflow-hidden p-1.5 flex flex-col justify-between"
      style={{ backgroundColor: '#ecebe7', border: '1px solid var(--border-default)' }}
      aria-hidden="true"
    >
      <div className="flex items-center justify-between">
        <div className="w-5 h-1 rounded-full bg-[#111215]/75" />
        <div className="w-2.5 h-1.5 rounded-full" style={{ backgroundColor: '#2457ff' }} />
      </div>
      <div className="w-full h-1 rounded-full bg-[#c9cbc6]" />
      <div className="w-3/4 h-1 rounded-full bg-[#c9cbc6]" />
    </div>
  );
}

export function Header({ activeTab, onSelectTab, company, onOpenSearch }: HeaderProps) {
  const isHome = activeTab === 'home';
  const [panelOpen, setPanelOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1100 : false
  );

  // Open showcase panel automatically on wide desktop Home; collapse on inner pages / mobile
  useEffect(() => {
    if (isHome && window.innerWidth >= 1100) {
      setPanelOpen(true);
    } else if (!isHome) {
      setPanelOpen(false);
    }
  }, [isHome]);

  const navItems: Array<{
    id: AppTab;
    num: string;
    label: string;
    Icon: typeof Home;
    requiresCompany?: boolean;
  }> = [
    { id: 'home', num: '01', label: 'Home', Icon: Home },
    { id: 'overview', num: '02', label: 'Overview', Icon: Building2, requiresCompany: true },
    { id: 'financials', num: '03', label: 'Financials', Icon: LineChart, requiresCompany: true },
    { id: 'jargon', num: '04', label: 'Jargon', Icon: BookOpen },
    { id: 'sources', num: '05', label: 'Sources', Icon: FileText, requiresCompany: true },
  ];

  const handleNavigate = (tab: AppTab) => {
    onSelectTab(tab);
    if (window.innerWidth < 1100 || tab !== 'home') {
      setPanelOpen(false);
    }
  };

  return (
    <>
      <header
        className={isHome ? 'relative z-40' : 'sticky top-0 z-40 surface-fade'}
        style={{
          borderBottom: isHome ? 'none' : '1px solid var(--border-subtle)',
        }}
      >
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-3">
          {/* Wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-ring rounded-lg py-1"
            aria-label="BizJargon Home"
          >
            <span
              className="w-7 h-7 rounded-[7px] flex items-center justify-center font-semibold text-white shrink-0"
              style={{
                backgroundColor: 'var(--grey-900)',
                fontFamily: 'var(--font-serif)',
                fontSize: '1.05rem',
              }}
            >
              B
            </span>
            <span className="font-semibold tracking-tight text-[1rem]" style={{ color: 'var(--grey-900)' }}>
              Biz<span style={{ color: 'var(--brand-600)' }}>Jargon</span>
            </span>
          </button>

          {/* Compact desktop inline nav on inner pages only (Home uses the floating agency panel) */}
          {!isHome && (
            <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
              {navItems.map(({ id, label, Icon, requiresCompany }) => {
                const disabled = Boolean(requiresCompany && !company);
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleNavigate(id)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-3 py-1.5 rounded-lg text-[0.875rem] font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-ring"
                    style={{
                      backgroundColor: active ? '#ffffff' : 'transparent',
                      color: active ? 'var(--brand-600)' : 'var(--grey-600)',
                      border: active ? '1px solid var(--border-default)' : '1px solid transparent',
                    }}
                  >
                    <Icon size={14} strokeWidth={1.9} aria-hidden="true" />
                    {label}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Right controls */}
          <div className="flex items-center gap-2 shrink-0">
            {company && !isHome && (
              <button
                type="button"
                onClick={onOpenSearch}
                className="btn-base btn-secondary text-[0.85rem] py-2 px-3"
                title="Search another company (shortcut: /)"
              >
                <Search size={14} strokeWidth={2} aria-hidden="true" />
                <span className="hidden sm:inline">Search</span>
                <kbd
                  className="hidden lg:inline-flex items-center justify-center rounded px-1.5 py-0.5 text-[0.72rem] font-medium mono-num"
                  style={{
                    backgroundColor: 'var(--grey-50)',
                    border: '1px solid var(--border-default)',
                    color: 'var(--grey-500)',
                  }}
                >
                  /
                </kbd>
              </button>
            )}

            {/* Toggle button for floating Swiss menu (shown whenever panel is closed) */}
            {!panelOpen && (
              <button
                type="button"
                onClick={() => setPanelOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={panelOpen}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white text-[0.85rem] font-medium cursor-pointer transition-colors hover:border-[var(--border-strong)] focus-ring whitespace-nowrap"
                style={{
                  border: '1px solid var(--border-default)',
                  color: 'var(--grey-900)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <Menu size={15} strokeWidth={2} aria-hidden="true" />
                <span>Menu</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile quick tab strip on inner pages */}
        {!isHome && (
          <nav aria-label="Mobile navigation" className="md:hidden grid grid-cols-5 px-2 pb-2 gap-1">
            {navItems.map(({ id, label, Icon, requiresCompany }) => {
              const disabled = Boolean(requiresCompany && !company);
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleNavigate(id)}
                  className="flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-lg text-[0.75rem] font-medium whitespace-nowrap disabled:opacity-35 disabled:cursor-not-allowed focus-ring"
                  style={{
                    backgroundColor: active ? '#ffffff' : 'transparent',
                    color: active ? 'var(--brand-600)' : 'var(--grey-600)',
                    border: active ? '1px solid var(--border-default)' : '1px solid transparent',
                  }}
                >
                  <Icon size={14} strokeWidth={1.9} aria-hidden="true" />
                  <span>{label === 'Financials' ? 'Money' : label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Floating rounded rectangular navigation panel (inspired by Swiss reference) */}
      {panelOpen && (
        <aside
          aria-label="Go anywhere navigation"
          className="fixed top-4 right-4 sm:top-5 sm:right-6 z-50 w-[min(286px,calc(100vw-2rem))] bg-white rounded-[20px] nav-panel-in"
          style={{
            border: '1px solid var(--border-default)',
            boxShadow: 'var(--shadow-floating)',
          }}
        >
          {/* Circular close button */}
          <button
            type="button"
            onClick={() => setPanelOpen(false)}
            aria-label="Close navigation menu"
            className="absolute -top-2 -right-2 sm:top-3 sm:right-3 w-9 h-9 rounded-full bg-white flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--grey-50)] focus-ring"
            style={{
              border: '1px solid var(--border-default)',
              boxShadow: '0 4px 12px rgba(17, 18, 21, 0.08)',
              color: 'var(--grey-800)',
            }}
          >
            <X size={16} strokeWidth={1.9} aria-hidden="true" />
          </button>

          <div className="p-5 pt-6">
            <div className="flex items-center gap-2 mb-4">
              <span className="w-3 h-[1px]" style={{ backgroundColor: 'var(--brand-600)' }} aria-hidden="true" />
              <span
                className="text-[0.6875rem] font-semibold tracking-[0.12em] uppercase"
                style={{ color: 'var(--grey-500)' }}
              >
                Go Anywhere
              </span>
            </div>

            <nav className="space-y-1">
              {navItems.map(({ id, num, label, requiresCompany }) => {
                const disabled = Boolean(requiresCompany && !company);
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleNavigate(id)}
                    title={disabled ? 'Search a company first to unlock this view' : label}
                    className="w-full py-2 px-1.5 rounded-[10px] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer hover:bg-[var(--grey-50)] disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-transparent focus-ring"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="mono-num text-[0.72rem] font-medium shrink-0"
                        style={{ color: active ? 'var(--brand-600)' : 'var(--grey-400)' }}
                      >
                        {num}
                      </span>
                      <span
                        className="text-[0.95rem] font-medium truncate"
                        style={{ color: active ? 'var(--brand-600)' : 'var(--grey-900)' }}
                      >
                        {label}
                      </span>
                    </div>
                    <NavThumbnail id={id} />
                  </button>
                );
              })}
            </nav>

            <div className="mt-5 pt-4" style={{ borderTop: '1px solid var(--border-subtle)' }}>
              <button
                type="button"
                onClick={() => (company && !isHome ? onOpenSearch() : handleNavigate('jargon'))}
                className="btn-base btn-primary w-full rounded-[12px] py-3 px-4 text-[0.9rem]"
                style={{ justifyContent: 'space-between' }}
              >
                <span>{company && !isHome ? 'Search company' : 'Glossary'}</span>
                <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
              </button>
              <p className="text-[0.78rem] mt-2.5 px-1 mono-num" style={{ color: 'var(--grey-500)' }}>
                {company ? `${company.name} · ${company.ticker || 'Private'}` : 'public filings · zero guesses'}
              </p>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
