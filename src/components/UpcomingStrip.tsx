import { memo } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { Subscription } from '../types/subscription';
import { getSubscriptionCompositeKey } from '../utils/multiAccount';
import { formatCountdownLabel, formatVnd } from '../utils/subscriptionLogic';
import { ServiceBadge } from './ServiceBadge';

interface UpcomingItem extends Subscription {
  daysLeft: number;
}

interface UpcomingStripProps {
  items: UpcomingItem[];
  onSelect: (sub: Subscription) => void;
}

export const UpcomingStrip = memo(function UpcomingStrip({ items, onSelect }: UpcomingStripProps) {
  return (
    <section aria-labelledby="upcoming-heading" className="mt-7">
      <div className="mb-3 flex items-baseline justify-between gap-2 px-0.5">
        <h2 id="upcoming-heading" className="text-[15px] font-semibold tracking-tight text-white">
          Sắp gia hạn
        </h2>
        <span className="text-xs text-white/55">Trong 7 ngày tới</span>
      </div>

      {items.length === 0 ? (
        <div className="glass-surface rounded-[22px] px-4 py-4 text-sm text-white/65">
          Không có gói nào đến hạn trong 7 ngày tới.
        </div>
      ) : (
        <div
          data-testid="upcoming-list"
          className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:-mx-5 sm:px-5 md:-mx-6 md:px-6"
        >
          {items.map((item) => (
            <button
              key={getSubscriptionCompositeKey(item)}
              type="button"
              onClick={() => onSelect(item)}
              aria-label={`Xem gói sắp gia hạn ${item.name}, ${formatCountdownLabel(item.daysLeft)}`}
              className="glass-surface spring-press flex min-w-[168px] max-w-[190px] shrink-0 snap-start flex-col justify-between rounded-[22px] p-3.5 text-left hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80"
            >
              <div className="flex items-start justify-between gap-2">
                <ServiceBadge
                  name={item.name}
                  accentColor={item.accentColor}
                  category={item.category}
                  presetKey={item.presetKey}
                  size="sm"
                />

                {item.isTrial ? (
                  <span className="glass-trial-warning inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-amber-200 whitespace-nowrap shrink-0">
                    <AlertTriangle size={11} className="shrink-0 text-amber-300" aria-hidden="true" />
                    Dùng thử
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-white/65 whitespace-nowrap shrink-0 tabular-nums">
                    {formatCountdownLabel(item.daysLeft)}
                  </span>
                )}
              </div>

              <div className="mt-3">
                <p className="truncate text-[14px] font-semibold text-white">{item.name}</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-white/85 tabular-nums">
                    {formatVnd(item.priceVnd)}
                  </span>
                  {item.isTrial && (
                    <span className="text-[11px] font-medium text-amber-300/95 tabular-nums whitespace-nowrap">
                      {formatCountdownLabel(item.daysLeft)}
                    </span>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
});
