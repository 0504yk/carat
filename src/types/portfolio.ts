export type NavSection = 'home' | 'about' | 'projects' | 'works' | 'insights' | 'admin';

export type WorkCategory =
  | '전체'
  | '블로그'
  | '카드뉴스'
  | 'SNS'
  | '배너'
  | '분석 리포트'
  | 'AI 시스템';

export type WorkVisualType =
  | 'photo'
  | 'blog'
  | 'cardnews'
  | 'sns'
  | 'banner'
  | 'report'
  | 'system';

export interface KpiMetric {
  id: string;
  label: string;
  value: string;
  sublabel: string;
}

export interface MonthlyOutput {
  id: string;
  month: string;
  blog: number;
  cafe: number;
  note: string;
}

export interface BrandGrowth {
  id: string;
  brand: string;
  category: string;
  growthPercent: number;
  growthLabel: string;
  period: string;
  projectSlug: string;
}

export interface CompetencyItem {
  id: string;
  index: string;
  title: string;
  englishTitle: string;
  description: string;
  details: string[];
  featured?: boolean;
}

export interface TrustFactor {
  id: string;
  factor: string;
  method: string;
  evidence: string;
}

export interface CareerEntry {
  id: string;
  period: string;
  role: string;
  organization: string;
  summary: string;
  highlights: string[];
}

export interface ProjectItem {
  id: string;
  slug: string;
  code: string;
  name: string;
  englishName: string;
  specialty: string;
  tagline: string;
  period: string;
  role: string;
  metricLabel: string;
  metricValue: string;
  imageUrl: string;
  imageUrls?: string[];
  background: string;
  goal: string;
  strategy: string;
  execution: string[];
  result: string;
  resultNote: string;
  complianceNote: string;
  relatedWorkIds: string[];
}

export interface WorkItem {
  id: string;
  title: string;
  category: Exclude<WorkCategory, '전체'>;
  client: string;
  summary: string;
  skills: string;
  purposeAndTarget: string;
  roleAndScope: string;
  planningIntent: string;
  channel: string;
  period: string;
  visualType: WorkVisualType;
  imageUrl: string;
  imageUrls?: string[];
  excerpt: string;
  outcome: string;
}

export interface InsightItem {
  id: string;
  title: string;
  category: string;
  date: string;
  readTime: string;
  summary: string;
  body: string[];
  takeaways: string[];
}

export interface FutureMetricItem {
  id: string;
  title: string;
  description: string;
}

export interface ProfileData {
  brandName: string;
  koreanName: string;
  roleLabel: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroImageUrl: string;
  conceptStatement: string;
  aboutIntro: string;
  aboutPhilosophy: string[];
  performancePeriod: string;
  performanceDisclaimer: string;
  corePillars: {
    id: string;
    label: string;
    value: string;
    description: string;
  }[];
  kpis: KpiMetric[];
  monthlyOutputs: MonthlyOutput[];
  brandGrowths: BrandGrowth[];
  futureMetrics: FutureMetricItem[];
  competencies: CompetencyItem[];
  trustFactors: TrustFactor[];
  careerHistory: CareerEntry[];
}

export interface PortfolioData {
  updatedAt: string;
  profile: ProfileData;
  projects: ProjectItem[];
  works: WorkItem[];
  insights: InsightItem[];
}
