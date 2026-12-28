import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import type { InsightItem } from '../types/portfolio.ts';

interface InsightsViewProps {
  insights: InsightItem[];
  selectedId: string | null;
  onSelectId: (id: string | null) => void;
}

export function InsightsView({ insights, selectedId, onSelectId }: InsightsViewProps) {
  const activeArticle = selectedId ? insights.find((item) => item.id === selectedId) || null : null;

  if (activeArticle) {
    return (
      <article className="max-w-[780px] mx-auto px-5 sm:px-8 pt-10 sm:pt-14 space-y-10">
        <button
          type="button"
          onClick={() => onSelectId(null)}
          className="inline-flex items-center gap-2 text-sm text-[#574E66] hover:text-[#211A2C] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>인사이트 목록으로</span>
        </button>

        <header className="space-y-4 pb-8 border-b border-[#DDD6E8]">
          <div className="flex items-center gap-2 text-xs text-[#5B3E8E]">
            <span>{activeArticle.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{activeArticle.date}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{activeArticle.readTime}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#211A2C] leading-[1.3] tracking-tight">
            {activeArticle.title}
          </h1>
          <p className="text-base text-[#574E66] leading-relaxed">{activeArticle.summary}</p>
        </header>

        <div className="space-y-6 text-[15px] sm:text-base text-[#211A2C] leading-[1.9]">
          {activeArticle.body.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        {activeArticle.takeaways.length > 0 && (
          <div className="bg-[#F2EFF7]/70 border border-[#DDD6E8] p-6 sm:p-8 space-y-3">
            <h2 className="text-xs font-semibold text-[#5B3E8E]">핵심 정리</h2>
            <ul className="space-y-2.5 text-sm text-[#211A2C] leading-relaxed">
              {activeArticle.takeaways.map((point, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="font-mono-tabular text-xs text-[#5B3E8E] pt-0.5">
                    0{idx + 1}
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </article>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-12 sm:pt-16 space-y-12">
      <header className="pb-10 border-b border-[#DDD6E8] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-[#5B3E8E] mb-2">Insights</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#211A2C]">
            마케팅 분석과 기록
          </h1>
        </div>
        <p className="text-sm text-[#574E66] max-w-md leading-relaxed">
          현업에서 직접 콘텐츠를 기획·운영하며 얻은 검색 전략, 의료광고 준수 기준, 업무 체계화 인사이트를 기록합니다.
        </p>
      </header>

      <div className="divide-y divide-[#DDD6E8]">
        {insights.map((article, idx) => (
          <article
            key={article.id}
            onClick={() => {
              onSelectId(article.id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectId(article.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            tabIndex={0}
            role="button"
            className="group py-9 grid md:grid-cols-12 gap-4 sm:gap-8 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B3E8E]"
          >
            <div className="md:col-span-3 space-y-1">
              <p className="font-mono-tabular text-xs text-[#5B3E8E]">
                {String(idx + 1).padStart(2, '0')} · {article.date}
              </p>
              <p className="text-xs text-[#574E66]">
                {article.category} · {article.readTime}
              </p>
            </div>
            <div className="md:col-span-8 space-y-2.5">
              <h2 className="font-display text-2xl sm:text-[26px] font-semibold text-[#211A2C] group-hover:text-[#5B3E8E] transition-colors leading-snug">
                {article.title}
              </h2>
              <p className="text-sm text-[#574E66] leading-relaxed">{article.summary}</p>
            </div>
            <div className="md:col-span-1 flex md:justify-end items-start pt-1">
              <ArrowUpRight className="w-5 h-5 text-[#574E66] group-hover:text-[#5B3E8E] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
