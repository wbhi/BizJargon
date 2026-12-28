export type DataStatus = 'verified' | 'estimate' | 'unavailable';

export type AppTab = 'home' | 'overview' | 'financials' | 'jargon' | 'sources';

export type JargonCategory =
  | 'Growth & Revenue'
  | 'Profitability'
  | 'Unit Economics'
  | 'Valuation & Market'
  | 'Cash & Runway'
  | 'Business Model';

export interface SourceRef {
  id: string;
  title: string;
  publisher: string;
  type: 'SEC Filing' | 'Annual Letter' | 'Earnings Release' | 'Public Encyclopedia' | 'Structured Data' | 'Financial Reporting' | 'Investor Relations';
  covers: string;
  period: string;
  status: DataStatus;
  url: string;
}

export interface FinancialMetric {
  id: string;
  label: string;
  value: string;
  rawNumber?: number;
  unit?: string;
  period: string;
  status: DataStatus;
  changeLabel?: string;
  changeDirection?: 'up' | 'down' | 'flat';
  plainNote: string;
  sourceId?: string;
  relatedJargonId?: string;
}

export interface AnnualFinancialPoint {
  period: string;
  revenue: number;          // in billions of reporting currency
  operatingIncome?: number; // in billions of reporting currency
  netIncome?: number;       // in billions of reporting currency
  grossProfit?: number;     // in billions of reporting currency
}

export interface RevenueSegment {
  name: string;
  value: number;       // in billions
  sharePct: number;    // 0-100
  note: string;
}

export interface ProductItem {
  name: string;
  category: string;
  summary: string;
}

export interface MoneyStep {
  step: string;
  title: string;
  detail: string;
}

export interface CompanyJargonLink {
  termId: string;
  application: string;
  status?: DataStatus;
}

export interface UnavailableDisclosure {
  metric: string;
  reason: string;
  alternative: string;
}

export interface CompanyProfile {
  id: string;
  name: string;
  legalName: string;
  ticker: string | null;
  exchange: string | null;
  ownershipType: 'Public' | 'Private';
  industry: string;
  sectorKey:
    | 'hardware'
    | 'software'
    | 'semiconductors'
    | 'ecommerce'
    | 'advertising'
    | 'streaming'
    | 'retail'
    | 'automotive'
    | 'fintech'
    | 'general';
  founded: string;
  headquarters: string;
  ceo: string;
  employees: string;
  website: string;
  logoUrl?: string;
  monogram: string;
  accentHue: string;
  oneLiner: string;
  quoteSummary: string;
  description: string;
  businessModelLabel: string;
  businessModelSummary: string;
  moneySteps: MoneyStep[];
  products: ProductItem[];
  currency: string;
  currencySymbol: string;
  fiscalYearLabel: string;
  keyMetrics: FinancialMetric[];
  annualSeries: AnnualFinancialPoint[];
  segments: RevenueSegment[];
  segmentsNote?: string;
  balanceSheet: FinancialMetric[];
  marginsNote: string;
  marketShareNote: {
    status: DataStatus;
    summary: string;
  };
  fundingNote: {
    status: DataStatus;
    summary: string;
  };
  jargonLinks: CompanyJargonLink[];
  unavailableItems: UnavailableDisclosure[];
  sources: SourceRef[];
  dataOrigin: 'curated' | 'live-sec' | 'live-wiki';
  verifiedAtLabel: string;
  beginnerTakeaways: string[];
}

export interface JargonTerm {
  id: string;
  term: string;
  fullName: string;
  category: JargonCategory;
  shortDefinition: string;
  plainEnglish: string;
  analogy: string;
  formula?: string;
  whyItMatters: string;
  benchmarkNote?: string;
  sectors: Array<CompanyProfile['sectorKey'] | 'all'>;
  calculatorId?: CalculatorId;
}

export type CalculatorId =
  | 'gross-margin'
  | 'ltv-cac'
  | 'runway'
  | 'roi'
  | 'rule-of-40'
  | 'operating-margin';

export interface SearchCandidate {
  id: string;
  name: string;
  description: string;
  source: 'curated' | 'wikipedia';
  ticker?: string | null;
}

export interface LookupResult {
  status: 'ok' | 'ambiguous' | 'not-found' | 'error';
  company?: CompanyProfile;
  candidates?: SearchCandidate[];
  message?: string;
}
