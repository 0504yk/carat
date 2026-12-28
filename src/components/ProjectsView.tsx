import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import type { ProjectItem, WorkItem } from '../types/portfolio.ts';
import { getImageList } from '../utils/images.ts';
import { ImageGalleryViewer } from './ImageGalleryViewer.tsx';
import { MediaFrame } from './MediaFrame.tsx';
import { WorkCover } from './WorkCover.tsx';

interface ProjectsViewProps {
  projects: ProjectItem[];
  works: WorkItem[];
  selectedSlug: string | null;
  onSelectSlug: (slug: string | null) => void;
  onOpenWork: (work: WorkItem) => void;
}

export function ProjectsView({
  projects,
  works,
  selectedSlug,
  onSelectSlug,
  onOpenWork
}: ProjectsViewProps) {
  const activeProject = selectedSlug
    ? projects.find((project) => project.slug === selectedSlug) || null
    : null;

  if (activeProject) {
    const relatedWorks = works.filter((w) => activeProject.relatedWorkIds.includes(w.id));
    const currentIndex = projects.findIndex((p) => p.id === activeProject.id);
    const nextProject = projects[(currentIndex + 1) % projects.length];

    const narrativeSections = [
      { step: '01', label: '배경', english: 'Background', content: activeProject.background },
      { step: '02', label: '목표', english: 'Goal', content: activeProject.goal },
      { step: '03', label: '전략', english: 'Strategy', content: activeProject.strategy }
    ];

    return (
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-10 sm:pt-14 space-y-16">
        <button
          type="button"
          onClick={() => onSelectSlug(null)}
          className="inline-flex items-center gap-2 text-sm text-[#574E66] hover:text-[#211A2C] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>프로젝트 목록으로</span>
        </button>

        {/* Case Study Header */}
        <header className="grid lg:grid-cols-12 gap-8 pb-12 border-b border-[#DDD6E8] items-end">
          <div className="lg:col-span-8 space-y-4">
            <p className="text-xs text-[#5B3E8E] font-medium">
              Project · Medical Marketing · {activeProject.englishName}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#211A2C]">
              {activeProject.name}
            </h1>
            <p className="text-base sm:text-lg text-[#574E66] leading-relaxed max-w-2xl">
              {activeProject.tagline}
            </p>
          </div>
          <div className="lg:col-span-4 lg:text-right border-t lg:border-t-0 pt-6 lg:pt-0 border-[#DDD6E8]">
            <p className="text-xs text-[#574E66] mb-1">{activeProject.metricLabel}</p>
            <p className="font-mono-tabular text-4xl sm:text-5xl font-medium text-[#5B3E8E] tracking-tight">
              {activeProject.metricValue}
            </p>
          </div>
        </header>

        {/* Meta Row + Visual Gallery */}
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7">
            {getImageList(activeProject.imageUrl, activeProject.imageUrls).length > 0 ? (
              <ImageGalleryViewer
                images={getImageList(activeProject.imageUrl, activeProject.imageUrls)}
                altPrefix={activeProject.name}
                aspectClassName="aspect-[16/10]"
              />
            ) : (
              <MediaFrame
                src=""
                alt={activeProject.name}
                title={activeProject.englishName}
                subtitle={activeProject.specialty}
                className="aspect-[16/10] w-full border border-[#DDD6E8]"
              />
            )}
          </div>
          <div className="lg:col-span-5 flex flex-col justify-between bg-[#F2EFF7]/70 border border-[#DDD6E8] p-7">
            <div className="space-y-5">
              <div>
                <p className="text-[11px] font-mono-tabular text-[#726882] mb-1">진행 기간</p>
                <p className="text-sm font-medium text-[#211A2C] font-mono-tabular">
                  {activeProject.period}
                </p>
              </div>
              <div className="pt-4 border-t border-[#DDD6E8]">
                <p className="text-[11px] font-mono-tabular text-[#726882] mb-1">분야</p>
                <p className="text-sm font-medium text-[#211A2C]">{activeProject.specialty}</p>
              </div>
              <div className="pt-4 border-t border-[#DDD6E8]">
                <p className="text-[11px] font-mono-tabular text-[#726882] mb-1">주요 담당 범위</p>
                <p className="text-sm text-[#211A2C] leading-relaxed">{activeProject.role}</p>
              </div>
            </div>
            <p className="pt-6 mt-6 border-t border-[#DDD6E8] text-xs text-[#574E66] leading-relaxed">
              ※ {activeProject.complianceNote}
            </p>
          </div>
        </div>

        {/* Narrative: 배경 -> 목표 -> 전략 */}
        <section className="divide-y divide-[#DDD6E8] border-t border-b border-[#DDD6E8]">
          {narrativeSections.map((sec) => (
            <div key={sec.step} className="grid md:grid-cols-12 gap-4 sm:gap-8 py-9">
              <div className="md:col-span-3 flex items-baseline gap-3">
                <span className="font-mono-tabular text-xs text-[#5B3E8E]">{sec.step}</span>
                <div>
                  <h2 className="text-lg font-semibold text-[#211A2C]">{sec.label}</h2>
                  <p className="text-xs text-[#726882] font-mono-tabular">{sec.english}</p>
                </div>
              </div>
              <p className="md:col-span-9 text-[15px] text-[#211A2C] leading-[1.85]">
                {sec.content}
              </p>
            </div>
          ))}

          {/* 04 실행 */}
          <div className="grid md:grid-cols-12 gap-4 sm:gap-8 py-9">
            <div className="md:col-span-3 flex items-baseline gap-3">
              <span className="font-mono-tabular text-xs text-[#5B3E8E]">04</span>
              <div>
                <h2 className="text-lg font-semibold text-[#211A2C]">실행</h2>
                <p className="text-xs text-[#726882] font-mono-tabular">Execution</p>
              </div>
            </div>
            <ul className="md:col-span-9 space-y-3 text-[15px] text-[#211A2C]">
              {activeProject.execution.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3 pb-3 border-b border-[#ECE7F3] last:border-b-0 last:pb-0">
                  <span className="font-mono-tabular text-xs text-[#5B3E8E] pt-1 shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 05 성과 */}
          <div className="grid md:grid-cols-12 gap-4 sm:gap-8 py-9 bg-[#F2EFF7]/40 -mx-5 px-5 sm:-mx-8 sm:px-8">
            <div className="md:col-span-3 flex items-baseline gap-3">
              <span className="font-mono-tabular text-xs text-[#5B3E8E]">05</span>
              <div>
                <h2 className="text-lg font-semibold text-[#211A2C]">성과</h2>
                <p className="text-xs text-[#726882] font-mono-tabular">Result</p>
              </div>
            </div>
            <div className="md:col-span-9 space-y-3">
              <p className="text-[15px] text-[#211A2C] leading-[1.85]">
                {activeProject.result}
              </p>
              <p className="text-xs text-[#574E66]">※ {activeProject.resultNote}</p>
            </div>
          </div>
        </section>

        {/* 06 대표 작업물 */}
        {relatedWorks.length > 0 && (
          <section>
            <div className="flex items-baseline gap-3 pb-6 border-b border-[#DDD6E8] mb-8">
              <span className="font-mono-tabular text-xs text-[#5B3E8E]">06</span>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#211A2C]">
                대표 작업물
              </h2>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {relatedWorks.map((work) => (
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
                  className="group cursor-pointer border border-[#DDD6E8] bg-[#FAF9FC] hover:border-[#5B3E8E] transition-colors flex flex-col"
                >
                  <WorkCover work={work} className="aspect-[4/3]" />
                  <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs text-[#574E66] mb-1">
                        {work.category} · {work.period}
                      </p>
                      <h3 className="text-sm font-semibold text-[#211A2C] group-hover:text-[#5B3E8E] transition-colors leading-snug">
                        {work.title}
                      </h3>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-[#5B3E8E] pt-2">
                      <span>상세 보기</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Next Project */}
        {nextProject && nextProject.id !== activeProject.id && (
          <div className="pt-8 border-t border-[#DDD6E8] flex items-center justify-between">
            <span className="text-xs text-[#574E66]">다음 프로젝트</span>
            <button
              type="button"
              onClick={() => {
                onSelectSlug(nextProject.slug);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 font-display text-2xl font-semibold text-[#211A2C] hover:text-[#5B3E8E] transition-colors cursor-pointer"
            >
              <span>{nextProject.englishName}</span>
              <span className="font-sans text-sm font-medium text-[#574E66]">
                {nextProject.name}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-12 sm:pt-16 space-y-12">
      <header className="pb-10 border-b border-[#DDD6E8] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-[#5B3E8E] mb-2">Projects</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#211A2C]">
            브랜드별 프로젝트
          </h1>
        </div>
        <p className="text-sm text-[#574E66] max-w-md leading-relaxed">
          각 병·의원 프로젝트를 배경, 목표, 전략, 실행, 성과, 대표 작업물의 순서로 구조화하여 기록했습니다.
        </p>
      </header>

      <div className="divide-y divide-[#DDD6E8]">
        {projects.map((project) => (
          <article
            key={project.id}
            onClick={() => {
              onSelectSlug(project.slug);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectSlug(project.slug);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            tabIndex={0}
            role="button"
            className="group py-10 grid lg:grid-cols-12 gap-8 items-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B3E8E]"
          >
            <div className="lg:col-span-5">
              <MediaFrame
                src={getImageList(project.imageUrl, project.imageUrls)[0] || ''}
                alt={project.name}
                title={project.englishName}
                subtitle={project.specialty}
                className="aspect-[16/10] w-full border border-[#DDD6E8]"
                imgClassName="group-hover:scale-[1.03]"
              />
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between gap-5">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <p className="text-xs font-mono-tabular text-[#574E66] mb-1.5">
                    {project.code} · {project.specialty} · {project.period}
                    {getImageList(project.imageUrl, project.imageUrls).length > 1
                      ? ` · 이미지 ${getImageList(project.imageUrl, project.imageUrls).length}장`
                      : ''}
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#211A2C] group-hover:text-[#5B3E8E] transition-colors">
                    {project.englishName}{' '}
                    <span className="font-sans text-lg font-medium text-[#574E66] ml-1">
                      {project.name}
                    </span>
                  </h2>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-[11px] text-[#726882]">{project.metricLabel}</p>
                  <p className="font-mono-tabular text-2xl font-medium text-[#5B3E8E]">
                    {project.metricValue}
                  </p>
                </div>
              </div>

              <p className="text-sm sm:text-[15px] text-[#574E66] leading-relaxed">
                {project.tagline}
              </p>

              <div className="flex items-center justify-between pt-4 border-t border-[#E2DCEB] text-xs text-[#211A2C]">
                <span className="text-[#574E66] truncate pr-4">{project.role}</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#5B3E8E] whitespace-nowrap shrink-0">
                  <span>케이스 스터디 보기</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
