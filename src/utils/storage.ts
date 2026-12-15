import type {
  ConnectedGoogleAccount,
  GlassTheme,
  Subscription,
  VietQrBankProfile,
} from '../types/subscription';

const STORAGE_PREFIX = 'subglass_user_subs_v4_';
const DISMISSED_PREFIX = 'subglass_dismissed_v4_';
const CONNECTED_ACCOUNTS_KEY = 'subglass_connected_accounts_v1';
const VIETQR_PROFILE_KEY = 'subglass_vietqr_profile_v1';
const GLASS_THEME_KEY = 'subglass_glass_theme_v1';
const SOUND_ENABLED_KEY = 'subglass_sound_enabled_v1';

function getUserStorageKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId}`;
}

function getDismissedKey(userId: string): string {
  return `${DISMISSED_PREFIX}${userId}`;
}

function isValidSubscription(item: unknown): item is Subscription {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.price === 'number' &&
    (candidate.currency === 'VND' || candidate.currency === 'USD') &&
    typeof candidate.priceVnd === 'number' &&
    (candidate.billingCycle === 'monthly' || candidate.billingCycle === 'yearly') &&
    typeof candidate.nextBillingDate === 'string' &&
    (candidate.category === 'entertainment' ||
      candidate.category === 'work_ai' ||
      candidate.category === 'storage' ||
      candidate.category === 'health') &&
    typeof candidate.isTrial === 'boolean' &&
    typeof candidate.accentColor === 'string'
  );
}

function isValidConnectedAccount(item: unknown): item is ConnectedGoogleAccount {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.uid === 'string' &&
    candidate.uid.length > 0 &&
    typeof candidate.email === 'string' &&
    candidate.email.length > 0
  );
}

export function loadConnectedAccounts(): ConnectedGoogleAccount[] {
  try {
    const raw = window.localStorage.getItem(CONNECTED_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidConnectedAccount);
  } catch {
    return [];
  }
}

export function saveConnectedAccounts(accounts: ConnectedGoogleAccount[]): void {
  try {
    // Store only public profile metadata (uid, email, displayName, photoURL, sync timestamp) — never OAuth tokens
    const sanitized: ConnectedGoogleAccount[] = accounts.map((acc) => ({
      uid: acc.uid,
      email: acc.email,
      displayName: acc.displayName ?? null,
      photoURL: acc.photoURL ?? null,
      lastSyncedAt: acc.lastSyncedAt ?? null,
      lastScannedEmailsCount: acc.lastScannedEmailsCount,
    }));
    window.localStorage.setItem(CONNECTED_ACCOUNTS_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function clearUserAccountData(userId: string): void {
  try {
    window.localStorage.removeItem(getUserStorageKey(userId));
    window.localStorage.removeItem(getDismissedKey(userId));
  } catch {
    // Ignore storage errors
  }
}

export function loadUserSubscriptions(userId: string): Subscription[] {
  try {
    const raw = window.localStorage.getItem(getUserStorageKey(userId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidSubscription);
  } catch {
    return [];
  }
}

export function saveUserSubscriptions(userId: string, subscriptions: Subscription[]): void {
  try {
    window.localStorage.setItem(getUserStorageKey(userId), JSON.stringify(subscriptions));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function loadDismissedGmailIds(userId: string): string[] {
  try {
    const raw = window.localStorage.getItem(getDismissedKey(userId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

export function saveDismissedGmailIds(userId: string, ids: string[]): void {
  try {
    window.localStorage.setItem(getDismissedKey(userId), JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadVietQrProfile(): VietQrBankProfile {
  try {
    const raw = window.localStorage.getItem(VIETQR_PROFILE_KEY);
    if (!raw) {
      return { bankBin: '970436', accountNumber: '', accountName: '' };
    }
    const parsed = JSON.parse(raw) as Partial<VietQrBankProfile>;
    return {
      bankBin: typeof parsed.bankBin === 'string' && parsed.bankBin ? parsed.bankBin : '970436',
      accountNumber: typeof parsed.accountNumber === 'string' ? parsed.accountNumber : '',
      accountName: typeof parsed.accountName === 'string' ? parsed.accountName : '',
    };
  } catch {
    return { bankBin: '970436', accountNumber: '', accountName: '' };
  }
}

export function saveVietQrProfile(profile: VietQrBankProfile): void {
  try {
    window.localStorage.setItem(VIETQR_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadGlassTheme(): GlassTheme {
  try {
    const raw = window.localStorage.getItem(GLASS_THEME_KEY);
    return raw === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveGlassTheme(theme: GlassTheme): void {
  try {
    window.localStorage.setItem(GLASS_THEME_KEY, theme);
  } catch {
    // Ignore storage quota errors
  }
}

export function toggleGlassTheme(current: GlassTheme): GlassTheme {
  return current === 'dark' ? 'light' : 'dark';
}

export function loadSoundEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(SOUND_ENABLED_KEY);
    if (raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(SOUND_ENABLED_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
}
