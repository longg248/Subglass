import { memo, useMemo } from 'react';
import { AlertTriangle, ChevronRight, CreditCard, Mail, QrCode, Wallet } from 'lucide-react';
import { CATEGORIES, CATEGORY_LIST } from '../data/presets';
import type { CategoryId, PaymentFilterId, Subscription } from '../types/subscription';
import {
  formatShortAccountHandle,
  getSubscriptionCompositeKey,
} from '../utils/multiAccount';
import { filterSubscriptionsByPaymentTab } from '../utils/receiptParser';
import {
  formatBillingCycle,
  formatCountdownLabel,
  formatVnd,
  getDaysUntilRenewal,
} from '../utils/subscriptionLogic';
import { calculatePerPersonShare, normalizeSharedMembersCount } from '../utils/vietQr';
import { ServiceBadge } from './ServiceBadge';

interface SubscriptionListProps {
  subscriptions: Subscription[];
  selectedCategory: CategoryId | 'all';
  onSelectCategory: (category: CategoryId | 'all') => void;
  selectedPaymentFilter: PaymentFilterId;
  onSelectPaymentFilter: (filter: PaymentFilterId) => void;
  onSelectSubscription: (sub: Subscription) => void;
  onOpenVietQr?: (sub: Subscription) => void;
  onOpenAdd: () => void;
  onSyncGmail?: () => void;
  isSyncingGmail?: boolean;
  showAccountBadge?: boolean;
}

export const SubscriptionList = memo(function SubscriptionList({
  subscriptions,
  selectedCategory,
  onSelectCategory,
  selectedPaymentFilter,
  onSelectPaymentFilter,
  onSelectSubscription,
  onOpenVietQr,
  onOpenAdd,
  onSyncGmail,
  isSyncingGmail = false,
  showAccountBadge = false,
}: SubscriptionListProps) {
  const { momoCount, bankCardCount, sorted } = useMemo(() => {
    const momo = filterSubscriptionsByPaymentTab(subscriptions, 'gmail_momo').length;
    const bankCard = filterSubscriptionsByPaymentTab(subscriptions, 'gmail_bank_card').length;
    const paymentFiltered = filterSubscriptionsByPaymentTab(subscriptions, selectedPaymentFilter);
    const categoryFiltered =
      selectedCategory === 'all'
        ? paymentFiltered
        : paymentFiltered.filter((sub) => sub.category === selectedCategory);
    const nextSorted = [...categoryFiltered].sort(
      (a, b) => getDaysUntilRenewal(a.nextBillingDate) - getDaysUntilRenewal(b.nextBillingDate),
    );
    return { momoCount: momo, bankCardCount: bankCard, sorted: nextSorted };
  }, [subscriptions, selectedPaymentFilter, selectedCategory]);

  const hasActiveFilter = selectedCategory !== 'all' || selectedPaymentFilter !== 'all';

  const getEmptyTitle = () => {
    if (subscriptions.length === 0) {
      return 'Chưa tìm thấy hóa đơn gói đăng ký nào trong Gmail';
    }
    if (selectedPaymentFilter === 'gmail_momo') {
      return 'Không có gói tự động gia hạn qua Ví MoMo từ Gmail';
    }
    if (selectedPaymentFilter === 'gmail_bank_card') {
      return 'Không có gói tự động gia hạn qua thẻ ngân hàng từ Gmail';
    }
    return 'Chưa có gói nào trong danh mục này';
  };

  const getEmptySubtitle = () => {
    if (subscriptions.length === 0) {
      return 'Bạn có thể quét lại hộp thư hoặc chọn nhanh một dịch vụ để theo dõi.';
    }
    if (selectedPaymentFilter !== 'all') {
      return 'Chuyển sang Tất cả hoặc quét lại Gmail để cập nhật phương thức thanh toán mới nhất.';
    }
    return 'Chọn danh mục khác hoặc thêm mới một gói đăng ký.';
  };

  return (
    <section aria-labelledby="all-subs-heading" className="mt-7">
      <div className="mb-3 flex items-baseline justify-between gap-2 px-0.5">
        <h2 id="all-subs-heading" className="text-[15px] font-semibold tracking-tight text-white">
          Danh sách gói
        </h2>
        <span className="text-xs text-white/55 tabular-nums">{sorted.length} gói</span>
      </div>

      {/* Quick Auto-Renew Payment Tabs (Gmail: Ví MoMo / Thẻ ngân hàng) */}
      <div
        role="tablist"
        aria-label="Lọc nhanh gói tự động gia hạn từ Gmail theo phương thức thanh toán"
        data-testid="payment-filter-tabs"
        className="glass-surface mb-3 grid grid-cols-3 gap-1 rounded-2xl p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedPaymentFilter === 'all'}
          onClick={() => onSelectPaymentFilter('all')}
          className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-medium whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 ${
            selectedPaymentFilter === 'all'
              ? 'border border-white/30 border-t-white/60 bg-white/18 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)]'
              : 'border border-transparent text-white/60 hover:text-white'
          }`}
        >
          <span>Tất cả</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={selectedPaymentFilter === 'gmail_momo'}
          onClick={() => onSelectPaymentFilter('gmail_momo')}
          className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-medium whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/80 ${
            selectedPaymentFilter === 'gmail_momo'
              ? 'border border-pink-300/45 border-t-pink-200/70 bg-pink-500/24 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)]'
              : 'border border-transparent text-white/60 hover:text-white'
          }`}
        >
          <Wallet
            size={13}
            aria-hidden="true"
            className={selectedPaymentFilter === 'gmail_momo' ? 'text-pink-200' : 'text-pink-300/70'}
          />
          <span>Ví MoMo</span>
          {momoCount > 0 && (
            <span className="text-[11px] text-pink-200/90 tabular-nums">{momoCount}</span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={selectedPaymentFilter === 'gmail_bank_card'}
          onClick={() => onSelectPaymentFilter('gmail_bank_card')}
          className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-medium whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/80 ${
            selectedPaymentFilter === 'gmail_bank_card'
              ? 'border border-sky-300/45 border-t-sky-200/70 bg-sky-500/24 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)]'
              : 'border border-transparent text-white/60 hover:text-white'
          }`}
        >
          <CreditCard
            size={13}
            aria-hidden="true"
            className={
              selectedPaymentFilter === 'gmail_bank_card' ? 'text-sky-200' : 'text-sky-300/70'
            }
          />
          <span>Thẻ NH</span>
          {bankCardCount > 0 && (
            <span className="text-[11px] text-sky-200/90 tabular-nums">{bankCardCount}</span>
          )}
        </button>
      </div>

      {selectedPaymentFilter !== 'all' && (
        <p className="mb-2.5 px-0.5 text-[11.5px] text-white/55">
          {selectedPaymentFilter === 'gmail_momo'
            ? 'Đang lọc gói tự động gia hạn qua Ví MoMo từ Gmail'
            : 'Đang lọc gói tự động gia hạn qua thẻ ngân hàng từ Gmail'}
        </p>
      )}

      {/* Interactive Category Filter Controls */}
      <div
        role="group"
        aria-label="Lọc theo danh mục"
        className="no-scrollbar -mx-4 mb-3.5 flex gap-2 overflow-x-auto px-4 pb-0.5 sm:-mx-5 sm:px-5 md:-mx-6 md:px-6"
      >
        <button
          type="button"
          aria-pressed={selectedCategory === 'all'}
          onClick={() => onSelectCategory('all')}
          className={`min-h-[38px] rounded-full border px-3.5 text-xs font-medium whitespace-nowrap shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 ${
            selectedCategory === 'all'
              ? 'border-white/35 border-t-white/60 bg-white/18 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)]'
              : 'border-white/10 bg-white/[0.04] text-white/65 hover:bg-white/[0.08] hover:text-white'
          }`}
        >
          Tất cả
        </button>

        {CATEGORY_LIST.map((cat) => {
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelectCategory(cat.id)}
              className={`min-h-[38px] rounded-full border px-3.5 text-xs font-medium whitespace-nowrap shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 ${
                isActive
                  ? 'border-white/35 border-t-white/60 bg-white/18 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)]'
                  : 'border-white/10 bg-white/[0.04] text-white/65 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {sorted.length === 0 ? (
        <div className="glass-surface flex flex-col items-center rounded-[24px] px-5 py-8 text-center">
          <p className="text-sm font-medium text-white/85">{getEmptyTitle()}</p>
          <p className="mt-1 text-xs leading-relaxed text-white/55">{getEmptySubtitle()}</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('all');
                  onSelectPaymentFilter('all');
                }}
                className="min-h-[40px] rounded-full border border-white/20 bg-white/10 px-4 text-xs font-medium text-white transition-colors hover:bg-white/16"
              >
                Xem tất cả
              </button>
            )}
            {(subscriptions.length === 0 || selectedPaymentFilter !== 'all') && onSyncGmail && (
              <button
                type="button"
                disabled={isSyncingGmail}
                onClick={onSyncGmail}
                className="min-h-[40px] rounded-full border border-white/20 bg-white/10 px-4 text-xs font-medium text-white transition-colors hover:bg-white/16 disabled:opacity-60"
              >
                {isSyncingGmail ? 'Đang quét...' : 'Quét lại Gmail'}
              </button>
            )}
            <button
              type="button"
              data-sound="pop"
              onClick={onOpenAdd}
              className="min-h-[40px] rounded-full border border-indigo-300/40 bg-indigo-500/35 px-4 text-xs font-medium text-white transition-colors hover:bg-indigo-500/50"
            >
              Thêm gói mới
            </button>
          </div>
        </div>
      ) : (
        <div data-testid="subscription-list" className="flex flex-col gap-2.5">
          {sorted.map((sub) => {
            const daysLeft = getDaysUntilRenewal(sub.nextBillingDate);
            const categoryLabel = CATEGORIES[sub.category].label;
            const countdownClass =
              daysLeft < 0
                ? 'text-rose-300'
                : daysLeft <= 3
                  ? 'text-amber-300'
                  : 'text-white/55';

            const paymentAccentClass =
              sub.paymentMethod === 'momo'
                ? 'text-pink-200/90'
                : sub.paymentMethod === 'bank_card'
                  ? 'text-sky-200/90'
                  : 'text-indigo-200/80';

            const sourceOrPaymentLabel =
              sub.paymentMethodLabel ?? (sub.source === 'gmail' ? 'Gmail' : null);
            const membersCount = normalizeSharedMembersCount(sub.sharedMembersCount);
            const isSharedGroup = membersCount > 1;
            const perPersonVnd = isSharedGroup
              ? calculatePerPersonShare(sub.priceVnd, membersCount)
              : null;

            const accountHandle =
              showAccountBadge && sub.accountEmail
                ? formatShortAccountHandle(sub.accountEmail)
                : '';

            return (
              <div
                key={getSubscriptionCompositeKey(sub)}
                className="glass-surface sub-row-optimize group flex min-h-[72px] w-full items-center rounded-[22px] transition-colors hover:border-white/25"
              >
                <button
                  type="button"
                  onClick={() => onSelectSubscription(sub)}
                  aria-label={`Chỉnh sửa gói ${sub.name}, ${formatVnd(sub.priceVnd)}, ${formatCountdownLabel(daysLeft)}`}
                  className="spring-press flex min-w-0 flex-1 items-center gap-3 rounded-[22px] px-3.5 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 sm:gap-3.5 sm:px-4"
                >
                  <ServiceBadge
                    name={sub.name}
                    accentColor={sub.accentColor}
                    category={sub.category}
                    presetKey={sub.presetKey}
                    size="md"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-white">{sub.name}</p>

                    {/* Clean unboxed metadata + trial/group share indicator on second row */}
                    <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11.5px] text-white/60 sm:text-xs">
                      {sub.isTrial && (
                        <span className="glass-trial-warning inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold text-amber-200 whitespace-nowrap shrink-0">
                          <AlertTriangle size={10} aria-hidden="true" className="text-amber-300" />
                          Dùng thử
                        </span>
                      )}
                      <span className="whitespace-nowrap">{categoryLabel}</span>
                      <span aria-hidden="true" className="text-white/30">
                        ·
                      </span>
                      <span className="whitespace-nowrap shrink-0">
                        {formatBillingCycle(sub.billingCycle)}
                      </span>
                      {sourceOrPaymentLabel && (
                        <>
                          <span aria-hidden="true" className="text-white/30">
                            ·
                          </span>
                          <span className={`whitespace-nowrap ${paymentAccentClass}`}>
                            {sourceOrPaymentLabel}
                          </span>
                        </>
                      )}
                      {isSharedGroup && perPersonVnd !== null && (
                        <>
                          <span aria-hidden="true" className="text-white/30">
                            ·
                          </span>
                          <span className="whitespace-nowrap font-medium text-emerald-300 tabular-nums">
                            Nhóm {membersCount} · {formatVnd(perPersonVnd)}/ng
                          </span>
                        </>
                      )}
                      {accountHandle && (
                        <>
                          <span aria-hidden="true" className="text-white/30">
                            ·
                          </span>
                          <span
                            title={sub.accountEmail}
                            className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-indigo-200/85"
                          >
                            <Mail size={10} aria-hidden="true" className="shrink-0" />
                            {accountHandle}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <div className="text-right">
                      <p className="text-[14.5px] font-semibold text-white tabular-nums sm:text-[15px]">
                        {formatVnd(sub.priceVnd)}
                      </p>
                      <p
                        className={`mt-0.5 text-[11.5px] font-medium tabular-nums sm:text-xs ${countdownClass}`}
                      >
                        {formatCountdownLabel(daysLeft)}
                      </p>
                    </div>
                    {!isSharedGroup && (
                      <ChevronRight
                        size={15}
                        aria-hidden="true"
                        className="text-white/30 transition-transform group-hover:translate-x-0.5 group-hover:text-white/60"
                      />
                    )}
                  </div>
                </button>

                {isSharedGroup && sub.priceVnd > 0 && onOpenVietQr && (
                  <button
                    type="button"
                    data-sound="pop"
                    onClick={() => onOpenVietQr(sub)}
                    aria-label={`Tạo mã VietQR chia tiền gói ${sub.name}`}
                    title="Tạo mã VietQR chia tiền"
                    className="spring-press mr-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-300/35 bg-emerald-500/18 text-emerald-200 transition-colors hover:bg-emerald-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/80"
                  >
                    <QrCode size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
});
