import { useState } from 'react';
import { ArrowUpRight, PiggyBank, TrendingUp } from 'lucide-react';
import { CATEGORIES } from '../data/presets';
import type { CategoryId, SpendPeriod, Subscription } from '../types/subscription';
import {
  calculateCategoryBreakdown,
  calculatePotentialSavings,
  calculateSpendSummary,
  formatVnd,
  getMonthlyVnd,
  getMostExpensiveSubscription,
  getYearlyVnd,
} from '../utils/subscriptionLogic';
import { ServiceBadge } from './ServiceBadge';

interface AnalyticsViewProps {
  subscriptions: Subscription[];
  onSelectSubscription: (sub: Subscription) => void;
}

export function AnalyticsView({ subscriptions, onSelectSubscription }: AnalyticsViewProps) {
  const [period, setPeriod] = useState<SpendPeriod>('monthly');
  const [focusedCategory, setFocusedCategory] = useState<CategoryId | null>(null);

  const summary = calculateSpendSummary(subscriptions);
  const breakdown = calculateCategoryBreakdown(subscriptions);
  const mostExpensive = getMostExpensiveSubscription(subscriptions);
  const savings = calculatePotentialSavings(subscriptions);

  const totalAmount = period === 'monthly' ? summary.monthlyTotalVnd : summary.yearlyTotalVnd;
  const activeSegments = breakdown.filter((item) => item.monthlyVnd > 0);
  const focusedItem = focusedCategory
    ? breakdown.find((item) => item.category === focusedCategory) ?? null
    : null;

  // SVG Donut geometry
  const size = 236;
  const center = size / 2;
  const radius = 84;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;
  const gapPx = activeSegments.length > 1 ? 8 : 0;

  let cumulativeFraction = 0;
  const donutSegments = activeSegments.map((item) => {
    const fraction = summary.monthlyTotalVnd > 0 ? item.monthlyVnd / summary.monthlyTotalVnd : 0;
    const rawLength = fraction * circumference;
    const segmentLength = Math.max(rawLength - gapPx, 4);
    const dashOffset = -(cumulativeFraction * circumference + gapPx / 2);
    cumulativeFraction += fraction;
    return {
      ...item,
      segmentLength,
      dashOffset,
    };
  });

  const handleToggleCategory = (catId: CategoryId) => {
    setFocusedCategory((prev) => (prev === catId ? null : catId));
  };

  const mostExpensiveShare =
    mostExpensive && summary.monthlyTotalVnd > 0
      ? Math.round((getMonthlyVnd(mostExpensive) / summary.monthlyTotalVnd) * 1000) / 10
      : 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Donut Chart Glass Card */}
      <section
        aria-labelledby="analytics-chart-heading"
        className="glass-hero relative overflow-hidden rounded-[28px] p-5 sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2
              id="analytics-chart-heading"
              className="text-[16px] font-semibold tracking-tight text-white"
            >
              Phân bổ theo danh mục
            </h2>
            <p className="mt-0.5 text-xs text-white/55">
              Chạm vào từng nhóm để xem chi tiết
            </p>
          </div>

          <div
            role="group"
            aria-label="Chuyển đổi chu kỳ thống kê"
            className="flex items-center rounded-full border border-white/15 border-t-white/30 bg-black/25 p-1"
          >
            {(
              [
                { id: 'monthly', label: 'Tháng' },
                { id: 'yearly', label: 'Năm' },
              ] as const
            ).map((opt) => {
              const active = period === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPeriod(opt.id)}
                  className={`min-h-[32px] rounded-full px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 ${
                    active
                      ? 'border border-white/25 border-t-white/50 bg-white/18 text-white'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Glowing SVG Donut */}
        <div className="relative mx-auto my-5 flex h-[236px] w-[236px] items-center justify-center">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label="Biểu đồ tròn phân bổ chi tiêu theo danh mục"
            className="overflow-visible"
          >
            <defs>
              <filter id="donut-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="4.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Translucent glass base track */}
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="var(--donut-track)"
              strokeWidth={strokeWidth}
            />

            {/* Category arcs */}
            <g transform={`rotate(-90 ${center} ${center})`}>
              {donutSegments.map((seg) => {
                const isDimmed =
                  focusedCategory !== null && focusedCategory !== seg.category;
                const isSelected = focusedCategory === seg.category;
                return (
                  <circle
                    key={seg.category}
                    cx={center}
                    cy={center}
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={isSelected ? strokeWidth + 4 : strokeWidth}
                    strokeLinecap="round"
                    strokeDasharray={`${seg.segmentLength} ${circumference}`}
                    strokeDashoffset={seg.dashOffset}
                    filter="url(#donut-glow)"
                    style={{ opacity: isDimmed ? 0.28 : 1 }}
                    className="cursor-pointer transition-all duration-300"
                    onClick={() => handleToggleCategory(seg.category)}
                  />
                );
              })}
            </g>
          </svg>

          {/* Center Readout */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <span className="text-[11px] font-medium text-white/60">
              {focusedItem
                ? focusedItem.label
                : period === 'monthly'
                  ? 'Tổng / tháng'
                  : 'Tổng / năm'}
            </span>
            <span
              data-testid="analytics-donut-total"
              className="mt-1 text-[19px] font-bold tracking-tight text-white tabular-nums"
            >
              {formatVnd(
                focusedItem
                  ? period === 'monthly'
                    ? focusedItem.monthlyVnd
                    : focusedItem.yearlyVnd
                  : totalAmount,
              )}
            </span>
            <span className="mt-0.5 text-xs font-medium text-indigo-200/85 tabular-nums">
              {focusedItem
                ? `${focusedItem.percentage}% tổng chi tiêu`
                : `${summary.totalCount} gói đăng ký`}
            </span>
          </div>
        </div>

        {/* Interactive Category Breakdown Rows */}
        <div className="divide-y divide-white/[0.08]">
          {breakdown.map((item) => {
            const isSelected = focusedCategory === item.category;
            const amount = period === 'monthly' ? item.monthlyVnd : item.yearlyVnd;
            return (
              <button
                key={item.category}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleToggleCategory(item.category)}
                className={`flex min-h-[50px] w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 ${
                  isSelected ? 'bg-white/12' : 'hover:bg-white/[0.05]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{
                      backgroundColor: item.color,
                      boxShadow: `0 0 12px ${item.glowColor}`,
                    }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium text-white">{item.label}</p>
                    <p className="text-[11px] text-white/50 tabular-nums">
                      {item.count} gói · {item.percentage}%
                    </p>
                  </div>
                </div>

                <span className="shrink-0 text-[14px] font-semibold text-white tabular-nums">
                  {formatVnd(amount)}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Most Expensive Subscription Insight Card */}
      <section aria-labelledby="most-expensive-heading">
        {mostExpensive ? (
          <button
            type="button"
            onClick={() => onSelectSubscription(mostExpensive)}
            aria-label={`Chi tiết gói chi tiêu cao nhất: ${mostExpensive.name}`}
            className="glass-surface spring-press group w-full rounded-[24px] p-5 text-left hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-indigo-200/90">
                <TrendingUp size={15} aria-hidden="true" className="text-indigo-300" />
                <h3 id="most-expensive-heading">Gói chi tiêu cao nhất</h3>
              </div>
              <ArrowUpRight
                size={16}
                aria-hidden="true"
                className="text-white/40 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white/80"
              />
            </div>

            <div className="mt-4 flex items-center gap-3.5">
              <ServiceBadge
                name={mostExpensive.name}
                accentColor={mostExpensive.accentColor}
                category={mostExpensive.category}
                presetKey={mostExpensive.presetKey}
                size="lg"
              />

              <div className="min-w-0 flex-1">
                <p
                  data-testid="most-expensive-name"
                  className="truncate text-[16px] font-semibold text-white"
                >
                  {mostExpensive.name}
                </p>
                <p className="mt-0.5 text-xs text-white/60">
                  {CATEGORIES[mostExpensive.category].label} · Chiếm{' '}
                  <span className="font-medium text-white/85 tabular-nums">
                    {mostExpensiveShare}%
                  </span>{' '}
                  tổng chi tiêu
                </p>
              </div>

              <div className="shrink-0 text-right">
                <p className="text-[16px] font-bold text-white tabular-nums">
                  {formatVnd(getMonthlyVnd(mostExpensive))}
                </p>
                <p className="text-[11px] text-white/55 tabular-nums">
                  {formatVnd(getYearlyVnd(mostExpensive))}/năm
                </p>
              </div>
            </div>
          </button>
        ) : (
          <div className="glass-surface rounded-[24px] p-5 text-sm text-white/60">
            Chưa có gói trả phí để phân tích chi tiêu cao nhất.
          </div>
        )}
      </section>

      {/* Potential Savings Glass Card */}
      <section
        aria-labelledby="potential-savings-heading"
        className="glass-surface relative overflow-hidden rounded-[24px] p-5"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -bottom-12 h-36 w-36 rounded-full opacity-30 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(52, 211, 153, 0.7), transparent 70%)',
          }}
        />

        <div className="relative z-10">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-300">
            <PiggyBank size={16} aria-hidden="true" />
            <h3 id="potential-savings-heading">Tiềm năng tiết kiệm</h3>
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span
              data-testid="potential-savings-amount"
              className="text-[26px] font-bold tracking-tight text-white tabular-nums"
            >
              {formatVnd(savings.annualSwitchSavingsVnd)}
            </span>
            <span className="text-xs font-medium text-emerald-300/90">/ năm</span>
          </div>

          <p className="mt-2 text-[13px] leading-relaxed text-white/70">
            {savings.eligibleMonthlyCount > 0
              ? `Chuyển ${savings.eligibleMonthlyCount} gói trả theo tháng sang chu kỳ năm thường giúp tiết kiệm khoảng 16% chi phí định kỳ.`
              : 'Các gói hiện tại đã tối ưu theo năm hoặc đang miễn phí.'}
          </p>

          {savings.upcomingTrialCount > 0 && (
            <p className="mt-3 border-t border-white/10 pt-3 text-xs leading-relaxed text-amber-200/90">
              Đang có {savings.upcomingTrialCount} gói Dùng thử — hãy kiểm tra và hủy trước ngày
              gia hạn nếu không còn nhu cầu sử dụng.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
