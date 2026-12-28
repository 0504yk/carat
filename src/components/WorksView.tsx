import { useMemo, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import type { WorkCategory, WorkItem } from '../types/portfolio.ts';
import { getImageList } from '../utils/images.ts';
import { ImageGalleryViewer } from './ImageGalleryViewer.tsx';
import { WorkCover } from './WorkCover.tsx';

interface WorksViewProps {
  works: WorkItem[];
  onOpenWork: (work: WorkItem) => void;
}

const CATEGORIES: WorkCategory[] = [
  '전체',
  '블로그',
  '카드뉴스',
  'SNS',
  '배너',
  '분석 리포트',
  'AI 시스템'
];

export function WorksView({ works, onOpenWork }: WorksViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<WorkCategory>('전체');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return works.filter((item) => {
      const matchCat = selectedCategory === '전체' || item.category === selectedCategory;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.client.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.skills.toLowerCase().includes(q)
      );
    });
  }, [works, selectedCategory, query]);

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-12 sm:pt-16 space-y-10">
      <header className="pb-10 border-b border-[#DDD6E8] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-[#5B3E8E] mb-2">Works Archive</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#211A2C]">
            작업물 아카이브
          </h1>
        </div>
        <p className="text-sm text-[#574E66] max-w-md leading-relaxed">
          콘텐츠 유형별로 기획 의도, 담당 범위, 채널, 원고 구조, 관련 성과를 함께 정리한 포트폴리오입니다.
        </p>
      </header>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#E2DCEB]">
        <div
          role="tablist"
          aria-label="작업물 유형 필터"
          className="flex flex-wrap items-center gap-1.5"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            const count =
              category === '전체'
                ? works.length
                : works.filter((w) => w.category === category).length;
            return (
              <button
                key={category}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  active
                    ? 'bg-[#211A2C] text-[#FAF9FC] border-[#211A2C]'
                    : 'bg-transparent text-[#574E66] border-[#DDD6E8] hover:border-[#211A2C] hover:text-[#211A2C]'
                }`}
              >
                <span>{category}</span>
                <span
                  className={`ml-1.5 font-mono-tabular ${
                    active ? 'text-[#C2B4DA]' : 'text-[#8E849E]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 text-[#726882] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="제목, 브랜드, 역량 검색"
            aria-label="작업물 검색"
            className="w-full pl-9 pr-8 py-2 text-xs bg-[#FAF9FC] border border-[#DDD6E8] text-[#211A2C] placeholder:text-[#8E849E] focus:outline-none focus:border-[#5B3E8E]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="검색어 지우기"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#726882] hover:text-[#211A2C] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="py-20 text-center border border-[#DDD6E8] bg-[#F2EFF7]/40">
          <p className="text-sm text-[#574E66]">조건에 맞는 작업물이 없습니다.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('전체');
              setQuery('');
            }}
            className="mt-4 px-4 py-2 text-xs font-medium text-[#211A2C] border border-[#211A2C] hover:bg-[#211A2C] hover:text-[#FAF9FC] transition-colors cursor-pointer"
          >
            필터 초기화
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((work) => (
            <article
              key={work.id}
              onClick={() => onOpenWork(work)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenWork(work);
                }
              }}
              tabIndex={0}
              role="button"
              className="group cursor-pointer border border-[#DDD6E8] bg-[#FAF9FC] hover:border-[#5B3E8E] transition-colors flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3E8E]"
            >
              <WorkCover work={work} className="aspect-[4/3]" />
              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#574E66]">
                    <span>
                      {work.category} · {work.client}
                      {getImageList(work.imageUrl, work.imageUrls).length > 1
                        ? ` · ${getImageList(work.imageUrl, work.imageUrls).length}장`
                        : ''}
                    </span>
                    <span className="font-mono-tabular shrink-0">{work.period}</span>
                  </div>
                  <h2 className="text-base font-semibold text-[#211A2C] leading-snug group-hover:text-[#5B3E8E] transition-colors">
                    {work.title}
                  </h2>
                  <p className="text-xs text-[#574E66] leading-relaxed line-clamp-2">
                    {work.summary}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E2DCEB] flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#726882] truncate">{work.skills}</span>
                  <ArrowUpRight className="w-4 h-4 text-[#5B3E8E] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

interface WorkDetailModalProps {
  work: WorkItem | null;
  onClose: () => void;
}

export function WorkDetailModal({ work, onClose }: WorkDetailModalProps) {
  if (!work) return null;

  const metaRows = [
    { label: '제작 목적 및 타깃', value: work.purposeAndTarget },
    { label: '담당 업무와 기여 범위', value: work.roleAndScope },
    { label: '기획 의도', value: work.planningIntent },
    { label: '활용 채널', value: work.channel },
    { label: '작업 기간', value: work.period },
    { label: '관련 성과', value: work.outcome }
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#211A2C]/65 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="work-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-[#FAF9FC] border border-[#DDD6E8] max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-[#FAF9FC]/95 border-b border-[#DDD6E8]">
          <div className="flex items-center gap-2 text-xs text-[#574E66] truncate">
            <span>{work.category}</span>
            <span aria-hidden="true">·</span>
            <span>{work.client}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{work.period}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="상세 창 닫기"
            className="inline-flex items-center justify-center w-9 h-9 text-[#211A2C] border border-[#DDD6E8] hover:border-[#211A2C] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {getImageList(work.imageUrl, work.imageUrls).length > 0 ? (
          <div className="p-5 sm:p-6 bg-[#F2EFF7]/60 border-b border-[#DDD6E8]">
            <ImageGalleryViewer
              images={getImageList(work.imageUrl, work.imageUrls)}
              altPrefix={work.title}
              aspectClassName="aspect-[16/9]"
            />
          </div>
        ) : (
          <WorkCover work={work} className="aspect-[16/9]" />
        )}

        <div className="p-6 sm:p-9 space-y-8">
          <div className="space-y-3">
            <p className="text-xs text-[#5B3E8E] font-medium">{work.skills}</p>
            <h2
              id="work-detail-title"
              className="font-display text-2xl sm:text-3xl font-semibold text-[#211A2C] leading-snug"
            >
              {work.title}
            </h2>
            <p className="text-sm text-[#574E66] leading-relaxed">{work.summary}</p>
          </div>

          <dl className="divide-y divide-[#E2DCEB] border-t border-b border-[#DDD6E8]">
            {metaRows.map((row) => (
              <div key={row.label} className="py-4 grid sm:grid-cols-12 gap-2 sm:gap-4">
                <dt className="sm:col-span-4 text-xs font-semibold text-[#574E66]">
                  {row.label}
                </dt>
                <dd className="sm:col-span-8 text-sm text-[#211A2C] leading-relaxed">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="bg-[#F2EFF7]/70 border border-[#DDD6E8] p-6 space-y-2.5">
            <p className="text-xs font-semibold text-[#5B3E8E]">원고 · 구성 발췌</p>
            <p className="text-sm text-[#211A2C] leading-[1.85] whitespace-pre-line">
              {work.excerpt}
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-xs font-medium bg-[#211A2C] text-[#FAF9FC] hover:bg-[#5B3E8E] transition-colors cursor-pointer"
            >
              닫기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
