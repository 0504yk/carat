import type { ProfileData } from '../types/portfolio.ts';

interface AboutViewProps {
  profile: ProfileData;
}

export function AboutView({ profile }: AboutViewProps) {
  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-12 sm:pt-16 space-y-20">
      {/* Intro */}
      <section className="grid lg:grid-cols-12 gap-10 pb-14 border-b border-[#DDD6E8]">
        <div className="lg:col-span-5">
          <p className="text-xs font-medium text-[#5B3E8E] mb-3">About</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#211A2C] leading-[1.2]">
            {profile.conceptStatement}
          </h1>
          <p className="mt-4 text-sm font-mono-tabular text-[#574E66]">
            {profile.koreanName} ({profile.brandName}) · {profile.roleLabel}
          </p>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <p className="text-base sm:text-[17px] text-[#211A2C] leading-[1.8]">
            {profile.aboutIntro}
          </p>
          <div className="space-y-4 pt-3 border-t border-[#E2DCEB]">
            {profile.aboutPhilosophy.map((paragraph, idx) => (
              <div key={idx} className="grid sm:grid-cols-12 gap-2 sm:gap-4 items-baseline">
                <span className="sm:col-span-1 font-mono-tabular text-xs text-[#5B3E8E]">
                  0{idx + 1}
                </span>
                <p className="sm:col-span-11 text-sm text-[#574E66] leading-[1.75]">
                  {paragraph}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6 Core Competencies */}
      <section>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DDD6E8] mb-10">
          <div>
            <p className="text-xs font-medium text-[#5B3E8E] mb-2">Core Capabilities</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#211A2C]">
              핵심 업무 역량
            </h2>
          </div>
          <p className="text-sm text-[#574E66] max-w-md">
            단순 원고 작성을 넘어 검색 전략, 채널 운영, 데이터 해석, 제작 체계 표준화까지 통합 수행합니다.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {profile.competencies.map((item) => (
            <article
              key={item.id}
              className={`p-7 border flex flex-col justify-between gap-6 ${
                item.featured
                  ? 'bg-[#211A2C] text-[#FAF9FC] border-[#211A2C]'
                  : 'bg-[#FAF9FC] text-[#211A2C] border-[#DDD6E8]'
              }`}
            >
              <div>
                <div
                  className={`flex items-center justify-between text-xs font-mono-tabular mb-4 ${
                    item.featured ? 'text-[#C2B4DA]' : 'text-[#5B3E8E]'
                  }`}
                >
                  <span>{item.index}</span>
                  <span>{item.englishTitle}</span>
                </div>
                <h3
                  className={`text-xl font-semibold tracking-tight mb-3 ${
                    item.featured ? 'text-[#FAF9FC]' : 'text-[#211A2C]'
                  }`}
                >
                  {item.title}
                </h3>
                <p
                  className={`text-sm leading-relaxed ${
                    item.featured ? 'text-[#D8D1E3]' : 'text-[#574E66]'
                  }`}
                >
                  {item.description}
                </p>
              </div>

              <ul
                className={`pt-4 border-t space-y-1.5 text-xs ${
                  item.featured
                    ? 'border-[#FAF9FC]/15 text-[#EAE4F2]'
                    : 'border-[#E2DCEB] text-[#574E66]'
                }`}
              >
                {item.details.map((detail) => (
                  <li key={detail} className="flex items-start gap-2">
                    <span className={item.featured ? 'text-[#C2B4DA]' : 'text-[#5B3E8E]'}>—</span>
                    <span>{detail}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* Experience */}
      <section>
        <div className="pb-6 border-b border-[#DDD6E8] mb-8">
          <p className="text-xs font-medium text-[#5B3E8E] mb-2">Experience</p>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-[#211A2C]">
            경력 및 운영 이력
          </h2>
        </div>

        <div className="space-y-8">
          {profile.careerHistory.map((entry) => (
            <div
              key={entry.id}
              className="grid lg:grid-cols-12 gap-6 pb-8 border-b border-[#E2DCEB]"
            >
              <div className="lg:col-span-3 space-y-1">
                <p className="font-mono-tabular text-sm text-[#5B3E8E]">{entry.period}</p>
                <p className="text-xs text-[#726882]">{entry.organization}</p>
              </div>
              <div className="lg:col-span-9 space-y-4">
                <h3 className="text-xl font-semibold text-[#211A2C]">{entry.role}</h3>
                <p className="text-sm text-[#574E66] leading-relaxed">{entry.summary}</p>
                <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-2 pt-2 text-sm text-[#211A2C]">
                  {entry.highlights.map((hl) => (
                    <li key={hl} className="flex items-start gap-2">
                      <span className="text-[#5B3E8E] shrink-0">·</span>
                      <span>{hl}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Trust Factors Table */}
      <section>
        <div className="pb-6 border-b border-[#DDD6E8] mb-4">
          <p className="text-xs font-medium text-[#5B3E8E] mb-2">Principles</p>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-[#211A2C]">
            신뢰도를 높이는 업무 기준
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-[#211A2C]/20 text-xs text-[#574E66]">
                <th className="py-3.5 pr-6 font-medium w-[20%]">신뢰 요소</th>
                <th className="py-3.5 px-6 font-medium w-[35%]">표현 및 운영 방법</th>
                <th className="py-3.5 pl-6 font-medium w-[45%]">실무 근거</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDD6E8] text-sm">
              {profile.trustFactors.map((row) => (
                <tr key={row.id} className="hover:bg-[#F2EFF7]/60 transition-colors">
                  <td className="py-4 pr-6 font-semibold text-[#211A2C]">{row.factor}</td>
                  <td className="py-4 px-6 text-[#574E66]">{row.method}</td>
                  <td className="py-4 pl-6 text-[#211A2C] tabular-nums">{row.evidence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-[#726882]">
          ※ 회사 내부 비공개 자료, 환자 개인정보, 미승인 성과 수치는 모두 제외하고 공개 가능한 범위 내에서만 기록합니다.
        </p>
      </section>
    </div>
  );
}
