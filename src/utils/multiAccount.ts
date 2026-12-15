import type {
  AccountFilterId,
  ConnectedGoogleAccount,
  Subscription,
} from '../types/subscription';

/**
 * Insert or update a connected Google account profile, deduplicating by UID or case-insensitive email.
 */
export function upsertConnectedAccount(
  accounts: ConnectedGoogleAccount[],
  next: ConnectedGoogleAccount,
): ConnectedGoogleAccount[] {
  const normalizedEmail = next.email.trim().toLowerCase();
  const existingIdx = accounts.findIndex(
    (acc) => acc.uid === next.uid || acc.email.trim().toLowerCase() === normalizedEmail,
  );

  if (existingIdx === -1) {
    return [...accounts, { ...next, email: next.email.trim() }];
  }

  const prev = accounts[existingIdx];
  const merged: ConnectedGoogleAccount = {
    ...prev,
    ...next,
    email: next.email.trim() || prev.email,
    displayName: next.displayName ?? prev.displayName ?? null,
    photoURL: next.photoURL ?? prev.photoURL ?? null,
    lastSyncedAt: next.lastSyncedAt !== undefined ? next.lastSyncedAt : prev.lastSyncedAt ?? null,
    lastScannedEmailsCount:
      next.lastScannedEmailsCount !== undefined
        ? next.lastScannedEmailsCount
        : prev.lastScannedEmailsCount,
  };

  return accounts.map((acc, idx) => (idx === existingIdx ? merged : acc));
}

/**
 * Remove a connected Google account by UID.
 */
export function removeConnectedAccount(
  accounts: ConnectedGoogleAccount[],
  uid: string,
): ConnectedGoogleAccount[] {
  return accounts.filter((acc) => acc.uid !== uid);
}

/**
 * Tag subscriptions with their owning Google account metadata so multi-account
 * aggregation preserves origin without losing per-account IDs.
 */
export function tagAccountSubscriptions(
  subscriptions: Subscription[],
  account: Pick<ConnectedGoogleAccount, 'uid' | 'email'>,
): Subscription[] {
  return subscriptions.map((sub) => ({
    ...sub,
    accountUid: account.uid,
    accountEmail: account.email,
  }));
}

/**
 * Build a stable, globally unique key for a subscription across multiple Google accounts.
 */
export function getSubscriptionCompositeKey(sub: Pick<Subscription, 'id' | 'accountUid'>): string {
  return sub.accountUid ? `${sub.accountUid}::${sub.id}` : sub.id;
}

/**
 * Aggregate subscriptions across all connected accounts or filter to a single Google account.
 * Two accounts holding the same service (e.g. both have Google One) remain distinct.
 */
export function aggregateAccountSubscriptions(
  accounts: ConnectedGoogleAccount[],
  subscriptionsByAccount: Record<string, Subscription[]>,
  selectedAccount: AccountFilterId,
): Subscription[] {
  const targetAccounts =
    selectedAccount === 'all'
      ? accounts
      : accounts.filter((acc) => acc.uid === selectedAccount);

  const combined: Subscription[] = [];
  for (const account of targetAccounts) {
    const rawList = subscriptionsByAccount[account.uid] ?? [];
    for (const sub of rawList) {
      combined.push({
        ...sub,
        accountUid: sub.accountUid ?? account.uid,
        accountEmail: sub.accountEmail ?? account.email,
      });
    }
  }

  return combined;
}

/**
 * Ensure the active account filter remains valid after accounts are added or removed.
 */
export function resolveSelectedAccountFilter(
  accounts: ConnectedGoogleAccount[],
  currentFilter: AccountFilterId,
): AccountFilterId {
  if (accounts.length <= 1) return 'all';
  if (currentFilter === 'all') return 'all';
  return accounts.some((acc) => acc.uid === currentFilter) ? currentFilter : 'all';
}

/**
 * Format an email into a compact readable handle for multi-account subscription badges.
 */
export function formatShortAccountHandle(email?: string | null): string {
  if (!email) return '';
  const localPart = email.split('@')[0]?.trim() || email.trim();
  if (localPart.length <= 18) return localPart;
  return `${localPart.slice(0, 15)}…`;
}

/**
 * Extract uppercase avatar initials from a Google account's display name or email.
 */
export function getAccountInitial(account: Pick<ConnectedGoogleAccount, 'displayName' | 'email'>): string {
  const source = (account.displayName?.trim() || account.email.trim()).replace(/[^a-zA-Z0-9\u00C0-\u1EF9]/g, '');
  return (source.charAt(0) || 'G').toUpperCase();
}
