import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Check,
  Download,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X
} from 'lucide-react';
import type {
  BrandGrowth,
  InsightItem,
  MonthlyOutput,
  PortfolioData,
  ProjectItem,
  WorkCategory,
  WorkItem,
  WorkVisualType
} from '../types/portfolio.ts';
import { getImageList } from '../utils/images.ts';
import { ImageGalleryUploader } from './ImageGalleryUploader.tsx';

interface AdminViewProps {
  data: PortfolioData;
  token: string | null;
  onLoginSuccess: (token: string) => void;
  onLogout: () => void;
  onDataUpdated: (updated: PortfolioData) => void;
}

type AdminTab = 'overview' | 'metrics' | 'projects' | 'works' | 'insights';

const WORK_CATEGORIES: Exclude<WorkCategory, '전체'>[] = [
  '블로그',
  '카드뉴스',
  'SNS',
  '배너',
  '분석 리포트',
  'AI 시스템'
];

const VISUAL_TYPES: { value: WorkVisualType; label: string }[] = [
  { value: 'blog', label: '블로그 레이아웃' },
  { value: 'cardnews', label: '카드뉴스 시안' },
  { value: 'sns', label: 'SNS 에디토리얼' },
  { value: 'banner', label: '배너 사양' },
  { value: 'report', label: '분석 리포트' },
  { value: 'system', label: '시스템 매뉴얼' },
  { value: 'photo', label: '첨부 이미지 사용' }
];

function cloneData(source: PortfolioData): PortfolioData {
  return JSON.parse(JSON.stringify(source)) as PortfolioData;
}

interface AdminStatus {
  environment: 'vercel' | 'local';
  database: 'upstash-redis' | 'local-file' | 'unconfigured';
  imageStorage: 'vercel-blob' | 'upstash-redis' | 'local-file' | 'unconfigured';
  passcodeConfigured: boolean;
  sessionSecretPersistent: boolean;
}

async function parseJsonSafe<T>(res: Response): Promise<T | null> {
  try {
    const text = await res.text();
    if (!text) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

const inputCls =
  'w-full px-3.5 py-2.5 text-sm bg-[#FAF9FC] border border-[#DDD6E8] text-[#211A2C] placeholder:text-[#8E849E] focus:outline-none focus:border-[#5B3E8E]';
const labelCls = 'block text-xs font-semibold text-[#574E66] mb-1.5';

export function AdminView({
  data,
  token,
  onLoginSuccess,
  onLogout,
  onDataUpdated
}: AdminViewProps) {
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [draft, setDraft] = useState<PortfolioData>(() => cloneData(data));
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [showResetModal, setShowResetModal] = useState(false);

  const [selectedProjectId, setSelectedProjectId] = useState<string>(data.projects[0]?.id || '');
  const [selectedWorkId, setSelectedWorkId] = useState<string>(data.works[0]?.id || '');
  const [selectedInsightId, setSelectedInsightId] = useState<string>(data.insights[0]?.id || '');
  const [serverStatus, setServerStatus] = useState<AdminStatus | null>(null);

  useEffect(() => {
    if (!isDirty) {
      setDraft(cloneData(data));
    }
  }, [data, isDirty]);

  useEffect(() => {
    if (!token) {
      setServerStatus(null);
      return;
    }
    let active = true;
    fetch('/api/admin/status', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => (res.ok ? parseJsonSafe<AdminStatus>(res) : null))
      .then((status) => {
        if (active && status) {
          setServerStatus(status);
        }
      })
      .catch(() => {
        // Ignore status banner failures
      });
    return () => {
      active = false;
    };
  }, [token]);

  const monthlyTotals = useMemo(() => {
    const blog = draft.profile.monthlyOutputs.reduce((sum, item) => sum + (Number(item.blog) || 0), 0);
    const cafe = draft.profile.monthlyOutputs.reduce((sum, item) => sum + (Number(item.cafe) || 0), 0);
    return { blog, cafe, total: blog + cafe };
  }, [draft.profile.monthlyOutputs]);

  const updateDraft = (updater: (next: PortfolioData) => void) => {
    setDraft((prev) => {
      const next = cloneData(prev);
      updater(next);
      return next;
    });
    setIsDirty(true);
    setStatusMessage(null);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      setAuthError('비밀번호를 입력해 주세요.');
      return;
    }
    setIsLoggingIn(true);
    setAuthError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() })
      });
      const payload = await parseJsonSafe<{ token?: string; error?: string }>(res);
      if (!payload) {
        setAuthError(
          `서버 응답을 해석할 수 없습니다 (HTTP ${res.status}). API 함수와 Vercel 설정을 확인해 주세요.`
        );
        return;
      }
      if (!res.ok || !payload.token) {
        setAuthError(payload.error || '인증에 실패했습니다.');
        return;
      }
      setPasscode('');
      onLoginSuccess(payload.token);
    } catch {
      setAuthError('서버와 통신할 수 없습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSave = async () => {
    if (!token) return;
    setIsSaving(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/admin/portfolio', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(draft)
      });
      const payload = await parseJsonSafe<PortfolioData & { error?: string }>(res);
      if (res.status === 401) {
        onLogout();
        setAuthError('세션이 만료되었습니다. 다시 로그인해 주세요.');
        return;
      }
      if (!res.ok || !payload || !payload.profile) {
        setStatusMessage({
          type: 'error',
          text: payload?.error || `저장에 실패했습니다 (HTTP ${res.status}).`
        });
        return;
      }
      onDataUpdated(payload);
      setDraft(cloneData(payload));
      setIsDirty(false);
      setStatusMessage({ type: 'success', text: '변경 사항이 저장되어 포트폴리오에 반영되었습니다.' });
    } catch {
      setStatusMessage({ type: 'error', text: '저장 중 네트워크 오류가 발생했습니다.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    if (!token) return;
    setShowResetModal(false);
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const restored = await parseJsonSafe<PortfolioData & { error?: string }>(res);
      if (res.status === 401) {
        onLogout();
        setAuthError('세션이 만료되었습니다. 다시 로그인해 주세요.');
        return;
      }
      if (!res.ok || !restored || !restored.profile) {
        setStatusMessage({
          type: 'error',
          text: restored?.error || `초기 데이터 복원에 실패했습니다 (HTTP ${res.status}).`
        });
        return;
      }
      onDataUpdated(restored);
      setDraft(cloneData(restored));
      setIsDirty(false);
      setSelectedProjectId(restored.projects[0]?.id || '');
      setSelectedWorkId(restored.works[0]?.id || '');
      setSelectedInsightId(restored.insights[0]?.id || '');
      setStatusMessage({ type: 'success', text: '초기 기본 데이터로 복원되었습니다.' });
    } catch {
      setStatusMessage({ type: 'error', text: '복원 요청 중 오류가 발생했습니다.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `its-me-portfolio-backup-${draft.updatedAt}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  // Unauthenticated gate
  if (!token) {
    return (
      <div className="max-w-[440px] mx-auto px-5 py-24 sm:py-32">
        <div className="border border-[#DDD6E8] bg-[#FAF9FC] p-8 sm:p-10 space-y-7">
          <div className="space-y-2.5">
            <div className="w-10 h-10 bg-[#F2EFF7] border border-[#DDD6E8] flex items-center justify-center text-[#5B3E8E]">
              <Lock className="w-4 h-4" />
            </div>
            <h1 className="font-display text-3xl font-semibold text-[#211A2C] tracking-tight pt-1">
              Admin Console
            </h1>
            <p className="text-sm text-[#574E66] leading-relaxed">
              포트폴리오 성과 수치, 프로젝트, 작업물 아카이브, 인사이트를 수정하려면 관리자 비밀번호를 입력해 주세요.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-passcode" className={labelCls}>
                관리자 비밀번호
              </label>
              <input
                id="admin-passcode"
                type="password"
                autoComplete="current-password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="비밀번호 입력"
                className={inputCls}
              />
            </div>

            {authError && (
              <p role="alert" className="text-xs text-[#9E2A2B] bg-[#FAF0F0] border border-[#E6C5C5] px-3 py-2">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3 bg-[#211A2C] text-[#FAF9FC] text-sm font-medium hover:bg-[#5B3E8E] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isLoggingIn ? '확인 중...' : '관리자 로그인'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const activeProject = draft.projects.find((p) => p.id === selectedProjectId) || draft.projects[0];
  const activeWork = draft.works.find((w) => w.id === selectedWorkId) || draft.works[0];
  const activeInsight = draft.insights.find((i) => i.id === selectedInsightId) || draft.insights[0];

  const addProject = () => {
    const newId = `proj-${Date.now()}`;
    const newProj: ProjectItem = {
      id: newId,
      slug: `project-${Date.now()}`,
      code: String(draft.projects.length + 1).padStart(2, '0'),
      name: '새 프로젝트',
      englishName: 'NEW PROJECT',
      specialty: '콘텐츠 마케팅',
      tagline: '프로젝트 한 줄 요약을 입력하세요.',
      period: '2026.01 — 현재',
      role: '키워드 전략 · 콘텐츠 기획 · 운영',
      metricLabel: '주요 성과 지표',
      metricValue: '-',
      imageUrl: '',
      imageUrls: [],
      background: '',
      goal: '',
      strategy: '',
      execution: ['실행 내용을 입력하세요.'],
      result: '',
      resultNote: '마케팅 활동과 함께 나타난 지표입니다.',
      complianceNote: '공개 가능한 범위 내에서만 기록합니다.',
      relatedWorkIds: []
    };
    updateDraft((next) => {
      next.projects.push(newProj);
    });
    setSelectedProjectId(newId);
  };

  const addWork = () => {
    const newId = `work-${Date.now()}`;
    const newWork: WorkItem = {
      id: newId,
      title: '새 작업물',
      category: '블로그',
      client: '브랜드명',
      summary: '작업물 요약을 입력하세요.',
      skills: 'SEO · 원고 기획',
      purposeAndTarget: '',
      roleAndScope: '',
      planningIntent: '',
      channel: '네이버 블로그',
      period: '2026.12',
      visualType: 'blog',
      imageUrl: '',
      imageUrls: [],
      excerpt: '',
      outcome: ''
    };
    updateDraft((next) => {
      next.works.unshift(newWork);
    });
    setSelectedWorkId(newId);
  };

  const addInsight = () => {
    const newId = `ins-${Date.now()}`;
    const newInsight: InsightItem = {
      id: newId,
      title: '새 인사이트 글',
      category: '콘텐츠 전략',
      date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
      readTime: '3 min read',
      summary: '핵심 요약을 입력하세요.',
      body: ['본문 첫 문단을 입력하세요.'],
      takeaways: ['핵심 정리 1']
    };
    updateDraft((next) => {
      next.insights.unshift(newInsight);
    });
    setSelectedInsightId(newId);
  };

  const addMonthlyRow = () => {
    const newRow: MonthlyOutput = {
      id: `m-${Date.now()}`,
      month: `${draft.profile.monthlyOutputs.length + 1}월`,
      blog: 0,
      cafe: 0,
      note: ''
    };
    updateDraft((next) => {
      next.profile.monthlyOutputs.push(newRow);
    });
  };

  const addBrandGrowth = () => {
    const row: BrandGrowth = {
      id: `bg-${Date.now()}`,
      brand: '새 브랜드',
      category: '콘텐츠 마케팅',
      growthPercent: 20,
      growthLabel: '+20%',
      period: '담당 기간 내 월 검색수 변화',
      projectSlug: draft.projects[0]?.slug || ''
    };
    updateDraft((next) => {
      next.profile.brandGrowths.push(row);
    });
  };

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'overview', label: '기본 정보 · 소개' },
    { id: 'metrics', label: '성과 · 월별 데이터' },
    { id: 'projects', label: `프로젝트 (${draft.projects.length})` },
    { id: 'works', label: `작업물 (${draft.works.length})` },
    { id: 'insights', label: `인사이트 (${draft.insights.length})` }
  ];

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-10 sm:pt-12 pb-12 space-y-8">
      {/* Admin Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#DDD6E8]">
        <div>
          <p className="text-xs font-medium text-[#5B3E8E] mb-1">Admin Workspace</p>
          <h1 className="font-display text-3xl font-semibold text-[#211A2C] tracking-tight">
            포트폴리오 관리자
          </h1>
          <p className="text-xs text-[#726882] mt-1 font-mono-tabular">
            마지막 저장일: {draft.updatedAt}
            {isDirty ? ' · 저장되지 않은 변경 사항 있음' : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#211A2C] border border-[#DDD6E8] hover:border-[#211A2C] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>JSON 백업</span>
          </button>
          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#574E66] border border-[#DDD6E8] hover:border-[#211A2C] hover:text-[#211A2C] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>초기화</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#574E66] border border-[#DDD6E8] hover:border-[#211A2C] hover:text-[#211A2C] cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>로그아웃</span>
          </button>
          <button
            type="button"
            disabled={isSaving || !isDirty}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-[#5B3E8E] text-[#FAF9FC] hover:bg-[#462D72] disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? '저장 중...' : '변경 사항 저장'}</span>
          </button>
        </div>
      </div>

      {serverStatus &&
        serverStatus.environment === 'vercel' &&
        (serverStatus.database === 'unconfigured' ||
          serverStatus.imageStorage === 'unconfigured' ||
          !serverStatus.sessionSecretPersistent) && (
          <div
            role="status"
            className="px-4 py-3 text-xs border border-[#DDD6E8] bg-[#F2EFF7] text-[#211A2C] space-y-1 leading-relaxed"
          >
            <p className="font-semibold text-[#5B3E8E]">Vercel 영구 저장소 환경변수 설정 안내</p>
            {serverStatus.database === 'unconfigured' && (
              <p>
                · 데이터베이스 미연결: Vercel Storage에서 Upstash Redis(KV)를 연결하면 변경 사항이 영구 저장됩니다.
              </p>
            )}
            {serverStatus.imageStorage === 'unconfigured' && (
              <p>
                · 이미지 저장소 미연결: Vercel Blob(BLOB_READ_WRITE_TOKEN)을 연결하면 대용량 이미지도 영구 저장됩니다.
              </p>
            )}
            {!serverStatus.sessionSecretPersistent && (
              <p>
                · 세션 키 권장: ADMIN_SESSION_SECRET 환경변수를 설정하면 배포 인스턴스가 바뀌어도 로그인 상태가 유지됩니다.
              </p>
            )}
          </div>
        )}

      {statusMessage && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 px-4 py-3 text-xs border ${
            statusMessage.type === 'success'
              ? 'bg-[#EAE4F2] border-[#5B3E8E]/40 text-[#211A2C]'
              : 'bg-[#FAF0F0] border-[#D9A7A7] text-[#7A2121]'
          }`}
        >
          <span className="flex items-center gap-2">
            {statusMessage.type === 'success' && <Check className="w-4 h-4 text-[#5B3E8E]" />}
            {statusMessage.text}
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="cursor-pointer opacity-70 hover:opacity-100"
            aria-label="알림 닫기"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Workspace Grid */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar tabs */}
        <aside className="lg:col-span-3 flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`text-left px-4 py-3 text-sm whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#211A2C] text-[#FAF9FC] border-[#211A2C] font-medium'
                    : 'bg-transparent text-[#574E66] border-transparent hover:bg-[#F2EFF7] hover:text-[#211A2C]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </aside>

        {/* Main Editor Pane */}
        <div className="lg:col-span-9 border border-[#DDD6E8] bg-[#FAF9FC] p-6 sm:p-8 space-y-8">
          {tab === 'overview' && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-[#211A2C] pb-4 border-b border-[#E2DCEB]">
                기본 정보 및 메인 소개
              </h2>
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label className={labelCls}>영문 브랜드명</label>
                  <input
                    className={inputCls}
                    value={draft.profile.brandName}
                    onChange={(e) =>
                      updateDraft((n) => {
                        n.profile.brandName = e.target.value;
                      })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>한글 활동명</label>
                  <input
                    className={inputCls}
                    value={draft.profile.koreanName}
                    onChange={(e) =>
                      updateDraft((n) => {
                        n.profile.koreanName = e.target.value;
                      })
                    }
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>영문 포지셔닝 직함</label>
                <input
                  className={inputCls}
                  value={draft.profile.roleLabel}
                  onChange={(e) =>
                    updateDraft((n) => {
                      n.profile.roleLabel = e.target.value;
                    })
                  }
                />
              </div>
              <div>
                <label className={labelCls}>메인 히어로 헤드라인</label>
                <input
                  className={inputCls}
                  value={draft.profile.heroHeadline}
                  onChange={(e) =>
                    updateDraft((n) => {
                      n.profile.heroHeadline = e.target.value;
                    })
                  }
                />
              </div>
              <div>
                <label className={labelCls}>메인 히어로 서브 카피</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={draft.profile.heroSubtitle}
                  onChange={(e) =>
                    updateDraft((n) => {
                      n.profile.heroSubtitle = e.target.value;
                    })
                  }
                />
              </div>
              <ImageGalleryUploader
                label="히어로 대표 이미지"
                images={draft.profile.heroImageUrl ? [draft.profile.heroImageUrl] : []}
                token={token}
                multiple={false}
                helperText="내 컴퓨터에서 히어로 영역 대표 이미지를 올리세요 (JPG, PNG, WebP, GIF · 최대 8MB)"
                onChange={(nextImages) =>
                  updateDraft((n) => {
                    n.profile.heroImageUrl = nextImages[0] || '';
                  })
                }
                onSessionExpired={onLogout}
              />
              <div>
                <label className={labelCls}>핵심 콘셉트 문장 (About 헤드라인)</label>
                <input
                  className={inputCls}
                  value={draft.profile.conceptStatement}
                  onChange={(e) =>
                    updateDraft((n) => {
                      n.profile.conceptStatement = e.target.value;
                    })
                  }
                />
              </div>
              <div>
                <label className={labelCls}>About 자기소개 본문</label>
                <textarea
                  rows={4}
                  className={inputCls}
                  value={draft.profile.aboutIntro}
                  onChange={(e) =>
                    updateDraft((n) => {
                      n.profile.aboutIntro = e.target.value;
                    })
                  }
                />
              </div>
            </div>
          )}

          {tab === 'metrics' && (
            <div className="space-y-10">
              {/* KPI cards */}
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-[#211A2C] pb-3 border-b border-[#E2DCEB]">
                  메인 대표 성과 카드 (KPI)
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  {draft.profile.kpis.map((kpi, idx) => (
                    <div key={kpi.id} className="p-4 border border-[#E2DCEB] bg-[#F2EFF7]/40 space-y-3">
                      <input
                        className={inputCls}
                        value={kpi.label}
                        placeholder="항목명"
                        onChange={(e) =>
                          updateDraft((n) => {
                            n.profile.kpis[idx].label = e.target.value;
                          })
                        }
                      />
                      <input
                        className={`${inputCls} font-mono-tabular`}
                        value={kpi.value}
                        placeholder="대표 수치"
                        onChange={(e) =>
                          updateDraft((n) => {
                            n.profile.kpis[idx].value = e.target.value;
                          })
                        }
                      />
                      <input
                        className={inputCls}
                        value={kpi.sublabel}
                        placeholder="보조 설명"
                        onChange={(e) =>
                          updateDraft((n) => {
                            n.profile.kpis[idx].sublabel = e.target.value;
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
                <div className="grid sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className={labelCls}>집계 기간 표기</label>
                    <input
                      className={inputCls}
                      value={draft.profile.performancePeriod}
                      onChange={(e) =>
                        updateDraft((n) => {
                          n.profile.performancePeriod = e.target.value;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>해석 유의 안내 문구</label>
                    <input
                      className={inputCls}
                      value={draft.profile.performanceDisclaimer}
                      onChange={(e) =>
                        updateDraft((n) => {
                          n.profile.performanceDisclaimer = e.target.value;
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Monthly Outputs */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2DCEB]">
                  <div>
                    <h2 className="text-lg font-semibold text-[#211A2C]">월별 콘텐츠 발행 기록</h2>
                    <p className="text-xs font-mono-tabular text-[#5B3E8E] mt-0.5">
                      자동 합산: 총 {monthlyTotals.total.toLocaleString()}건 (블로그{' '}
                      {monthlyTotals.blog.toLocaleString()} · 카페 {monthlyTotals.cafe.toLocaleString()})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addMonthlyRow}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#211A2C] text-[#211A2C] hover:bg-[#211A2C] hover:text-[#FAF9FC] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>월 추가</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-[#DDD6E8] text-xs text-[#574E66] text-left">
                        <th className="py-2 pr-3 w-20">월</th>
                        <th className="py-2 px-2 w-24">블로그</th>
                        <th className="py-2 px-2 w-24">카페</th>
                        <th className="py-2 px-2">운영 메모</th>
                        <th className="py-2 pl-2 w-10" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECE7F3]">
                      {draft.profile.monthlyOutputs.map((row, idx) => (
                        <tr key={row.id}>
                          <td className="py-2 pr-2">
                            <input
                              className="w-full px-2 py-1.5 text-xs border border-[#DDD6E8] bg-[#FAF9FC]"
                              value={row.month}
                              onChange={(e) =>
                                updateDraft((n) => {
                                  n.profile.monthlyOutputs[idx].month = e.target.value;
                                })
                              }
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              min={0}
                              className="w-full px-2 py-1.5 text-xs font-mono-tabular border border-[#DDD6E8] bg-[#FAF9FC]"
                              value={row.blog}
                              onChange={(e) =>
                                updateDraft((n) => {
                                  n.profile.monthlyOutputs[idx].blog = Math.max(0, Number(e.target.value) || 0);
                                })
                              }
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              min={0}
                              className="w-full px-2 py-1.5 text-xs font-mono-tabular border border-[#DDD6E8] bg-[#FAF9FC]"
                              value={row.cafe}
                              onChange={(e) =>
                                updateDraft((n) => {
                                  n.profile.monthlyOutputs[idx].cafe = Math.max(0, Number(e.target.value) || 0);
                                })
                              }
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              className="w-full px-2 py-1.5 text-xs border border-[#DDD6E8] bg-[#FAF9FC]"
                              value={row.note}
                              onChange={(e) =>
                                updateDraft((n) => {
                                  n.profile.monthlyOutputs[idx].note = e.target.value;
                                })
                              }
                            />
                          </td>
                          <td className="py-2 pl-2 text-right">
                            <button
                              type="button"
                              aria-label={`${row.month} 삭제`}
                              onClick={() =>
                                updateDraft((n) => {
                                  n.profile.monthlyOutputs.splice(idx, 1);
                                })
                              }
                              className="text-[#726882] hover:text-[#9E2A2B] cursor-pointer p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Brand Growth */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E2DCEB]">
                  <h2 className="text-lg font-semibold text-[#211A2C]">브랜드별 검색수 증가율</h2>
                  <button
                    type="button"
                    onClick={addBrandGrowth}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#211A2C] text-[#211A2C] hover:bg-[#211A2C] hover:text-[#FAF9FC] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>브랜드 추가</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {draft.profile.brandGrowths.map((bg, idx) => (
                    <div
                      key={bg.id}
                      className="grid sm:grid-cols-12 gap-3 p-4 border border-[#E2DCEB] bg-[#F2EFF7]/30 items-center"
                    >
                      <input
                        className="sm:col-span-3 px-2.5 py-2 text-xs border border-[#DDD6E8] bg-[#FAF9FC]"
                        value={bg.brand}
                        placeholder="브랜드명"
                        onChange={(e) =>
                          updateDraft((n) => {
                            n.profile.brandGrowths[idx].brand = e.target.value;
                          })
                        }
                      />
                      <input
                        className="sm:col-span-4 px-2.5 py-2 text-xs border border-[#DDD6E8] bg-[#FAF9FC]"
                        value={bg.category}
                        placeholder="프로젝트 분야"
                        onChange={(e) =>
                          updateDraft((n) => {
                            n.profile.brandGrowths[idx].category = e.target.value;
                          })
                        }
                      />
                      <input
                        type="number"
                        className="sm:col-span-2 px-2.5 py-2 text-xs font-mono-tabular border border-[#DDD6E8] bg-[#FAF9FC]"
                        value={bg.growthPercent}
                        onChange={(e) =>
                          updateDraft((n) => {
                            const val = Number(e.target.value) || 0;
                            n.profile.brandGrowths[idx].growthPercent = val;
                            n.profile.brandGrowths[idx].growthLabel = `${val >= 0 ? '+' : ''}${val}%`;
                          })
                        }
                      />
                      <input
                        className="sm:col-span-2 px-2.5 py-2 text-xs font-mono-tabular border border-[#DDD6E8] bg-[#FAF9FC]"
                        value={bg.growthLabel}
                        onChange={(e) =>
                          updateDraft((n) => {
                            n.profile.brandGrowths[idx].growthLabel = e.target.value;
                          })
                        }
                      />
                      <button
                        type="button"
                        aria-label="브랜드 지표 삭제"
                        onClick={() =>
                          updateDraft((n) => {
                            n.profile.brandGrowths.splice(idx, 1);
                          })
                        }
                        className="sm:col-span-1 text-[#726882] hover:text-[#9E2A2B] flex justify-end cursor-pointer p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'projects' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2DCEB]">
                <h2 className="text-lg font-semibold text-[#211A2C]">프로젝트 관리</h2>
                <button
                  type="button"
                  onClick={addProject}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#211A2C] text-[#211A2C] hover:bg-[#211A2C] hover:text-[#FAF9FC] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>새 프로젝트</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {draft.projects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedProjectId(p.id)}
                    className={`px-3.5 py-2 text-xs border cursor-pointer transition-colors ${
                      activeProject?.id === p.id
                        ? 'bg-[#211A2C] text-[#FAF9FC] border-[#211A2C]'
                        : 'border-[#DDD6E8] text-[#574E66] hover:border-[#211A2C]'
                    }`}
                  >
                    {p.englishName} · {p.name}
                  </button>
                ))}
              </div>

              {activeProject && (
                <div className="space-y-5 pt-4 border-t border-[#E2DCEB]">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((n) => {
                          n.projects = n.projects.filter((p) => p.id !== activeProject.id);
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs text-[#9E2A2B] hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>이 프로젝트 삭제</span>
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label className={labelCls}>병원/브랜드명</label>
                      <input
                        className={inputCls}
                        value={activeProject.name}
                        onChange={(e) =>
                          updateDraft((n) => {
                            const target = n.projects.find((p) => p.id === activeProject.id);
                            if (target) target.name = e.target.value;
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>영문명</label>
                      <input
                        className={inputCls}
                        value={activeProject.englishName}
                        onChange={(e) =>
                          updateDraft((n) => {
                            const target = n.projects.find((p) => p.id === activeProject.id);
                            if (target) target.englishName = e.target.value;
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>대표 수치</label>
                      <input
                        className={`${inputCls} font-mono-tabular`}
                        value={activeProject.metricValue}
                        onChange={(e) =>
                          updateDraft((n) => {
                            const target = n.projects.find((p) => p.id === activeProject.id);
                            if (target) target.metricValue = e.target.value;
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>분야 / 태그</label>
                      <input
                        className={inputCls}
                        value={activeProject.specialty}
                        onChange={(e) =>
                          updateDraft((n) => {
                            const target = n.projects.find((p) => p.id === activeProject.id);
                            if (target) target.specialty = e.target.value;
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>진행 기간</label>
                      <input
                        className={inputCls}
                        value={activeProject.period}
                        onChange={(e) =>
                          updateDraft((n) => {
                            const target = n.projects.find((p) => p.id === activeProject.id);
                            if (target) target.period = e.target.value;
                          })
                        }
                      />
                    </div>
                  </div>

                  <ImageGalleryUploader
                    label="프로젝트 이미지 (여러 장 첨부 가능)"
                    images={getImageList(activeProject.imageUrl, activeProject.imageUrls)}
                    token={token}
                    multiple
                    helperText="첫 번째 이미지가 대표 썸네일로 표시되며, 상세 페이지에서 갤러리로 볼 수 있습니다."
                    onChange={(nextImages) =>
                      updateDraft((n) => {
                        const target = n.projects.find((p) => p.id === activeProject.id);
                        if (target) {
                          target.imageUrls = nextImages;
                          target.imageUrl = nextImages[0] || '';
                        }
                      })
                    }
                    onSessionExpired={onLogout}
                  />

                  <div>
                    <label className={labelCls}>한 줄 요약</label>
                    <input
                      className={inputCls}
                      value={activeProject.tagline}
                      onChange={(e) =>
                        updateDraft((n) => {
                          const target = n.projects.find((p) => p.id === activeProject.id);
                          if (target) target.tagline = e.target.value;
                        })
                      }
                    />
                  </div>

                  {(['background', 'goal', 'strategy', 'result'] as const).map((field) => {
                    const labels: Record<typeof field, string> = {
                      background: '01. 배경',
                      goal: '02. 목표',
                      strategy: '03. 전략',
                      result: '05. 성과'
                    };
                    return (
                      <div key={field}>
                        <label className={labelCls}>{labels[field]}</label>
                        <textarea
                          rows={3}
                          className={inputCls}
                          value={activeProject[field]}
                          onChange={(e) =>
                            updateDraft((n) => {
                              const target = n.projects.find((p) => p.id === activeProject.id);
                              if (target) target[field] = e.target.value;
                            })
                          }
                        />
                      </div>
                    );
                  })}

                  <div>
                    <label className={labelCls}>04. 실행 항목 (줄바꿈으로 구분)</label>
                    <textarea
                      rows={4}
                      className={inputCls}
                      value={activeProject.execution.join('\n')}
                      onChange={(e) =>
                        updateDraft((n) => {
                          const target = n.projects.find((p) => p.id === activeProject.id);
                          if (target) {
                            target.execution = e.target.value.split('\n');
                          }
                        })
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'works' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2DCEB]">
                <h2 className="text-lg font-semibold text-[#211A2C]">작업물 아카이브 관리</h2>
                <button
                  type="button"
                  onClick={addWork}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#211A2C] text-[#211A2C] hover:bg-[#211A2C] hover:text-[#FAF9FC] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>새 작업물</span>
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
                {draft.works.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setSelectedWorkId(w.id)}
                    className={`text-left px-3.5 py-2.5 text-xs border cursor-pointer transition-colors truncate ${
                      activeWork?.id === w.id
                        ? 'bg-[#211A2C] text-[#FAF9FC] border-[#211A2C]'
                        : 'border-[#DDD6E8] text-[#574E66] hover:border-[#211A2C]'
                    }`}
                  >
                    <span className="font-mono-tabular mr-2">[{w.category}]</span>
                    {w.title}
                  </button>
                ))}
              </div>

              {activeWork && (
                <div className="space-y-5 pt-4 border-t border-[#E2DCEB]">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((n) => {
                          n.works = n.works.filter((w) => w.id !== activeWork.id);
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs text-[#9E2A2B] hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>이 작업물 삭제</span>
                    </button>
                  </div>

                  <div>
                    <label className={labelCls}>작업물 제목</label>
                    <input
                      className={inputCls}
                      value={activeWork.title}
                      onChange={(e) =>
                        updateDraft((n) => {
                          const target = n.works.find((w) => w.id === activeWork.id);
                          if (target) target.title = e.target.value;
                        })
                      }
                    />
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label className={labelCls}>카테고리</label>
                      <select
                        className={inputCls}
                        value={activeWork.category}
                        onChange={(e) =>
                          updateDraft((n) => {
                            const target = n.works.find((w) => w.id === activeWork.id);
                            if (target) {
                              target.category = e.target.value as Exclude<WorkCategory, '전체'>;
                            }
                          })
                        }
                      >
                        {WORK_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>클라이언트/브랜드</label>
                      <input
                        className={inputCls}
                        value={activeWork.client}
                        onChange={(e) =>
                          updateDraft((n) => {
                            const target = n.works.find((w) => w.id === activeWork.id);
                            if (target) target.client = e.target.value;
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>작업 기간</label>
                      <input
                        className={inputCls}
                        value={activeWork.period}
                        onChange={(e) =>
                          updateDraft((n) => {
                            const target = n.works.find((w) => w.id === activeWork.id);
                            if (target) target.period = e.target.value;
                          })
                        }
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelCls}>커버 스타일 (이미지 미첨부 시 표시)</label>
                    <select
                      className={inputCls}
                      value={activeWork.visualType}
                      onChange={(e) =>
                        updateDraft((n) => {
                          const target = n.works.find((w) => w.id === activeWork.id);
                          if (target) target.visualType = e.target.value as WorkVisualType;
                        })
                      }
                    >
                      {VISUAL_TYPES.map((vt) => (
                        <option key={vt.value} value={vt.value}>
                          {vt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <ImageGalleryUploader
                    label="작업물 이미지 (여러 장 첨부 가능)"
                    images={getImageList(activeWork.imageUrl, activeWork.imageUrls)}
                    token={token}
                    multiple
                    helperText="여러 장을 올려 카드뉴스·블로그 캡처 등을 슬라이드 갤러리로 보여줄 수 있습니다."
                    onChange={(nextImages) =>
                      updateDraft((n) => {
                        const target = n.works.find((w) => w.id === activeWork.id);
                        if (target) {
                          target.imageUrls = nextImages;
                          target.imageUrl = nextImages[0] || '';
                        }
                      })
                    }
                    onSessionExpired={onLogout}
                  />

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>핵심 역량 태그</label>
                      <input
                        className={inputCls}
                        value={activeWork.skills}
                        onChange={(e) =>
                          updateDraft((n) => {
                            const target = n.works.find((w) => w.id === activeWork.id);
                            if (target) target.skills = e.target.value;
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>활용 채널</label>
                      <input
                        className={inputCls}
                        value={activeWork.channel}
                        onChange={(e) =>
                          updateDraft((n) => {
                            const target = n.works.find((w) => w.id === activeWork.id);
                            if (target) target.channel = e.target.value;
                          })
                        }
                      />
                    </div>
                  </div>

                  {(
                    [
                      ['summary', '목록 한 줄 요약', 2],
                      ['purposeAndTarget', '제작 목적 및 타깃', 2],
                      ['roleAndScope', '담당 업무와 기여 범위', 2],
                      ['planningIntent', '기획 의도', 3],
                      ['excerpt', '원고 · 구성 발췌', 4],
                      ['outcome', '관련 성과', 2]
                    ] as const
                  ).map(([key, label, rows]) => (
                    <div key={key}>
                      <label className={labelCls}>{label}</label>
                      <textarea
                        rows={rows}
                        className={inputCls}
                        value={activeWork[key]}
                        onChange={(e) =>
                          updateDraft((n) => {
                            const target = n.works.find((w) => w.id === activeWork.id);
                            if (target) target[key] = e.target.value;
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'insights' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2DCEB]">
                <h2 className="text-lg font-semibold text-[#211A2C]">인사이트 글 관리</h2>
                <button
                  type="button"
                  onClick={addInsight}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#211A2C] text-[#211A2C] hover:bg-[#211A2C] hover:text-[#FAF9FC] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>새 글 추가</span>
                </button>
              </div>

              <div className="space-y-1.5">
                {draft.insights.map((ins) => (
                  <button
                    key={ins.id}
                    type="button"
                    onClick={() => setSelectedInsightId(ins.id)}
                    className={`w-full text-left px-3.5 py-2.5 text-xs border cursor-pointer transition-colors truncate ${
                      activeInsight?.id === ins.id
                        ? 'bg-[#211A2C] text-[#FAF9FC] border-[#211A2C]'
                        : 'border-[#DDD6E8] text-[#574E66] hover:border-[#211A2C]'
                    }`}
                  >
                    <span className="font-mono-tabular mr-2">{ins.date}</span>
                    {ins.title}
                  </button>
                ))}
              </div>

              {activeInsight && (
                <div className="space-y-5 pt-4 border-t border-[#E2DCEB]">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((n) => {
                          n.insights = n.insights.filter((i) => i.id !== activeInsight.id);
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs text-[#9E2A2B] hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>이 글 삭제</span>
                    </button>
                  </div>

                  <div>
                    <label className={labelCls}>제목</label>
                    <input
                      className={inputCls}
                      value={activeInsight.title}
                      onChange={(e) =>
                        updateDraft((n) => {
                          const target = n.insights.find((i) => i.id === activeInsight.id);
                          if (target) target.title = e.target.value;
                        })
                      }
                    />
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label className={labelCls}>주제</label>
                      <input
                        className={inputCls}
                        value={activeInsight.category}
                        onChange={(e) =>
                          updateDraft((n) => {
                            const target = n.insights.find((i) => i.id === activeInsight.id);
                            if (target) target.category = e.target.value;
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>작성일</label>
                      <input
                        className={`${inputCls} font-mono-tabular`}
                        value={activeInsight.date}
                        onChange={(e) =>
                          updateDraft((n) => {
                            const target = n.insights.find((i) => i.id === activeInsight.id);
                            if (target) target.date = e.target.value;
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>읽기 시간</label>
                      <input
                        className={`${inputCls} font-mono-tabular`}
                        value={activeInsight.readTime}
                        onChange={(e) =>
                          updateDraft((n) => {
                            const target = n.insights.find((i) => i.id === activeInsight.id);
                            if (target) target.readTime = e.target.value;
                          })
                        }
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelCls}>요약</label>
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={activeInsight.summary}
                      onChange={(e) =>
                        updateDraft((n) => {
                          const target = n.insights.find((i) => i.id === activeInsight.id);
                          if (target) target.summary = e.target.value;
                        })
                      }
                    />
                  </div>

                  <div>
                    <label className={labelCls}>본문 (문단 사이 빈 줄로 구분)</label>
                    <textarea
                      rows={8}
                      className={inputCls}
                      value={activeInsight.body.join('\n\n')}
                      onChange={(e) =>
                        updateDraft((n) => {
                          const target = n.insights.find((i) => i.id === activeInsight.id);
                          if (target) {
                            target.body = e.target.value
                              .split(/\n{2,}/)
                              .map((s) => s.trim())
                              .filter(Boolean);
                          }
                        })
                      }
                    />
                  </div>

                  <div>
                    <label className={labelCls}>핵심 정리 (줄바꿈으로 구분)</label>
                    <textarea
                      rows={3}
                      className={inputCls}
                      value={activeInsight.takeaways.join('\n')}
                      onChange={(e) =>
                        updateDraft((n) => {
                          const target = n.insights.find((i) => i.id === activeInsight.id);
                          if (target) {
                            target.takeaways = e.target.value.split('\n').filter(Boolean);
                          }
                        })
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Reset confirmation modal */}
      {showResetModal && (
        <div
          className="fixed inset-0 z-50 bg-[#211A2C]/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowResetModal(false)}
        >
          <div
            className="w-full max-w-md bg-[#FAF9FC] border border-[#DDD6E8] p-7 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-[#211A2C]">초기 데이터로 복원할까요?</h3>
            <p className="text-sm text-[#574E66] leading-relaxed">
              수정하신 모든 프로젝트, 작업물, 성과 수치가 최초 기본 데이터로 되돌아갑니다. 필요하면 먼저 JSON 백업을 저장해 두세요.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 text-xs border border-[#DDD6E8] text-[#211A2C] hover:border-[#211A2C] cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 text-xs bg-[#211A2C] text-[#FAF9FC] hover:bg-[#9E2A2B] transition-colors cursor-pointer"
              >
                복원 실행
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
