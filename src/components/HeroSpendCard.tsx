import { memo } from 'react';
import type { SpendPeriod } from '../types/subscription';
import { formatVnd } from '../utils/subscriptionLogic';

interface HeroSpendCardProps {
  period: SpendPeriod;
  onPeriodChange: (period: SpendPeriod) => void;
  monthlyTotalVnd: number;
  yearlyTotalVnd: number;
  totalCount: number;
  trialCount: number;
}

export const HeroSpendCard = memo(function HeroSpendCard({
  period,
  onPeriodChange,
  monthlyTotalVnd,
  yearlyTotalVnd,
  totalCount,
  trialCount,
}: HeroSpendCardProps) {
  const activeAmount = period === 'monthly' ? monthlyTotalVnd : yearlyTotalVnd;
  const headingLabel = period === 'monthly' ? 'Chi tiêu hàng tháng' : 'Ước tính 1 năm';

  return (
    <section
      aria-label="Tổng quan chi tiêu"
      className="glass-hero relative overflow-hidden rounded-[28px] p-5 sm:p-6"
    >
      {/* Subtle liquid glass refractive top highlight arc (GPU-friendly radial gradient) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 left-1/2 h-32 w-[92%] -translate-x-1/2 rounded-full opacity-50"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 50% 35%, rgba(255, 255, 255, 0.34) 0%, rgba(129, 140, 248, 0.24) 40%, rgba(56, 189, 248, 0.12) 65%, transparent 80%)',
        }}
      />

      <div className="relative z-10 flex items-center justify-between gap-2">
        <p className="text-[13px] font-medium tracking-wide text-white/75">{headingLabel}</p>

        {/* Segmented pill toggle */}
        <div
          role="group"
          aria-label="Chuyển đổi chu kỳ hiển thị chi tiêu"
          className="relative flex items-center rounded-full border border-white/15 border-t-white/30 bg-black/25 p-1 backdrop-blur-xl"
        >
          {(
            [
              { id: 'monthly', label: 'Hàng tháng' },
              { id: 'yearly', label: 'Ước tính 1 năm' },
            ] as const
          ).map((option) => {
            const isActive = period === option.id;
            return (
              <button
                key={option.id}
                type="button"
                data-sound="tab"
                aria-pressed={isActive}
                onClick={() => onPeriodChange(option.id)}
                className={`relative z-10 min-h-[34px] rounded-full px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 ${
                  isActive
                    ? 'border border-white/25 border-t-white/55 bg-white/18 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)]'
                    : 'border border-transparent text-white/60 hover:text-white/90'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Total Currency Display */}
      <div className="relative z-10 mt-5">
        <p
          key={`${period}-${activeAmount}`}
          data-testid="hero-total-amount"
          className="animate-screen-in text-[2.35rem] leading-none font-bold tracking-tight text-white tabular-nums sm:text-[2.75rem]"
        >
          {formatVnd(activeAmount)}
        </p>

        {/* Clean unboxed metadata row */}
        <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-white/65">
          <span className="tabular-nums">{totalCount} gói đang theo dõi</span>
          {trialCount > 0 && (
            <>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span className="text-amber-300/95 tabular-nums">{trialCount} gói dùng thử</span>
            </>
          )}
          <span aria-hidden="true" className="text-white/30">
            ·
          </span>
          <span className="tabular-nums">
            {period === 'monthly'
              ? `~${formatVnd(yearlyTotalVnd)}/năm`
              : `~${formatVnd(monthlyTotalVnd)}/tháng`}
          </span>
        </div>
      </div>
    </section>
  );
});
