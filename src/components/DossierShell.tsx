import type { ReactNode } from 'react';
import { Search } from 'lucide-react';
import type { AppTab, CompanyProfile } from '../types/bizjargon';
import { Paperclip } from './Paperclip';

interface DossierTabMeta {
  id: AppTab;
  label: string;
  color: string;
  slotIndex: number;
}

const DOSSIER_TABS: DossierTabMeta[] = [
  { id: 'home', label: 'Home', color: '#395F91', slotIndex: 0 },
  { id: 'jargon', label: 'Jargon', color: '#A1493E', slotIndex: 1 },
  { id: 'overview', label: 'Overview', color: '#4E7D5E', slotIndex: 2 },
  { id: 'financials', label: 'Financials', color: '#AE8933', slotIndex: 3 },
  { id: 'sources', label: 'Sources', color: '#6E5388', slotIndex: 4 },
];

// 6 physical paper layers total: depth 0 (front) + depths 1..4 (tabbed back sheets) + depth 5 (bottom-most backing sheet)
const PAPER_BG_BY_DEPTH = ['#f8f7f2', '#f2f1eb', '#ecebe4', '#e6e5dd', '#e0dfd6', '#d9d8cf'];

interface DossierShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  company: CompanyProfile | null;
  onOpenSearch: () => void;
  children: ReactNode;
  belowFolder?: ReactNode;
}

export function DossierShell({
  activeTab,
  onSelectTab,
  company,
  onOpenSearch,
  children,
  belowFolder,
}: DossierShellProps) {
  const isHome = activeTab === 'home';

  const orderedIds: AppTab[] = [
    activeTab,
    ...DOSSIER_TABS.map((t) => t.id).filter((id) => id !== activeTab),
  ];
  const getDepth = (id: AppTab) => orderedIds.indexOf(id);

  return (
    <div
      className="w-full min-h-screen py-4 sm:py-6 lg:py-7 px-2 sm:px-5 lg:px-6 overflow-x-clip flex flex-col justify-center"
      style={{ backgroundColor: '#000000' }}
    >
      {/* Centered warm grey corporate archive container (#DDDDD4) */}
      <div
        className="w-full sm:w-[95%] lg:w-[94%] max-w-[1340px] mx-auto rounded-[16px] sm:rounded-[20px] px-2.5 sm:px-7 lg:px-10 pt-8 sm:pt-10 lg:pt-12 pb-6 sm:pb-10 lg:pb-12"
        style={{ backgroundColor: '#DDDDD4' }}
      >
        {/* Unified 6-sheet stacked physical dossier across mobile, tablet, and desktop */}
        <div
          className="relative w-full"
          style={{
            paddingRight: 'var(--stack-pr)',
            paddingBottom: 'var(--stack-pb)',
          }}
        >
          {/* 6th bottom-most backing archival sheet (depth 5) */}
          <div
            className="absolute rounded-[3px] dossier-sheet pointer-events-none"
            style={{
              top: 'calc(5 * var(--step-y))',
              left: 'calc(5 * var(--step-x))',
              right: 'calc(var(--stack-pr) - 5 * var(--step-x))',
              bottom: 'calc(var(--stack-pb) - 5 * var(--step-y))',
              zIndex: 8,
              backgroundColor: PAPER_BG_BY_DEPTH[5],
              border: '1px solid #cdccc3',
              boxShadow: '2px 4px 10px rgba(0, 0, 0, 0.08)',
            }}
            aria-hidden="true"
          />

          {/* Tabbed back paper sheets (depths 4 -> 1): integer offsets keep EVERY tab label 100% crisp */}
          {DOSSIER_TABS.filter((tab) => tab.id !== activeTab)
            .sort((a, b) => getDepth(b.id) - getDepth(a.id))
            .map((tab) => {
              const depth = getDepth(tab.id);
              const paperBg = PAPER_BG_BY_DEPTH[depth];

              return (
                <div
                  key={tab.id}
                  className="absolute rounded-[3px] dossier-sheet pointer-events-none"
                  style={{
                    top: `calc(${depth} * var(--step-y))`,
                    left: `calc(${depth} * var(--step-x))`,
                    right: `calc(var(--stack-pr) - ${depth} * var(--step-x))`,
                    bottom: `calc(var(--stack-pb) - ${depth} * var(--step-y))`,
                    zIndex: 40 - depth * 6,
                    backgroundColor: paperBg,
                    border: '1px solid #d1cfc6',
                    boxShadow: '1px 2px 6px rgba(0, 0, 0, 0.07)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTab(tab.id)}
                    aria-label={`Bring ${tab.label} sheet to front`}
                    className="dossier-tab pointer-events-auto absolute flex items-center text-left font-extrabold rounded-r-[6px] sm:rounded-r-[7px] cursor-pointer focus-ring whitespace-nowrap"
                    style={{
                      top: `calc(var(--tab-top-0) + ${tab.slotIndex} * var(--tab-gap) - ${depth} * var(--step-y))`,
                      left: 'calc(100% - 1px)',
                      width: `calc(var(--tab-right) - ${depth} * var(--step-x) + 1px)`,
                      height: 'var(--tab-h)',
                      paddingLeft: `calc(var(--tab-label-x) - ${depth} * var(--step-x) + 1px)`,
                      paddingRight: '10px',
                      fontSize: 'var(--tab-fs)',
                      fontFamily: 'var(--font-sans)',
                      letterSpacing: '-0.025em',
                      backgroundColor: tab.color,
                      color: '#ffffff',
                    }}
                  >
                    {tab.label}
                  </button>
                </div>
              );
            })}

          {/* Frontmost main paper sheet (depth 0, #F8F7F2) */}
          {(() => {
            const activeMeta = DOSSIER_TABS.find((t) => t.id === activeTab) || DOSSIER_TABS[0];

            return (
              <div
                className={`relative rounded-[3px] dossier-sheet flex flex-col ${
                  isHome ? 'min-h-[340px] sm:min-h-[440px] lg:min-h-[545px]' : 'min-h-[380px] sm:min-h-[460px] lg:min-h-[545px]'
                }`}
                style={{
                  zIndex: 50,
                  backgroundColor: '#F8F7F2',
                  border: '1px solid #d7d5cc',
                  boxShadow: 'var(--shadow-sheet-front)',
                }}
              >
                {/* Metallic silver wire paperclip — proportionally scaled on mobile & tablet, exact on desktop */}
                <div className="absolute -top-[24px] sm:-top-[32px] lg:-top-[40px] right-[48px] sm:right-[92px] lg:right-[148px] z-30 opacity-90 scale-[0.54] sm:scale-[0.76] lg:scale-100 origin-top">
                  <Paperclip />
                </div>

                {/* Active sheet's own right-edge protruding index tab */}
                <button
                  type="button"
                  onClick={() => onSelectTab(activeMeta.id)}
                  aria-current="page"
                  className="flex dossier-tab dossier-tab-active absolute items-center text-left font-extrabold rounded-r-[6px] sm:rounded-r-[7px] cursor-pointer focus-ring whitespace-nowrap"
                  style={{
                    top: `calc(var(--tab-top-0) + ${activeMeta.slotIndex} * var(--tab-gap))`,
                    left: 'calc(100% - 1px)',
                    width: 'calc(var(--tab-right) + 1px)',
                    height: 'var(--tab-h)',
                    paddingLeft: 'calc(var(--tab-label-x) + 1px)',
                    paddingRight: '10px',
                    fontSize: 'var(--tab-fs)',
                    fontFamily: 'var(--font-sans)',
                    letterSpacing: '-0.025em',
                    backgroundColor: activeMeta.color,
                    color: '#ffffff',
                  }}
                >
                  {activeMeta.label}
                </button>

                {/* Masthead */}
                <div className="px-4 sm:px-8 lg:px-11 pt-5 sm:pt-7 lg:pt-9">
                  <div
                    className="pb-3.5 sm:pb-5 flex items-center justify-between gap-2"
                    style={{ borderBottom: '1px solid var(--border-default)' }}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectTab('home')}
                      className="inline-flex items-baseline whitespace-nowrap shrink-0 cursor-pointer focus-ring rounded"
                      aria-label="BizJargon Home"
                    >
                      <span
                        className="text-[1.18rem] sm:text-[1.52rem] lg:text-[1.82rem] font-extrabold tracking-[-0.035em]"
                        style={{ color: '#191919' }}
                      >
                        Biz
                      </span>
                      <span
                        className="text-[1.18rem] sm:text-[1.52rem] lg:text-[1.82rem] font-extrabold tracking-[-0.035em]"
                        style={{ color: '#164B35' }}
                      >
                        Jargon.
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                      {company && !isHome && (
                        <button
                          type="button"
                          onClick={onOpenSearch}
                          className="btn-base btn-secondary text-[0.72rem] sm:text-[0.82rem] py-1 sm:py-1.5 px-2 sm:px-3"
                          title="Search another company (shortcut: /)"
                        >
                          <Search size={12} strokeWidth={2} aria-hidden="true" />
                          <span className="hidden sm:inline">Search</span>
                        </button>
                      )}
                      <span
                        className={`${company && !isHome ? 'hidden sm:inline' : 'inline'} text-[0.54rem] sm:text-[0.68rem] lg:text-[0.74rem] font-medium tracking-[0.12em] sm:tracking-[0.17em] uppercase whitespace-nowrap`}
                        style={{ color: 'var(--grey-500)' }}
                      >
                        Corporate Archive
                      </span>
                    </div>
                  </div>
                </div>

                {/* Sheet body */}
                <div
                  key={activeTab}
                  className="flex-1 flex flex-col px-4 sm:px-8 lg:px-11 pt-5 sm:pt-8 lg:pt-9 pb-5 sm:pb-8 lg:pb-9 sheet-forward min-w-0"
                >
                  {children}
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {belowFolder && (
        <div
          className="w-full sm:w-[95%] lg:w-[94%] max-w-[1340px] mx-auto rounded-[16px] sm:rounded-[20px] px-4 sm:px-8 lg:px-10 py-8 sm:py-10 mt-10 sm:mt-16"
          style={{ backgroundColor: '#DDDDD4' }}
        >
          {belowFolder}
        </div>
      )}
    </div>
  );
}
