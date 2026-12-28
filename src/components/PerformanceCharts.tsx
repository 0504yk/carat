import { useMemo, useState } from 'react';
import type { BrandGrowth, MonthlyOutput } from '../types/portfolio.ts';
import { ArrowUpRight } from 'lucide-react';

interface MonthlyOutputChartProps {
  outputs: MonthlyOutput[];
}

export function MonthlyOutputChart({ outputs }: MonthlyOutputChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const totals = useMemo(() => {
    const blog = outputs.reduce((acc, row) => acc + row.blog, 0);
    const cafe = outputs.reduce((acc, row) => acc + row.cafe, 0);
    return { blog, cafe, total: blog + cafe };
  }, [outputs]);

  const maxTotal = useMemo(() => {
    const rawMax = Math.max(...outputs.map((d) => d.blog + d.cafe), 10);
    return Math.ceil(rawMax / 40) * 40;
  }, [outputs]);

  const chartHeight = 220;
  const chartTop = 18;
  const chartBottom = 34;
  const svgHeight = chartHeight + chartTop + chartBottom;
  const svgWidth = Math.max(outputs.length * 56, 480);
  const barSlot = svgWidth / Math.max(outputs.length, 1);
  const barWidth = Math.min(28, barSlot * 0.56);

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(maxTotal * ratio));
  const activeItem = hoveredIndex !== null ? outputs[hoveredIndex] : outputs[outputs.length - 2] ?? outputs[0];

  return (
    <div className="bg-[#FAF9FC] border border-[#DDD6E8] p-6 sm:p-8 flex flex-col justify-between h-full">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#DDD6E8]">
        <div>
          <p className="text-xs text-[#574E66] mb-1.5">채널별 월간 콘텐츠 발행 추이</p>
          <div className="flex items-baseline gap-3">
            <span className="font-mono-tabular text-3xl sm:text-4xl font-medium tracking-tight text-[#211A2C]">
              {totals.total.toLocaleString()}건
            </span>
            <span className="text-xs text-[#574E66] font-mono-tabular">
              블로그 {totals.blog.toLocaleString()} · 카페 {totals.cafe.toLocaleString()}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-5 text-xs text-[#574E66]">
          <span className="flex items-center gap-2 whitespace-nowrap">
            <span className="inline-block w-2.5 h-2.5 bg-[#5B3E8E]" />
            블로그
          </span>
          <span className="flex items-center gap-2 whitespace-nowrap">
            <span className="inline-block w-2.5 h-2.5 bg-[#C2B4DA]" />
            카페
          </span>
        </div>
      </div>

      {/* Interactive SVG Stacked Bar Chart */}
      <div className="pt-6 overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full min-w-[440px] h-auto select-none"
          role="img"
          aria-label="월별 블로그 및 카페 콘텐츠 발행량 그래프"
        >
          {/* Horizontal gridlines */}
          {yTicks.map((tick) => {
            const y = chartTop + chartHeight - (tick / maxTotal) * chartHeight;
            return (
              <g key={tick}>
                <line
                  x1={0}
                  x2={svgWidth}
                  y1={y}
                  y2={y}
                  stroke="#E2DCEB"
                  strokeWidth={1}
                />
                <text
                  x={2}
                  y={y - 5}
                  fontSize="10"
                  fill="#726882"
                  fontFamily="Pretendard Variable, Pretendard, sans-serif"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {outputs.map((item, idx) => {
            const total = item.blog + item.cafe;
            const blogH = (item.blog / maxTotal) * chartHeight;
            const cafeH = (item.cafe / maxTotal) * chartHeight;
            const x = idx * barSlot + (barSlot - barWidth) / 2;
            const yBlog = chartTop + chartHeight - blogH;
            const yCafe = yBlog - cafeH;
            const isActive = hoveredIndex === idx;
            const isDimmed = hoveredIndex !== null && !isActive;

            return (
              <g
                key={item.id}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                onFocus={() => setHoveredIndex(idx)}
                onBlur={() => setHoveredIndex(null)}
                tabIndex={0}
                className="cursor-pointer outline-none"
              >
                {/* Hit zone */}
                <rect
                  x={idx * barSlot}
                  y={chartTop}
                  width={barSlot}
                  height={chartHeight + chartBottom}
                  fill="transparent"
                />
                {/* Blog segment */}
                <rect
                  x={x}
                  y={yBlog}
                  width={barWidth}
                  height={Math.max(blogH, 0)}
                  fill="#5B3E8E"
                  opacity={isDimmed ? 0.35 : 1}
                  className="transition-opacity duration-150"
                />
                {/* Cafe segment */}
                <rect
                  x={x}
                  y={yCafe}
                  width={barWidth}
                  height={Math.max(cafeH, 0)}
                  fill="#C2B4DA"
                  opacity={isDimmed ? 0.35 : 1}
                  className="transition-opacity duration-150"
                />
                {/* Total numeral on active bar */}
                {isActive && (
                  <text
                    x={x + barWidth / 2}
                    y={Math.max(yCafe - 6, 11)}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="500"
                    fill="#211A2C"
                    fontFamily="Pretendard Variable, Pretendard, sans-serif"
                  >
                    {total}
                  </text>
                )}
                {/* Month label */}
                <text
                  x={x + barWidth / 2}
                  y={chartTop + chartHeight + 20}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={isActive ? '600' : '400'}
                  fill={isActive ? '#211A2C' : '#574E66'}
                  fontFamily="Pretendard Variable, Pretendard, sans-serif"
                >
                  {item.month}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Contextual detail bar */}
      {activeItem && (
        <div className="mt-4 pt-4 border-t border-[#E2DCEB] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3 text-[#211A2C]">
            <span className="font-semibold">{activeItem.month}</span>
            <span className="text-[#DDD6E8]" aria-hidden="true">·</span>
            <span className="font-mono-tabular text-[#5B3E8E]">
              총 {(activeItem.blog + activeItem.cafe).toLocaleString()}건
            </span>
            <span className="text-[#574E66] font-mono-tabular">
              (블로그 {activeItem.blog} / 카페 {activeItem.cafe})
            </span>
          </div>
          <p className="text-[#574E66] truncate">{activeItem.note}</p>
        </div>
      )}
    </div>
  );
}

interface BrandGrowthChartProps {
  items: BrandGrowth[];
  onSelectProject?: (slug: string) => void;
}

export function BrandGrowthChart({ items, onSelectProject }: BrandGrowthChartProps) {
  const maxGrowth = Math.max(...items.map((item) => item.growthPercent), 75);

  return (
    <div className="bg-[#FAF9FC] border border-[#DDD6E8] p-6 sm:p-8 flex flex-col justify-between h-full">
      <div className="pb-6 border-b border-[#DDD6E8]">
        <p className="text-xs text-[#574E66] mb-1.5">브랜드별 월 검색수 증가율</p>
        <h3 className="font-display text-2xl font-semibold tracking-tight text-[#211A2C]">
          Search Volume Change
        </h3>
      </div>

      <div className="flex-1 flex flex-col justify-center gap-7 py-6">
        {items.map((item, idx) => {
          const widthPct = Math.min(100, Math.max(8, (item.growthPercent / maxGrowth) * 100));
          const barColor = idx === 0 ? 'bg-[#5B3E8E]' : idx === 1 ? 'bg-[#7B60A8]' : 'bg-[#C2B4DA]';
          return (
            <div key={item.id} className="group">
              <div className="flex items-baseline justify-between gap-4 mb-2">
                <div className="min-w-0">
                  {onSelectProject && item.projectSlug ? (
                    <button
                      type="button"
                      onClick={() => onSelectProject(item.projectSlug)}
                      className="inline-flex items-center gap-1 text-base font-semibold text-[#211A2C] hover:text-[#5B3E8E] transition-colors text-left"
                    >
                      <span>{item.brand}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#574E66] group-hover:text-[#5B3E8E] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>
                  ) : (
                    <span className="text-base font-semibold text-[#211A2C]">{item.brand}</span>
                  )}
                  <p className="text-xs text-[#574E66] mt-0.5">{item.category}</p>
                </div>
                <span className="font-mono-tabular text-2xl font-medium text-[#211A2C] shrink-0">
                  {item.growthLabel}
                </span>
              </div>
              <div className="w-full h-3 bg-[#F2EFF7] overflow-hidden">
                <div
                  className={`h-full ${barColor} transition-all duration-300`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-[#726882]">{item.period}</p>
            </div>
          );
        })}
      </div>

      <div className="pt-4 border-t border-[#E2DCEB] flex items-center justify-between text-xs text-[#574E66]">
        <span>운영 전후 변화 지표 기준</span>
        <span className="font-mono-tabular">3 Brands</span>
      </div>
    </div>
  );
}
