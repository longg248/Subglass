import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  Loader2,
  Plus,
  RefreshCw,
  UserPlus,
  Users,
} from 'lucide-react';
import { AmbientBackground } from './components/AmbientBackground';
import { BottomNav } from './components/BottomNav';
import { HeroSpendCard } from './components/HeroSpendCard';
import { SignedOutConnect } from './components/SignedOutConnect';
import { SoundToggleButton } from './components/SoundToggleButton';
import { SubscriptionList } from './components/SubscriptionList';
import { ThemeToggleButton } from './components/ThemeToggleButton';
import { UpcomingStrip } from './components/UpcomingStrip';
import type { VietQrTarget } from './components/VietQrModal';
import { useGlassSpecularLight } from './hooks/useGlassSpecularLight';
import { useSpatialUiSounds } from './hooks/useSpatialUiSounds';
import {
  GmailAuthExpiredError,
  scanGmailSubscriptions,
} from './services/gmailScanner';
import {
  clearAccountAccessToken,
  getAccountAccessToken,
  getActiveTokenUids,
  googleSignIn,
  initAuth,
  logout,
} from './services/googleAuth';
import type {
  AccountFilterId,
  CategoryId,
  ConnectedGoogleAccount,
  GlassTheme,
  PaymentFilterId,
  SpendPeriod,
  Subscription,
  TabId,
} from './types/subscription';
import {
  aggregateAccountSubscriptions,
  formatShortAccountHandle,
  removeConnectedAccount,
  resolveSelectedAccountFilter,
  tagAccountSubscriptions,
  upsertConnectedAccount,
} from './utils/multiAccount';
import { mergeSyncedSubscriptions } from './utils/receiptParser';
import {
  clearUserAccountData,
  loadConnectedAccounts,
  loadDismissedGmailIds,
  loadGlassTheme,
  loadSoundEnabled,
  loadUserSubscriptions,
  saveConnectedAccounts,
  saveDismissedGmailIds,
  saveGlassTheme,
  saveSoundEnabled,
  saveUserSubscriptions,
  toggleGlassTheme,
} from './utils/storage';
import { playSpatialSound } from './utils/spatialSound';
import { calculateSpendSummary, getUpcomingSubscriptions } from './utils/subscriptionLogic';

const AnalyticsView = lazy(() =>
  import('./components/AnalyticsView').then((m) => ({ default: m.AnalyticsView })),
);
const SubscriptionSheet = lazy(() =>
  import('./components/SubscriptionSheet').then((m) => ({ default: m.SubscriptionSheet })),
);
const VietQrModal = lazy(() =>
  import('./components/VietQrModal').then((m) => ({ default: m.VietQrModal })),
);
const AccountManagerModal = lazy(() =>
  import('./components/AccountManagerModal').then((m) => ({ default: m.AccountManagerModal })),
);

function hydrateSubscriptionsMap(
  accounts: ConnectedGoogleAccount[],
): Record<string, Subscription[]> {
  const map: Record<string, Subscription[]> = {};
  for (const acc of accounts) {
    map[acc.uid] = tagAccountSubscriptions(loadUserSubscriptions(acc.uid), acc);
  }
  return map;
}

export default function App() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [connectedAccounts, setConnectedAccounts] = useState<ConnectedGoogleAccount[]>(() =>
    loadConnectedAccounts(),
  );
  const [selectedAccount, setSelectedAccount] = useState<AccountFilterId>('all');
  const [activeTokenUids, setActiveTokenUids] = useState<string[]>(() => getActiveTokenUids());

  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isAddingAccount, setIsAddingAccount] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [accountNotice, setAccountNotice] = useState<string | null>(null);
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  const [subscriptionsByAccount, setSubscriptionsByAccount] = useState<
    Record<string, Subscription[]>
  >({});
  const [syncingAccountUids, setSyncingAccountUids] = useState<string[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncSummaryText, setSyncSummaryText] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [spendPeriod, setSpendPeriod] = useState<SpendPeriod>('monthly');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [selectedPaymentFilter, setSelectedPaymentFilter] = useState<PaymentFilterId>('all');
  const [glassTheme, setGlassTheme] = useState<GlassTheme>(() => loadGlassTheme());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundEnabled());
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<Subscription | null>(null);
  const [vietQrTarget, setVietQrTarget] = useState<VietQrTarget | null>(null);

  useGlassSpecularLight();
  useSpatialUiSounds(soundEnabled);

  useEffect(() => {
    document.documentElement.dataset.theme = glassTheme;
    saveGlassTheme(glassTheme);
  }, [glassTheme]);

  useEffect(() => {
    saveSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  const handleToggleTheme = useCallback(() => {
    setGlassTheme((prev) => toggleGlassTheme(prev));
  }, []);

  const handleToggleSound = useCallback((clientX?: number) => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        playSpatialSound('pop', { clientX, positive: true }, true);
      }
      return next;
    });
  }, []);

  const isSyncingGmail = syncingAccountUids.length > 0;

  const syncSingleAccount = useCallback(
    async (
      account: ConnectedGoogleAccount,
      accessToken: string,
    ): Promise<{ activeCount: number; scannedEmailsCount: number; expired?: boolean; failed?: boolean }> => {
      setSyncingAccountUids((prev) =>
        prev.includes(account.uid) ? prev : [...prev, account.uid],
      );
      setSyncError(null);

      try {
        const result = await scanGmailSubscriptions(accessToken);
        const dismissedIds = loadDismissedGmailIds(account.uid);
        const taggedSynced = tagAccountSubscriptions(result.subscriptions, account);
        const activeDetected = taggedSynced.filter((s) => !dismissedIds.includes(s.id));

        setSubscriptionsByAccount((prev) => {
          const existing =
            prev[account.uid] && prev[account.uid].length > 0
              ? prev[account.uid]
              : tagAccountSubscriptions(loadUserSubscriptions(account.uid), account);
          const merged = tagAccountSubscriptions(
            mergeSyncedSubscriptions(existing, taggedSynced, dismissedIds),
            account,
          );
          saveUserSubscriptions(account.uid, merged);
          return { ...prev, [account.uid]: merged };
        });

        setConnectedAccounts((prev) => {
          const updated = upsertConnectedAccount(prev, {
            ...account,
            lastSyncedAt: new Date().toISOString(),
            lastScannedEmailsCount: result.scannedEmailsCount,
          });
          saveConnectedAccounts(updated);
          return updated;
        });

        return {
          activeCount: activeDetected.length,
          scannedEmailsCount: result.scannedEmailsCount,
        };
      } catch (err) {
        if (err instanceof GmailAuthExpiredError) {
          clearAccountAccessToken(account.uid);
          setActiveTokenUids(getActiveTokenUids());
          return { activeCount: 0, scannedEmailsCount: 0, expired: true };
        }
        return { activeCount: 0, scannedEmailsCount: 0, failed: true };
      } finally {
        setSyncingAccountUids((prev) => prev.filter((id) => id !== account.uid));
      }
    },
    [],
  );

  const registerSignedInUser = useCallback(
    (
      signedInAccount: ConnectedGoogleAccount,
      accessToken: string,
      options?: { showSingleSummary?: boolean },
    ) => {
      setConnectedAccounts((prev) => {
        const nextAccounts = upsertConnectedAccount(prev, signedInAccount);
        saveConnectedAccounts(nextAccounts);
        setSubscriptionsByAccount((prevMap) => {
          const hydrated = hydrateSubscriptionsMap(nextAccounts);
          return { ...hydrated, ...prevMap, [signedInAccount.uid]: hydrated[signedInAccount.uid] };
        });
        return nextAccounts;
      });

      setActiveTokenUids(getActiveTokenUids());
      setNeedsAuth(false);
      setIsCheckingAuth(false);

      void syncSingleAccount(signedInAccount, accessToken).then((res) => {
        if (res.expired) {
          setSyncError(
            `Phiên Gmail của ${signedInAccount.email} đã hết hạn. Hãy bấm kết nối lại.`,
          );
          return;
        }
        if (res.failed) {
          setSyncError(`Không thể đồng bộ hóa đơn Gmail của ${signedInAccount.email} lúc này.`);
          return;
        }
        if (options?.showSingleSummary !== false) {
          setSyncSummaryText(
            res.activeCount > 0
              ? `Đã đồng bộ ${res.activeCount} gói từ ${signedInAccount.email} (${res.scannedEmailsCount} email)`
              : `Đã quét ${res.scannedEmailsCount} email từ ${signedInAccount.email} — chưa thấy gói đang hoạt động`,
          );
        }
      });
    },
    [syncSingleAccount],
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        const account: ConnectedGoogleAccount = {
          uid: signedInUser.uid,
          email: signedInUser.email ?? 'Tài khoản Google',
          displayName: signedInUser.displayName,
          photoURL: signedInUser.photoURL,
        };
        registerSignedInUser(account, accessToken);
      },
      () => {
        setActiveTokenUids([]);
        setSubscriptionsByAccount({});
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      },
    );
    return unsubscribe;
  }, [registerSignedInUser]);

  const handleLogin = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const remembered = loadConnectedAccounts();
      const result = await googleSignIn({
        forceAccountSelect: remembered.length > 0,
      });
      const account: ConnectedGoogleAccount = {
        uid: result.user.uid,
        email: result.user.email ?? 'Tài khoản Google',
        displayName: result.user.displayName,
        photoURL: result.user.photoURL,
      };
      registerSignedInUser(account, result.accessToken);
    } catch {
      setAuthNotice(
        'Đăng nhập Google bị hủy hoặc cửa sổ bật lên bị chặn. Vui lòng cho phép pop-up và thử lại.',
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleAddAccount = async () => {
    setIsAddingAccount(true);
    setAccountNotice(null);
    try {
      const result = await googleSignIn({ forceAccountSelect: true });
      const account: ConnectedGoogleAccount = {
        uid: result.user.uid,
        email: result.user.email ?? 'Tài khoản Google',
        displayName: result.user.displayName,
        photoURL: result.user.photoURL,
      };
      registerSignedInUser(account, result.accessToken);
      setAccountModalOpen(false);
    } catch {
      setAccountNotice(
        'Không thể thêm tài khoản Google (cửa sổ bị đóng hoặc trình duyệt chặn pop-up). Vui lòng thử lại.',
      );
    } finally {
      setIsAddingAccount(false);
    }
  };

  const handleReconnectAccount = async (targetAccount: ConnectedGoogleAccount) => {
    setIsAddingAccount(true);
    setAccountNotice(null);
    try {
      const result = await googleSignIn({
        forceAccountSelect: true,
        loginHint: targetAccount.email,
      });
      const account: ConnectedGoogleAccount = {
        uid: result.user.uid,
        email: result.user.email ?? targetAccount.email,
        displayName: result.user.displayName ?? targetAccount.displayName,
        photoURL: result.user.photoURL ?? targetAccount.photoURL,
      };
      registerSignedInUser(account, result.accessToken);
    } catch {
      setAccountNotice(`Không thể kết nối lại ${targetAccount.email}. Vui lòng thử lại.`);
    } finally {
      setIsAddingAccount(false);
    }
  };

  const handleSyncSingleFromModal = (account: ConnectedGoogleAccount) => {
    const token = getAccountAccessToken(account.uid);
    if (!token) {
      void handleReconnectAccount(account);
      return;
    }
    void syncSingleAccount(account, token).then((res) => {
      if (res.expired) {
        setAccountNotice(`Phiên Gmail của ${account.email} đã hết hạn. Vui lòng bấm Kết nối lại.`);
      } else if (res.failed) {
        setAccountNotice(`Không thể đồng bộ ${account.email} lúc này.`);
      } else {
        setSyncSummaryText(
          res.activeCount > 0
            ? `Đã đồng bộ ${res.activeCount} gói từ ${account.email} (${res.scannedEmailsCount} email)`
            : `Đã quét ${res.scannedEmailsCount} email từ ${account.email}`,
        );
      }
    });
  };

  const handleManualSync = async () => {
    const targets =
      selectedAccount === 'all'
        ? connectedAccounts
        : connectedAccounts.filter((acc) => acc.uid === selectedAccount);

    const activeTargets = targets
      .map((acc) => ({ account: acc, token: getAccountAccessToken(acc.uid) }))
      .filter((entry): entry is { account: ConnectedGoogleAccount; token: string } =>
        Boolean(entry.token),
      );

    if (activeTargets.length === 0) {
      if (connectedAccounts.length > 0) {
        setAccountNotice('Các tài khoản cần kết nối lại phiên Google để quét email mới.');
        setAccountModalOpen(true);
      } else {
        setNeedsAuth(true);
        setAuthNotice('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại bằng Google.');
      }
      return;
    }

    const results = await Promise.all(
      activeTargets.map(({ account, token }) => syncSingleAccount(account, token)),
    );

    const totalDetected = results.reduce((sum, r) => sum + r.activeCount, 0);
    const totalScanned = results.reduce((sum, r) => sum + r.scannedEmailsCount, 0);
    const expiredCount = results.filter((r) => r.expired).length;
    const failedCount = results.filter((r) => r.failed).length;
    const unauthenticatedCount = targets.length - activeTargets.length;

    if (expiredCount === activeTargets.length) {
      setSyncError('Phiên Gmail đã hết hạn. Hãy mở Tài khoản Google để kết nối lại.');
      return;
    }

    if (failedCount === activeTargets.length) {
      setSyncError('Không thể đồng bộ hóa đơn từ Gmail lúc này.');
      return;
    }

    const needReconnectCount = expiredCount + unauthenticatedCount;
    const accountLabel =
      activeTargets.length > 1
        ? `${activeTargets.length} tài khoản Google`
        : activeTargets[0].account.email;
    const reconnectSuffix =
      needReconnectCount > 0 ? ` · ${needReconnectCount} tài khoản cần kết nối lại` : '';

    setSyncSummaryText(
      totalDetected > 0
        ? `Đã đồng bộ ${totalDetected} gói từ ${accountLabel} (${totalScanned} email)${reconnectSuffix}`
        : `Đã quét ${totalScanned} email từ ${accountLabel}${reconnectSuffix}`,
    );
  };

  const handleRemoveAccount = async (uid: string) => {
    clearAccountAccessToken(uid);
    clearUserAccountData(uid);
    setActiveTokenUids(getActiveTokenUids());

    const remaining = removeConnectedAccount(connectedAccounts, uid);
    saveConnectedAccounts(remaining);
    setConnectedAccounts(remaining);
    setSelectedAccount((prev) => resolveSelectedAccountFilter(remaining, prev));
    setSubscriptionsByAccount((prev) => {
      const next = { ...prev };
      delete next[uid];
      return next;
    });

    if (remaining.length === 0) {
      setAccountModalOpen(false);
      await logout();
      setSyncSummaryText(null);
      setSyncError(null);
      setNeedsAuth(true);
    }
  };

  const handleLogoutAll = async () => {
    setAccountModalOpen(false);
    await logout();
    setActiveTokenUids([]);
    setSubscriptionsByAccount({});
    setSyncSummaryText(null);
    setSyncError(null);
    setSelectedAccount('all');
    setNeedsAuth(true);
  };

  const subscriptions = useMemo(
    () =>
      aggregateAccountSubscriptions(connectedAccounts, subscriptionsByAccount, selectedAccount),
    [connectedAccounts, subscriptionsByAccount, selectedAccount],
  );

  const summary = useMemo(() => calculateSpendSummary(subscriptions), [subscriptions]);
  const upcomingItems = useMemo(
    () => getUpcomingSubscriptions(subscriptions, 7),
    [subscriptions],
  );

  const handleOpenAdd = useCallback(() => {
    setEditingSubscription(null);
    setSheetOpen(true);
  }, []);

  const handleOpenEdit = useCallback((sub: Subscription) => {
    setEditingSubscription(sub);
    setSheetOpen(true);
  }, []);

  const handleOpenVietQrFromSub = useCallback((sub: Subscription) => {
    setVietQrTarget({
      serviceName: sub.name,
      totalVnd: sub.priceVnd,
      sharedMembersCount: sub.sharedMembersCount ?? 2,
      category: sub.category,
      accentColor: sub.accentColor,
      presetKey: sub.presetKey,
    });
  }, []);

  const resolveOwnerAccount = (preferredUid?: string): ConnectedGoogleAccount | null => {
    if (preferredUid) {
      const found = connectedAccounts.find((acc) => acc.uid === preferredUid);
      if (found) return found;
    }
    if (selectedAccount !== 'all') {
      const filtered = connectedAccounts.find((acc) => acc.uid === selectedAccount);
      if (filtered) return filtered;
    }
    return connectedAccounts[0] ?? null;
  };

  const handleSaveSubscription = (saved: Subscription) => {
    const owner = resolveOwnerAccount(saved.accountUid);
    if (!owner) return;

    const taggedSaved: Subscription = {
      ...saved,
      accountUid: owner.uid,
      accountEmail: owner.email,
    };

    setSubscriptionsByAccount((prev) => {
      const currentList = prev[owner.uid] ?? [];
      const exists = currentList.some((item) => item.id === taggedSaved.id);
      const nextList = exists
        ? currentList.map((item) => (item.id === taggedSaved.id ? taggedSaved : item))
        : [taggedSaved, ...currentList];
      saveUserSubscriptions(owner.uid, nextList);
      return { ...prev, [owner.uid]: nextList };
    });
    playSpatialSound('pop', { positive: true });
  };

  const handleDeleteSubscription = (id: string, accountUid?: string) => {
    const owner = resolveOwnerAccount(accountUid);
    if (!owner) return;

    setSubscriptionsByAccount((prev) => {
      const currentList = prev[owner.uid] ?? [];
      const target = currentList.find((item) => item.id === id);
      if (target?.source === 'gmail') {
        const currentDismissed = loadDismissedGmailIds(owner.uid);
        if (!currentDismissed.includes(id)) {
          saveDismissedGmailIds(owner.uid, [...currentDismissed, id]);
        }
      }
      const nextList = currentList.filter((item) => item.id !== id);
      saveUserSubscriptions(owner.uid, nextList);
      return { ...prev, [owner.uid]: nextList };
    });
    playSpatialSound('close');
  };

  const activeAccountObj =
    selectedAccount === 'all'
      ? null
      : connectedAccounts.find((acc) => acc.uid === selectedAccount) ?? null;

  const headerAccountLabel =
    connectedAccounts.length > 1
      ? activeAccountObj
        ? activeAccountObj.email
        : `Tất cả · ${connectedAccounts.length} tài khoản`
      : connectedAccounts[0]?.email ?? 'SubGlass';

  if (isCheckingAuth) {
    return (
      <div className="relative flex min-h-dvh w-full items-center justify-center text-white">
        <AmbientBackground theme={glassTheme} />
        <div className="glass-surface relative z-10 flex items-center gap-3 rounded-full px-5 py-3 text-sm text-white/85">
          <Loader2 size={18} className="animate-spin text-indigo-300" aria-hidden="true" />
          <span>Đang kiểm tra tài khoản...</span>
        </div>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <div className="relative min-h-dvh w-full text-white md:py-6">
        <AmbientBackground theme={glassTheme} />
        <SignedOutConnect
          onSignIn={handleLogin}
          isSigningIn={isSigningIn}
          notice={authNotice}
          theme={glassTheme}
          onToggleTheme={handleToggleTheme}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          rememberedAccountsCount={connectedAccounts.length}
        />
      </div>
    );
  }

  const unauthenticatedCount = connectedAccounts.filter(
    (acc) => !activeTokenUids.includes(acc.uid),
  ).length;

  return (
    <div className="relative min-h-dvh w-full text-white md:py-6">
      <AmbientBackground theme={glassTheme} />

      {/* Centered mobile-first shell on desktop, full-screen on mobile */}
      <div className="app-shell-frame relative z-10 mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-4 pt-6 pb-28 sm:px-5 md:min-h-[calc(100dvh-3rem)] md:overflow-hidden md:rounded-[40px] md:px-6 md:pt-7 md:pb-28">
        {/* Compact non-sticky header with multi-account trigger, Sound & Dark/Light Glass toggle & Gmail sync */}
        <header className="mb-4 flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => {
                setAccountNotice(null);
                setAccountModalOpen(true);
              }}
              aria-label="Quản lý và chuyển đổi tài khoản Google"
              data-testid="header-account-switcher"
              className="group inline-flex max-w-full items-center gap-1 rounded-full py-0.5 text-left text-xs font-medium text-indigo-200/85 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80"
            >
              <span className="truncate">{headerAccountLabel}</span>
              <ChevronDown
                size={13}
                aria-hidden="true"
                className="shrink-0 opacity-75 transition-transform group-hover:translate-y-0.5"
              />
            </button>
            <h1 className="mt-0.5 text-[26px] leading-tight font-bold tracking-tight text-white">
              {activeTab === 'overview' ? 'Tổng quan' : 'Thống kê'}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 pt-1">
            <SoundToggleButton enabled={soundEnabled} onToggle={handleToggleSound} />
            <ThemeToggleButton theme={glassTheme} onToggle={handleToggleTheme} />

            <button
              type="button"
              onClick={() => void handleManualSync()}
              disabled={isSyncingGmail}
              aria-label="Đồng bộ hóa đơn từ Gmail"
              className="glass-surface spring-press inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-xs font-medium text-white/90 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 disabled:opacity-65"
            >
              <RefreshCw
                size={14}
                aria-hidden="true"
                className={isSyncingGmail ? 'animate-spin text-indigo-300' : 'text-indigo-200'}
              />
              <span>{isSyncingGmail ? 'Đang quét' : 'Đồng bộ'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAccountNotice(null);
                setAccountModalOpen(true);
              }}
              aria-label={`Quản lý tài khoản Google (${connectedAccounts.length} tài khoản)`}
              title="Thêm hoặc chuyển tài khoản Google"
              data-testid="account-manager-btn"
              className="glass-surface spring-press relative flex h-10 w-10 items-center justify-center rounded-full text-white/80 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80"
            >
              {connectedAccounts.length > 1 ? (
                <Users size={15} aria-hidden="true" />
              ) : (
                <UserPlus size={15} aria-hidden="true" />
              )}
              {connectedAccounts.length > 1 && (
                <span
                  data-keep-white="true"
                  className="absolute top-0.5 right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-indigo-500 px-1 text-[10px] font-bold text-white tabular-nums"
                >
                  {connectedAccounts.length}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Quick Multi-Account Filter Bar (visible when 2+ Google accounts are connected) */}
        {connectedAccounts.length > 1 && (
          <div
            role="tablist"
            aria-label="Lọc theo tài khoản Google"
            data-testid="account-filter-bar"
            className="no-scrollbar -mx-4 mb-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5 sm:-mx-5 sm:px-5 md:-mx-6 md:px-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedAccount === 'all'}
              onClick={() => setSelectedAccount('all')}
              className={`min-h-[34px] shrink-0 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 ${
                selectedAccount === 'all'
                  ? 'border-indigo-300/50 bg-indigo-500/30 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)]'
                  : 'border-white/12 bg-white/[0.04] text-white/65 hover:bg-white/10 hover:text-white'
              }`}
            >
              Tất cả ({connectedAccounts.length})
            </button>

            {connectedAccounts.map((acc) => {
              const isSelected = selectedAccount === acc.uid;
              const isActive = activeTokenUids.includes(acc.uid);
              return (
                <button
                  key={acc.uid}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedAccount(acc.uid)}
                  className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 ${
                    isSelected
                      ? 'border-white/35 bg-white/18 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)]'
                      : 'border-white/12 bg-white/[0.04] text-white/65 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${
                      isActive ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                  <span>{formatShortAccountHandle(acc.email)}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => void handleAddAccount()}
              disabled={isAddingAccount}
              aria-label="Thêm tài khoản Google khác"
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full border border-dashed border-white/25 bg-white/[0.04] px-3 text-xs font-medium text-indigo-200 whitespace-nowrap transition-colors hover:border-indigo-300/50 hover:bg-indigo-500/15 disabled:opacity-60"
            >
              <Plus size={12} aria-hidden="true" />
              <span>Thêm TK</span>
            </button>
          </div>
        )}

        {/* Sync feedback or inline reconnect prompt */}
        {syncError && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-400/35 bg-rose-500/15 px-4 py-3 text-xs text-rose-100"
          >
            <div className="flex items-center gap-2">
              <AlertCircle size={15} aria-hidden="true" className="shrink-0 text-rose-300" />
              <span>{syncError}</span>
            </div>
            <button
              type="button"
              onClick={() => void handleManualSync()}
              className="shrink-0 rounded-full border border-rose-300/40 bg-rose-500/30 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-500/45"
            >
              Thử lại
            </button>
          </div>
        )}

        {!syncError && unauthenticatedCount > 0 && connectedAccounts.length > 1 && (
          <div className="mb-4 flex items-center justify-between gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/12 px-3.5 py-2.5 text-xs text-amber-200">
            <span>
              {unauthenticatedCount} tài khoản đã liên kết cần kết nối lại để quét Gmail mới nhất
            </span>
            <button
              type="button"
              onClick={() => {
                setAccountNotice(null);
                setAccountModalOpen(true);
              }}
              className="shrink-0 rounded-full border border-amber-300/40 bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/30"
            >
              Kết nối
            </button>
          </div>
        )}

        {!syncError && syncSummaryText && !isSyncingGmail && (
          <p className="mb-4 text-xs text-white/55">{syncSummaryText}</p>
        )}

        {/* Active Screen */}
        <main className="flex-1">
          {isSyncingGmail && subscriptions.length === 0 ? (
            <div aria-busy="true" className="space-y-4">
              <div className="glass-hero rounded-[28px] p-6">
                <div className="flex items-center gap-2.5 text-sm font-medium text-indigo-200">
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                  <span>Đang quét hóa đơn đăng ký từ Gmail...</span>
                </div>
                <div className="mt-5 h-10 w-44 animate-pulse rounded-xl bg-white/10" />
                <div className="mt-3 h-4 w-56 animate-pulse rounded-lg bg-white/8" />
              </div>

              <div className="space-y-2.5">
                {[0, 1, 2].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="glass-surface flex h-[72px] items-center gap-3.5 rounded-[22px] px-4"
                  >
                    <div className="h-11 w-11 animate-pulse rounded-[14px] bg-white/10" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-32 animate-pulse rounded bg-white/10" />
                      <div className="h-3 w-24 animate-pulse rounded bg-white/8" />
                    </div>
                    <div className="h-4 w-16 animate-pulse rounded bg-white/10" />
                  </div>
                ))}
              </div>
            </div>
          ) : activeTab === 'overview' ? (
            <div key="overview" className="animate-screen-in">
              <HeroSpendCard
                period={spendPeriod}
                onPeriodChange={setSpendPeriod}
                monthlyTotalVnd={summary.monthlyTotalVnd}
                yearlyTotalVnd={summary.yearlyTotalVnd}
                totalCount={summary.totalCount}
                trialCount={summary.trialCount}
              />

              <UpcomingStrip items={upcomingItems} onSelect={handleOpenEdit} />

              <SubscriptionList
                subscriptions={subscriptions}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                selectedPaymentFilter={selectedPaymentFilter}
                onSelectPaymentFilter={setSelectedPaymentFilter}
                onSelectSubscription={handleOpenEdit}
                onOpenVietQr={handleOpenVietQrFromSub}
                onOpenAdd={handleOpenAdd}
                onSyncGmail={() => void handleManualSync()}
                isSyncingGmail={isSyncingGmail}
                showAccountBadge={connectedAccounts.length > 1 && selectedAccount === 'all'}
              />
            </div>
          ) : (
            <div key="analytics" className="animate-screen-in">
              <Suspense
                fallback={
                  <div className="glass-surface flex h-48 items-center justify-center rounded-[28px] text-sm text-white/65">
                    <Loader2 size={18} className="mr-2 animate-spin text-indigo-300" aria-hidden="true" />
                    <span>Đang tải thống kê...</span>
                  </div>
                }
              >
                <AnalyticsView
                  subscriptions={subscriptions}
                  onSelectSubscription={handleOpenEdit}
                />
              </Suspense>
            </div>
          )}
        </main>
      </div>

      {/* Floating Liquid Glass Bottom Navigation & + Action */}
      <BottomNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenAdd={handleOpenAdd}
      />

      {/* Lazy-loaded Modals & Bottom Sheets — fetched only when opened */}
      {sheetOpen && (
        <Suspense fallback={null}>
          <SubscriptionSheet
            open={sheetOpen}
            editingSubscription={editingSubscription}
            isSyncingGmail={isSyncingGmail}
            onSyncGmail={() => void handleManualSync()}
            onOpenVietQr={(target) => setVietQrTarget(target)}
            onClose={() => setSheetOpen(false)}
            onSave={handleSaveSubscription}
            onDelete={handleDeleteSubscription}
          />
        </Suspense>
      )}

      {vietQrTarget && (
        <Suspense fallback={null}>
          <VietQrModal target={vietQrTarget} onClose={() => setVietQrTarget(null)} />
        </Suspense>
      )}

      {accountModalOpen && (
        <Suspense fallback={null}>
          <AccountManagerModal
            open={accountModalOpen}
            accounts={connectedAccounts}
            selectedAccount={selectedAccount}
            subscriptionsByAccount={subscriptionsByAccount}
            activeTokenUids={activeTokenUids}
            syncingAccountUids={syncingAccountUids}
            isAddingAccount={isAddingAccount}
            accountNotice={accountNotice}
            onSelectAccount={setSelectedAccount}
            onAddAccount={() => void handleAddAccount()}
            onSyncAccount={handleSyncSingleFromModal}
            onReconnectAccount={(acc) => void handleReconnectAccount(acc)}
            onRemoveAccount={(uid) => void handleRemoveAccount(uid)}
            onLogoutAll={() => void handleLogoutAll()}
            onClose={() => setAccountModalOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
