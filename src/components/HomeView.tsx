import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { NavSection, PortfolioData, WorkItem } from '../types/portfolio.ts';
import { MediaFrame } from './MediaFrame.tsx';
import { BrandGrowthChart, MonthlyOutputChart } from './PerformanceCharts.tsx';
import { WorkCover } from './WorkCover.tsx';

interface HomeViewProps {
  data: PortfolioData;
  onNavigate: (section: NavSection) => void;
  onOpenProject: (slug: string) => void;
  onOpenWork: (work: WorkItem) => void;
  onOpenInsight: (id: string) => void;
}

export function HomeView({
  data,
  onNavigate,
  onOpenProject,
  onOpenWork,
  onOpenInsight
}: HomeViewProps) {
  const { profile, projects, works, insights } = data;
  const featuredWorks = works.slice(0, 3);
  const latestInsights = insights.slice(0, 3);

  return (
    <div className="space-y-24 sm:space-y-28">
      {/* Hero Split Section */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-10 sm:pt-14">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-sm text-[#5B3E8E] font-medium tracking-wide mb-6">
                {profile.roleLabel}
              </p>
              <h1 className="font-display text-[clamp(2.25rem,4.1vw,3.55rem)] font-semibold leading-[1.2] tracking-tight text-[#211A2C] max-w-xl">
                {profile.heroHeadline}
              </h1>
              <p className="mt-6 text-[15px] sm:text-base text-[#574E66] leading-[1.75] max-w-[46ch]">
                {profile.heroSubtitle}
              </p>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="inline-flex items-center gap-2.5 bg-[#211A2C] text-[#FAF9FC] px-6 py-3 text-sm font-medium hover:bg-[#5B3E8E] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>프로젝트 보기</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('works')}
                className="inline-flex items-center gap-1.5 py-2 text-sm font-medium text-[#211A2C] border-b border-[#211A2C]/30 hover:border-[#5B3E8E] hover:text-[#5B3E8E] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>작업물 아카이브</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <MediaFrame
              src={profile.heroImageUrl}
              alt="캐럿 바이럴 콘텐츠 마케터 에디토리얼 데스크"
              title={profile.brandName}
              subtitle={profile.roleLabel}
              className="aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[420px] w-full border border-[#DDD6E8]"
            />
          </div>
        </div>

        {/* Full-width 4-column KPI strip below hero split */}
        <div className="mt-12 sm:mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-b border-[#DDD6E8] divide-y sm:divide-y-0 sm:divide-x divide-[#DDD6E8]">
          {profile.kpis.map((kpi) => (
            <div key={kpi.id} className="py-6 sm:px-6 first:sm:pl-0 last:sm:pr-0 flex flex-col justify-between gap-2">
              <span className="text-xs text-[#574E66] font-medium">{kpi.label}</span>
              <span className="font-mono-tabular text-3xl sm:text-[34px] font-medium tracking-tight text-[#211A2C]">
                {kpi.value}
              </span>
              <span className="text-xs text-[#726882]">{kpi.sublabel}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 2026 Content Marketing Performance Dashboard */}
      <section className="bg-[#F2EFF7]/70 border-y border-[#DDD6E8] py-16 sm:py-20">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium text-[#5B3E8E] mb-2">Performance Overview</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#211A2C]">
                2026 콘텐츠 마케팅 성과
              </h2>
            </div>
            <p className="text-xs font-mono-tabular text-[#574E66]">
              {profile.performancePeriod}
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7">
              <MonthlyOutputChart outputs={profile.monthlyOutputs} />
            </div>
            <div className="lg:col-span-5">
              <BrandGrowthChart items={profile.brandGrowths} onSelectProject={onOpenProject} />
            </div>
          </div>

          <p className="mt-6 text-xs text-[#574E66] leading-relaxed max-w-3xl">
            ※ {profile.performanceDisclaimer}
          </p>

          {/* Future Metric Expansion Index */}
          <div className="mt-12 pt-10 border-t border-[#DDD6E8]">
            <div className="flex items-baseline justify-between gap-4 mb-6">
              <h3 className="text-sm font-semibold text-[#211A2C]">
                추후 확장 추적 지표 기준
              </h3>
              <span className="text-xs text-[#726882]">데이터 신뢰도 고도화 항목</span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-5">
              {profile.futureMetrics.map((metric, idx) => (
                <div key={metric.id} className="pb-4 border-b border-[#E2DCEB]">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono-tabular text-[11px] text-[#5B3E8E]">
                      0{idx + 1}
                    </span>
                    <p className="text-sm font-medium text-[#211A2C]">{metric.title}</p>
                  </div>
                  <p className="mt-1.5 pl-6 text-xs text-[#574E66] leading-relaxed">
                    {metric.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Selected Projects */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#DDD6E8] mb-10">
          <div>
            <p className="text-xs font-medium text-[#5B3E8E] mb-2">Case Studies</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#211A2C]">
              Selected Projects
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#211A2C] hover:text-[#5B3E8E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>전체 보기</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-x-8 gap-y-12">
          {projects.map((project) => (
            <article
              key={project.id}
              onClick={() => onOpenProject(project.slug)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenProject(project.slug);
                }
              }}
              tabIndex={0}
              role="button"
              className="group cursor-pointer flex flex-col focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B3E8E]"
            >
              <MediaFrame
                src={project.imageUrl}
                alt={`${project.name} 프로젝트`}
                title={project.englishName}
                subtitle={project.specialty}
                className="aspect-[16/10] w-full border border-[#DDD6E8]"
                imgClassName="group-hover:scale-[1.03]"
              />
              <div className="pt-5 flex items-baseline justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-[#574E66] font-mono-tabular mb-1">
                    {project.code} · {project.specialty}
                  </p>
                  <h3 className="font-display text-2xl sm:text-[26px] font-semibold text-[#211A2C] group-hover:text-[#5B3E8E] transition-colors">
                    {project.englishName}{' '}
                    <span className="font-sans text-base font-medium text-[#574E66] ml-1">
                      {project.name}
                    </span>
                  </h3>
                </div>
                <span className="font-mono-tabular text-lg font-medium text-[#5B3E8E] shrink-0">
                  {project.metricValue}
                </span>
              </div>
              <p className="mt-2.5 text-sm text-[#574E66] leading-relaxed line-clamp-2">
                {project.tagline}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Three Pillars & Competencies Summary */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="bg-[#211A2C] text-[#FAF9FC] p-8 sm:p-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#FAF9FC]/15">
            <div>
              <p className="text-xs text-[#C2B4DA] font-medium mb-2 tracking-wide">Core Competitiveness</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#FAF9FC]">
                실행력, 전문성, 그리고 시스템화
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="inline-flex items-center gap-1.5 text-sm text-[#FAF9FC] hover:text-[#C2B4DA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>역량 상세 보기</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid md:grid-cols-3 gap-8 pt-8">
            {profile.corePillars.map((pillar, i) => (
              <div key={pillar.id} className="space-y-2.5">
                <p className="font-mono-tabular text-xs text-[#C2B4DA]">
                  0{i + 1} · {pillar.label}
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#FAF9FC] tracking-tight">
                  {pillar.value}
                </h3>
                <p className="text-sm text-[#D8D1E3] leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Works & Insights Preview */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#DDD6E8] mb-10">
          <div>
            <p className="text-xs font-medium text-[#5B3E8E] mb-2">Archive</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#211A2C]">
              Selected Works
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('works')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#211A2C] hover:text-[#5B3E8E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>전체 작업물 ({works.length})</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-7">
          {featuredWorks.map((work) => (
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
              className="group cursor-pointer border border-[#DDD6E8] bg-[#FAF9FC] flex flex-col justify-between transition-colors hover:border-[#5B3E8E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3E8E]"
            >
              <WorkCover work={work} className="aspect-[4/3]" />
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-xs text-[#574E66] mb-1.5">
                    {work.category} · {work.client}
                  </p>
                  <h3 className="text-base font-semibold text-[#211A2C] leading-snug group-hover:text-[#5B3E8E] transition-colors">
                    {work.title}
                  </h3>
                </div>
                <p className="text-xs text-[#726882]">{work.skills}</p>
              </div>
            </article>
          ))}
        </div>

        {/* Insights Preview */}
        <div className="mt-20">
          <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#DDD6E8] mb-2">
            <div>
              <p className="text-xs font-medium text-[#5B3E8E] mb-2">Journal</p>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[#211A2C]">
                Insights
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('insights')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#211A2C] hover:text-[#5B3E8E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>전체 글 보기</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="divide-y divide-[#DDD6E8]">
            {latestInsights.map((article) => (
              <button
                key={article.id}
                type="button"
                onClick={() => onOpenInsight(article.id)}
                className="w-full py-6 text-left flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 group cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#574E66] mb-1.5">
                    <span>{article.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{article.date}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{article.readTime}</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold text-[#211A2C] group-hover:text-[#5B3E8E] transition-colors">
                    {article.title}
                  </h3>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#574E66] group-hover:text-[#5B3E8E] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
