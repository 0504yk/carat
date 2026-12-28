import type {
  InsightItem,
  PortfolioData,
  ProjectItem,
  WorkItem
} from '../src/types/portfolio.ts';

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB per image
export const MAX_REDIS_IMAGE_BYTES = 3.5 * 1024 * 1024; // Safe ceiling for REST KV payloads
export const SAFE_UPLOAD_NAME_RE = /^[a-f0-9-]{36}\.(jpg|png|gif|webp)$/;

const VALID_WORK_CATEGORIES = new Set([
  '블로그',
  '카드뉴스',
  'SNS',
  '배너',
  '분석 리포트',
  'AI 시스템'
]);

const VALID_VISUAL_TYPES = new Set([
  'photo',
  'blog',
  'cardnews',
  'sns',
  'banner',
  'report',
  'system'
]);

export function detectImageFormat(buf: Buffer): { ext: 'jpg' | 'png' | 'gif' | 'webp'; mime: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
    return { ext: 'gif', mime: 'image/gif' };
  }
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

export function mimeFromExt(filename: string): string {
  if (filename.endsWith('.jpg')) return 'image/jpeg';
  if (filename.endsWith('.png')) return 'image/png';
  if (filename.endsWith('.gif')) return 'image/gif';
  return 'image/webp';
}

export function isSafeUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed === '') return true;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidId(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 120;
}

function asString(value: unknown, fallback = '', maxLen = 10000): string {
  if (typeof value !== 'string') return fallback;
  return value.slice(0, maxLen);
}

function asStringArray(value: unknown, maxItems = 50, maxLen = 4000): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry): entry is string => typeof entry === 'string')
    .slice(0, maxItems)
    .map((entry) => entry.slice(0, maxLen));
}

export function sanitizeProjectItem(input: unknown, fallbackId?: string): ProjectItem | null {
  if (!input || typeof input !== 'object') return null;
  const p = input as Partial<ProjectItem>;
  const id = isValidId(p.id) ? p.id.trim() : fallbackId || '';
  if (!id || typeof p.name !== 'string' || !p.name.trim()) return null;
  if (p.imageUrl !== undefined && !isSafeUrl(p.imageUrl)) return null;
  if (p.imageUrls !== undefined) {
    if (!Array.isArray(p.imageUrls) || p.imageUrls.length > 30 || !p.imageUrls.every(isSafeUrl)) {
      return null;
    }
  }
  const imageUrls = Array.isArray(p.imageUrls)
    ? p.imageUrls.map((u) => u.trim()).filter(Boolean)
    : undefined;
  const imageUrl = typeof p.imageUrl === 'string' ? p.imageUrl.trim() : imageUrls?.[0] || '';

  return {
    id,
    slug: asString(p.slug, id, 120).trim() || id,
    code: asString(p.code, '01', 20),
    name: p.name.trim().slice(0, 120),
    englishName: asString(p.englishName, p.name.trim(), 120),
    specialty: asString(p.specialty, '', 200),
    tagline: asString(p.tagline, '', 500),
    period: asString(p.period, '', 120),
    role: asString(p.role, '', 300),
    metricLabel: asString(p.metricLabel, '', 200),
    metricValue: asString(p.metricValue, '', 120),
    imageUrl,
    ...(imageUrls ? { imageUrls } : {}),
    background: asString(p.background),
    goal: asString(p.goal),
    strategy: asString(p.strategy),
    execution: asStringArray(p.execution, 30, 1000),
    result: asString(p.result),
    resultNote: asString(p.resultNote, '', 1000),
    complianceNote: asString(p.complianceNote, '', 1000),
    relatedWorkIds: asStringArray(p.relatedWorkIds, 30, 120)
  };
}

export function sanitizeWorkItem(input: unknown, fallbackId?: string): WorkItem | null {
  if (!input || typeof input !== 'object') return null;
  const w = input as Partial<WorkItem>;
  const id = isValidId(w.id) ? w.id.trim() : fallbackId || '';
  if (!id || typeof w.title !== 'string' || !w.title.trim()) return null;
  if (w.imageUrl !== undefined && !isSafeUrl(w.imageUrl)) return null;
  if (w.imageUrls !== undefined) {
    if (!Array.isArray(w.imageUrls) || w.imageUrls.length > 30 || !w.imageUrls.every(isSafeUrl)) {
      return null;
    }
  }
  const category =
    typeof w.category === 'string' && VALID_WORK_CATEGORIES.has(w.category)
      ? w.category
      : '블로그';
  const visualType =
    typeof w.visualType === 'string' && VALID_VISUAL_TYPES.has(w.visualType)
      ? w.visualType
      : 'blog';
  const imageUrls = Array.isArray(w.imageUrls)
    ? w.imageUrls.map((u) => u.trim()).filter(Boolean)
    : undefined;
  const imageUrl = typeof w.imageUrl === 'string' ? w.imageUrl.trim() : imageUrls?.[0] || '';

  return {
    id,
    title: w.title.trim().slice(0, 200),
    category: category as WorkItem['category'],
    client: asString(w.client, '', 120),
    summary: asString(w.summary, '', 600),
    skills: asString(w.skills, '', 240),
    purposeAndTarget: asString(w.purposeAndTarget, '', 2000),
    roleAndScope: asString(w.roleAndScope, '', 2000),
    planningIntent: asString(w.planningIntent, '', 3000),
    channel: asString(w.channel, '', 300),
    period: asString(w.period, '', 120),
    visualType: visualType as WorkItem['visualType'],
    imageUrl,
    ...(imageUrls ? { imageUrls } : {}),
    excerpt: asString(w.excerpt, '', 10000),
    outcome: asString(w.outcome, '', 2000)
  };
}

export function sanitizeInsightItem(input: unknown, fallbackId?: string): InsightItem | null {
  if (!input || typeof input !== 'object') return null;
  const ins = input as Partial<InsightItem>;
  const id = isValidId(ins.id) ? ins.id.trim() : fallbackId || '';
  if (!id || typeof ins.title !== 'string' || !ins.title.trim()) return null;
  if (!Array.isArray(ins.body)) return null;

  return {
    id,
    title: ins.title.trim().slice(0, 240),
    category: asString(ins.category, '콘텐츠 전략', 120),
    date: asString(ins.date, new Date().toISOString().slice(0, 10).replace(/-/g, '.'), 40),
    readTime: asString(ins.readTime, '3 min read', 40),
    summary: asString(ins.summary, '', 1000),
    body: asStringArray(ins.body, 80, 5000),
    takeaways: asStringArray(ins.takeaways, 20, 1000)
  };
}

export function sanitizePortfolioPayload(input: unknown): PortfolioData | null {
  if (!input || typeof input !== 'object') return null;
  const candidate = input as Partial<PortfolioData>;

  if (
    !candidate.profile ||
    typeof candidate.profile !== 'object' ||
    !Array.isArray(candidate.projects) ||
    !Array.isArray(candidate.works) ||
    !Array.isArray(candidate.insights)
  ) {
    return null;
  }

  if (!isSafeUrl(candidate.profile.heroImageUrl)) {
    return null;
  }

  const projects: ProjectItem[] = [];
  for (const raw of candidate.projects) {
    const clean = sanitizeProjectItem(raw);
    if (!clean) return null;
    projects.push(clean);
  }

  const works: WorkItem[] = [];
  for (const raw of candidate.works) {
    const clean = sanitizeWorkItem(raw);
    if (!clean) return null;
    works.push(clean);
  }

  const insights: InsightItem[] = [];
  for (const raw of candidate.insights) {
    const clean = sanitizeInsightItem(raw);
    if (!clean) return null;
    insights.push(clean);
  }

  const today = new Date().toISOString().slice(0, 10);
  return {
    updatedAt: today,
    profile: candidate.profile,
    projects,
    works,
    insights
  };
}
