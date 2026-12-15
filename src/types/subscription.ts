export type CategoryId = 'entertainment' | 'work_ai' | 'storage' | 'health';

export type BillingCycle = 'monthly' | 'yearly';

export type CurrencyCode = 'VND' | 'USD';

export type TabId = 'overview' | 'analytics';

export type SpendPeriod = 'monthly' | 'yearly';

export type GlassTheme = 'dark' | 'light';

export type PaymentMethodType = 'momo' | 'bank_card' | 'other';

export type PaymentFilterId = 'all' | 'gmail_momo' | 'gmail_bank_card';

export type AccountFilterId = 'all' | string;

export interface ConnectedGoogleAccount {
  uid: string;
  email: string;
  displayName?: string | null;
  photoURL?: string | null;
  lastSyncedAt?: string | null;
  lastScannedEmailsCount?: number;
}

export interface Subscription {
  id: string;
  name: string;
  /** Original entered price in `currency` */
  price: number;
  currency: CurrencyCode;
  /** Canonical price in VND (rounded integer) */
  priceVnd: number;
  billingCycle: BillingCycle;
  /** ISO date string YYYY-MM-DD */
  nextBillingDate: string;
  category: CategoryId;
  isTrial: boolean;
  /** Hex accent color for service icon glow */
  accentColor: string;
  /** Optional preset key for custom vector mark */
  presetKey?: string;
  /** Whether detected automatically from Gmail or added manually */
  source?: 'gmail' | 'manual';
  /** Original email subject when synced from Gmail */
  sourceNote?: string;
  /** Detected payment method from Gmail receipt */
  paymentMethod?: PaymentMethodType;
  /** Human-readable payment label (e.g. "Ví MoMo", "Visa •••• 4242") */
  paymentMethodLabel?: string;
  /** Whether the subscription auto-renews */
  autoRenew?: boolean;
  /** Number of members sharing this subscription (1 = personal, >= 2 = Family Plan split) */
  sharedMembersCount?: number;
  /** Owning Google account UID when multiple Google accounts are connected */
  accountUid?: string;
  /** Owning Google account email for multi-account display */
  accountEmail?: string;
}

export interface VietnamBankOption {
  bin: string;
  code: string;
  shortName: string;
  name: string;
}

export interface VietQrBankProfile {
  bankBin: string;
  accountNumber: string;
  accountName: string;
}

export interface SubscriptionFormInput {
  name: string;
  price: string;
  currency: CurrencyCode;
  billingCycle: BillingCycle;
  nextBillingDate: string;
  category: CategoryId;
  isTrial: boolean;
  sharedMembersCount: number;
  accentColor?: string;
  presetKey?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: {
    name?: string;
    price?: string;
    nextBillingDate?: string;
  };
}

export interface ServicePreset {
  key: string;
  name: string;
  defaultPrice: number;
  defaultCurrency: CurrencyCode;
  billingCycle: BillingCycle;
  category: CategoryId;
  accentColor: string;
  shortLabel: string;
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  color: string;
  glowColor: string;
}

export interface CategoryBreakdownItem {
  category: CategoryId;
  label: string;
  color: string;
  glowColor: string;
  monthlyVnd: number;
  yearlyVnd: number;
  percentage: number;
  count: number;
}

export interface SavingsInsight {
  annualSwitchSavingsVnd: number;
  eligibleMonthlyCount: number;
  upcomingTrialCount: number;
  topCategoryLabel: string | null;
  topCategoryShare: number;
}
