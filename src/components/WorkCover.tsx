import type { WorkItem } from '../types/portfolio.ts';
import { getImageList } from '../utils/images.ts';
import { MediaFrame } from './MediaFrame.tsx';

interface WorkCoverProps {
  work: WorkItem;
  className?: string;
}

/**
 * Editorial graphic covers tailored to each work category when no photograph is attached.
 * Keeps the archive visually cohesive within the alabaster / plum / violet / lavender palette.
 */
export function WorkCover({ work, className = 'aspect-[4/3]' }: WorkCoverProps) {
  const firstImage = getImageList(work.imageUrl, work.imageUrls)[0];
  if (firstImage) {
    return (
      <MediaFrame
        src={firstImage}
        alt={work.title}
        title={work.client}
        subtitle={work.category}
        className={`${className} w-full`}
        imgClassName="group-hover:scale-[1.03]"
      />
    );
  }

  if (work.visualType === 'blog') {
    return (
      <div className={`${className} w-full bg-[#F2EFF7] p-6 sm:p-7 flex flex-col justify-between border-b border-[#DDD6E8]`}>
        <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#574E66]">
          <span>Blog Manuscript</span>
          <span>{work.period}</span>
        </div>
        <div className="bg-[#FAF9FC] border border-[#DDD6E8] p-5 flex-1 my-4 flex flex-col justify-between">
          <div className="space-y-2.5">
            <div className="h-2 w-2/3 bg-[#211A2C]" />
            <div className="h-1.5 w-full bg-[#C2B4DA]/70" />
            <div className="h-1.5 w-5/6 bg-[#C2B4DA]/70" />
          </div>
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#E4DEEC]">
            <div className="space-y-1">
              <div className="text-[10px] font-mono-tabular text-[#5B3E8E]">01</div>
              <div className="h-1 bg-[#211A2C]/20" />
            </div>
            <div className="space-y-1">
              <div className="text-[10px] font-mono-tabular text-[#5B3E8E]">02</div>
              <div className="h-1 bg-[#211A2C]/20" />
            </div>
            <div className="space-y-1">
              <div className="text-[10px] font-mono-tabular text-[#5B3E8E]">03</div>
              <div className="h-1 bg-[#211A2C]/20" />
            </div>
          </div>
        </div>
        <div className="text-xs text-[#5B3E8E] font-medium truncate">{work.client}</div>
      </div>
    );
  }

  if (work.visualType === 'cardnews') {
    return (
      <div className={`${className} w-full bg-[#EAE4F2] p-6 sm:p-7 flex flex-col justify-between border-b border-[#DDD6E8]`}>
        <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#5B3E8E]">
          <span>Carousel · 7 Slides</span>
          <span>{work.period}</span>
        </div>
        <div className="grid grid-cols-3 gap-2.5 my-4 flex-1 items-center">
          <div className="aspect-[3/4] bg-[#211A2C] text-[#FAF9FC] p-2.5 flex flex-col justify-between">
            <span className="font-mono-tabular text-[10px] text-[#C2B4DA]">01</span>
            <span className="font-display text-sm leading-tight">Timeline</span>
          </div>
          <div className="aspect-[3/4] bg-[#FAF9FC] border border-[#DDD6E8] p-2.5 flex flex-col justify-between">
            <span className="font-mono-tabular text-[10px] text-[#5B3E8E]">02</span>
            <div className="space-y-1">
              <div className="h-1 w-full bg-[#211A2C]/70" />
              <div className="h-1 w-2/3 bg-[#C2B4DA]" />
            </div>
          </div>
          <div className="aspect-[3/4] bg-[#5B3E8E] text-[#FAF9FC] p-2.5 flex flex-col justify-between">
            <span className="font-mono-tabular text-[10px] text-[#C2B4DA]">03</span>
            <div className="space-y-1">
              <div className="h-1 w-full bg-[#FAF9FC]/80" />
              <div className="h-1 w-1/2 bg-[#C2B4DA]" />
            </div>
          </div>
        </div>
        <div className="text-xs text-[#211A2C] font-medium truncate">{work.client}</div>
      </div>
    );
  }

  if (work.visualType === 'sns') {
    return (
      <div className={`${className} w-full bg-[#211A2C] text-[#FAF9FC] p-6 sm:p-7 flex flex-col justify-between`}>
        <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#C2B4DA]">
          <span>Editorial Feed</span>
          <span>{work.period}</span>
        </div>
        <div className="my-4 space-y-2.5">
          <div className="font-display text-3xl sm:text-4xl leading-none tracking-tight text-[#FAF9FC]">
            Balance
          </div>
          <div className="w-12 h-px bg-[#C2B4DA]" />
          <div className="text-xs text-[#C2B4DA] leading-relaxed max-w-[22ch]">
            피부층별 원리를 차분하게 정리한 비교형 콘텐츠 시리즈
          </div>
        </div>
        <div className="flex items-center justify-between text-xs text-[#C2B4DA]">
          <span>{work.client}</span>
          <span className="font-mono-tabular">1:1 Grid</span>
        </div>
      </div>
    );
  }

  if (work.visualType === 'banner') {
    return (
      <div className={`${className} w-full bg-[#F2EFF7] p-6 sm:p-7 flex flex-col justify-between border-b border-[#DDD6E8]`}>
        <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#574E66]">
          <span>Banner Spec</span>
          <span>{work.period}</span>
        </div>
        <div className="my-4 bg-[#FAF9FC] border border-[#DDD6E8] p-5 flex items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="font-display text-xl text-[#211A2C] truncate">Seasonal Care</div>
            <div className="text-[11px] text-[#574E66]">정보 위계 · 심의 기준 검토</div>
          </div>
          <div className="w-12 h-12 shrink-0 bg-[#5B3E8E] flex items-center justify-center text-[#FAF9FC] font-mono-tabular text-xs">
            3:1
          </div>
        </div>
        <div className="text-xs text-[#5B3E8E] font-medium truncate">{work.client}</div>
      </div>
    );
  }

  if (work.visualType === 'report') {
    return (
      <div className={`${className} w-full bg-[#FAF9FC] p-6 sm:p-7 flex flex-col justify-between border-b border-[#DDD6E8]`}>
        <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#574E66]">
          <span>Market Analysis</span>
          <span>{work.period}</span>
        </div>
        <div className="my-4 flex items-end gap-2 h-24 px-2 border-b border-[#DDD6E8]">
          {[38, 62, 48, 76, 54, 88, 70].map((h, i) => (
            <div
              key={i}
              className={`flex-1 transition-all duration-200 ${i === 5 ? 'bg-[#5B3E8E]' : i >= 3 ? 'bg-[#C2B4DA]' : 'bg-[#DDD6E8]'}`}
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#211A2C] font-medium truncate">{work.client}</span>
          <span className="font-mono-tabular text-[#5B3E8E]">90-Day Audit</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`${className} w-full bg-[#5B3E8E] text-[#FAF9FC] p-6 sm:p-7 flex flex-col justify-between`}>
      <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#EAE4F2]/80">
        <span>Standard System</span>
        <span>{work.period}</span>
      </div>
      <div className="my-4 space-y-2">
        {['01 · Persona & Tone', '02 · Verified Facts', '03 · Ad Compliance', '04 · Editorial QA'].map((row) => (
          <div
            key={row}
            className="flex items-center justify-between py-1.5 border-b border-[#FAF9FC]/20 text-xs font-mono-tabular text-[#FAF9FC]"
          >
            <span>{row}</span>
            <span className="text-[#C2B4DA]">Spec</span>
          </div>
        ))}
      </div>
      <div className="text-xs text-[#EAE4F2] font-medium truncate">{work.client}</div>
    </div>
  );
}
