import { CATEGORIES, CATEGORY_LIST } from '../data/presets';
import type {
  BillingCycle,
  CategoryBreakdownItem,
  CurrencyCode,
  SavingsInsight,
  Subscription,
  SubscriptionFormInput,
  ValidationResult,
} from '../types/subscription';

export const USD_TO_VND_RATE = 25400;

/**
 * Convert a raw numeric price in VND or USD into canonical rounded VND.
 */
export function convertToVnd(amount: number, currency: CurrencyCode): number {
  if (!Number.isFinite(amount) || amount < 0) {
    return 0;
  }
  return currency === 'USD' ? Math.round(amount * USD_TO_VND_RATE) : Math.round(amount);
}

/**
 * Monthly normalized spend in VND.
 * Yearly subscriptions are amortized by 12 months.
 */
export function getMonthlyVnd(sub: Pick<Subscription, 'priceVnd' | 'billingCycle'>): number {
  if (sub.billingCycle === 'yearly') {
    return Math.round(sub.priceVnd / 12);
  }
  return Math.round(sub.priceVnd);
}

/**
 * Annualized spend in VND.
 */
export function getYearlyVnd(sub: Pick<Subscription, 'priceVnd' | 'billingCycle'>): number {
  if (sub.billingCycle === 'yearly') {
    return Math.round(sub.priceVnd);
  }
  return Math.round(sub.priceVnd * 12);
}

/**
 * Format integer VND with Vietnamese dot thousands separator and ₫ suffix (e.g., 260.000₫).
 */
export function formatVnd(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  const formatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${rounded < 0 ? '-' : ''}${formatted}₫`;
}

/**
 * Format an ISO YYYY-MM-DD date string from a Date object in local calendar terms.
 */
export function toIsoDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Add days to a Date safely in local calendar terms and return YYYY-MM-DD.
 */
export function addDaysToIso(baseDate: Date, days: number): string {
  const copy = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  copy.setDate(copy.getDate() + days);
  return toIsoDateString(copy);
}

/**
 * Parse a YYYY-MM-DD date string into a local midnight Date.
 */
function parseLocalIsoDate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day);
  if (d.getFullYear() !== year || d.getMonth() !== month || d.getDate() !== day) {
    return null;
  }
  return d;
}

/**
 * Calculate whole calendar days remaining until nextBillingDate (can be 0 or negative if overdue).
 */
export function getDaysUntilRenewal(nextBillingDate: string, now: Date = new Date()): number {
  const target = parseLocalIsoDate(nextBillingDate);
  if (!target) return 0;
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((target.getTime() - todayMidnight.getTime()) / msPerDay);
}

/**
 * Format Vietnamese countdown label for renewal day.
 */
export function formatCountdownLabel(days: number): string {
  if (days === 0) return 'Hôm nay';
  if (days === 1) return 'Ngày mai';
  if (days < 0) return `Quá hạn ${Math.abs(days)} ngày`;
  return `Còn ${days} ngày`;
}

/**
 * Format YYYY-MM-DD as dd/MM/yyyy for Vietnamese UI.
 */
export function formatDisplayDate(iso: string): string {
  const parsed = parseLocalIsoDate(iso);
  if (!parsed) return iso;
  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${parsed.getFullYear()}`;
}

/**
 * Format billing cycle label in Vietnamese.
 */
export function formatBillingCycle(cycle: BillingCycle): string {
  return cycle === 'monthly' ? 'Hàng tháng' : 'Hàng năm';
}

/**
 * Return subscriptions due within [0..windowDays] sorted soonest first, trials prioritized on ties.
 */
export function getUpcomingSubscriptions(
  subscriptions: Subscription[],
  windowDays = 7,
  now: Date = new Date(),
): Array<Subscription & { daysLeft: number }> {
  return subscriptions
    .map((sub) => ({
      ...sub,
      daysLeft: getDaysUntilRenewal(sub.nextBillingDate, now),
    }))
    .filter((item) => item.daysLeft >= 0 && item.daysLeft <= windowDays)
    .sort((a, b) => {
      if (a.daysLeft !== b.daysLeft) return a.daysLeft - b.daysLeft;
      if (a.isTrial !== b.isTrial) return a.isTrial ? -1 : 1;
      return b.priceVnd - a.priceVnd;
    });
}

/**
 * Calculate aggregate totals across all subscriptions.
 */
export function calculateSpendSummary(subscriptions: Subscription[]) {
  const monthlyTotalVnd = subscriptions.reduce((sum, sub) => sum + getMonthlyVnd(sub), 0);
  const yearlyTotalVnd = subscriptions.reduce((sum, sub) => sum + getYearlyVnd(sub), 0);
  const trialCount = subscriptions.filter((sub) => sub.isTrial).length;
  return {
    monthlyTotalVnd,
    yearlyTotalVnd,
    totalCount: subscriptions.length,
    trialCount,
  };
}

/**
 * Compute spending breakdown by category (normalized to monthly VND), sorted descending by spend.
 */
export function calculateCategoryBreakdown(subscriptions: Subscription[]): CategoryBreakdownItem[] {
  const totalMonthly = subscriptions.reduce((sum, sub) => sum + getMonthlyVnd(sub), 0);

  return CATEGORY_LIST.map((meta) => {
    const matching = subscriptions.filter((s) => s.category === meta.id);
    const monthlyVnd = matching.reduce((sum, s) => sum + getMonthlyVnd(s), 0);
    const yearlyVnd = matching.reduce((sum, s) => sum + getYearlyVnd(s), 0);
    const percentage = totalMonthly > 0 ? Math.round((monthlyVnd / totalMonthly) * 1000) / 10 : 0;
    return {
      category: meta.id,
      label: meta.label,
      color: meta.color,
      glowColor: meta.glowColor,
      monthlyVnd,
      yearlyVnd,
      percentage,
      count: matching.length,
    };
  }).sort((a, b) => b.monthlyVnd - a.monthlyVnd);
}

/**
 * Identify the single subscription with the highest monthly VND spend.
 */
export function getMostExpensiveSubscription(subscriptions: Subscription[]): Subscription | null {
  const paid = subscriptions.filter((sub) => getMonthlyVnd(sub) > 0);
  if (paid.length === 0) return null;
  return paid.reduce((max, current) =>
    getMonthlyVnd(current) > getMonthlyVnd(max) ? current : max,
  );
}

/**
 * Estimate realistic annual savings (switching paid monthly subscriptions to annual plans ~16% discount)
 * plus count of active trials to review before auto-renewal.
 */
export function calculatePotentialSavings(subscriptions: Subscription[]): SavingsInsight {
  const paidMonthly = subscriptions.filter(
    (sub) => sub.billingCycle === 'monthly' && !sub.isTrial && sub.priceVnd > 0,
  );
  // Typical 2 months free when switching from monthly to annual (~16.67% saving)
  const annualSwitchSavingsVnd = paidMonthly.reduce(
    (sum, sub) => sum + Math.round(sub.priceVnd * 12 * 0.16),
    0,
  );
  const upcomingTrialCount = subscriptions.filter((sub) => sub.isTrial).length;
  const breakdown = calculateCategoryBreakdown(subscriptions);
  const top = breakdown.find((item) => item.monthlyVnd > 0);

  return {
    annualSwitchSavingsVnd,
    eligibleMonthlyCount: paidMonthly.length,
    upcomingTrialCount,
    topCategoryLabel: top ? top.label : null,
    topCategoryShare: top ? top.percentage : 0,
  };
}

/**
 * Validate subscription form fields without silently falling back on missing/invalid inputs.
 */
export function validateSubscriptionInput(input: SubscriptionFormInput): ValidationResult {
  const errors: ValidationResult['errors'] = {};

  if (!input.name.trim()) {
    errors.name = 'Vui lòng nhập tên dịch vụ';
  }

  const trimmedPrice = input.price.trim();
  const numericPrice = Number(trimmedPrice.replace(/,/g, '.'));
  if (trimmedPrice === '' || !Number.isFinite(numericPrice)) {
    errors.price = 'Vui lòng nhập giá tiền hợp lệ';
  } else if (numericPrice < 0) {
    errors.price = 'Giá tiền không thể âm';
  } else if (!input.isTrial && numericPrice === 0) {
    errors.price = 'Nhập giá lớn hơn 0 hoặc bật chế độ Dùng thử';
  }

  if (!parseLocalIsoDate(input.nextBillingDate)) {
    errors.nextBillingDate = 'Vui lòng chọn ngày gia hạn hợp lệ';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Generate the 5 realistic Vietnamese seed subscriptions with dynamic dates relative to today.
 */
export function createInitialSubscriptions(now: Date = new Date()): Subscription[] {
  return [
    {
      id: 'sub-chatgpt',
      name: 'ChatGPT Plus',
      price: 20,
      currency: 'USD',
      priceVnd: convertToVnd(20, 'USD'), // 508.000₫
      billingCycle: 'monthly',
      nextBillingDate: addDaysToIso(now, 6),
      category: 'work_ai',
      isTrial: false,
      accentColor: '#10A37F',
      presetKey: 'chatgpt',
    },
    {
      id: 'sub-netflix',
      name: 'Netflix',
      price: 260000,
      currency: 'VND',
      priceVnd: 260000,
      billingCycle: 'monthly',
      nextBillingDate: addDaysToIso(now, 12),
      category: 'entertainment',
      isTrial: false,
      accentColor: '#E50914',
      presetKey: 'netflix',
    },
    {
      id: 'sub-spotify',
      name: 'Spotify Family',
      price: 89000,
      currency: 'VND',
      priceVnd: 89000,
      billingCycle: 'monthly',
      nextBillingDate: addDaysToIso(now, 4),
      category: 'entertainment',
      isTrial: false,
      accentColor: '#1DB954',
      presetKey: 'spotify',
    },
    {
      id: 'sub-icloud',
      name: 'iCloud+ 200GB',
      price: 79000,
      currency: 'VND',
      priceVnd: 79000,
      billingCycle: 'monthly',
      nextBillingDate: addDaysToIso(now, 18),
      category: 'storage',
      isTrial: false,
      accentColor: '#38BDF8',
      presetKey: 'icloud',
    },
    {
      id: 'sub-youtube',
      name: 'YouTube Premium',
      price: 0,
      currency: 'VND',
      priceVnd: 0,
      billingCycle: 'monthly',
      nextBillingDate: addDaysToIso(now, 2),
      category: 'entertainment',
      isTrial: true,
      accentColor: '#FF2D55',
      presetKey: 'youtube',
    },
  ];
}

export function getCategoryAccent(category: Subscription['category']): string {
  return CATEGORIES[category].color;
}
