import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Layers,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AccountFilterId,
  ConnectedGoogleAccount,
  Subscription,
} from '../types/subscription';
import { getAccountInitial } from '../utils/multiAccount';

interface AccountManagerModalProps {
  open: boolean;
  accounts: ConnectedGoogleAccount[];
  selectedAccount: AccountFilterId;
  subscriptionsByAccount: Record<string, Subscription[]>;
  activeTokenUids: string[];
  syncingAccountUids: string[];
  isAddingAccount: boolean;
  accountNotice: string | null;
  onSelectAccount: (accountId: AccountFilterId) => void;
  onAddAccount: () => void;
  onSyncAccount: (account: ConnectedGoogleAccount) => void;
  onReconnectAccount: (account: ConnectedGoogleAccount) => void;
  onRemoveAccount: (uid: string) => void;
  onLogoutAll: () => void;
  onClose: () => void;
}

const AVATAR_GRADIENTS = [
  'from-indigo-500 to-sky-500',
  'from-violet-500 to-fuchsia-500',
  'from-emerald-500 to-teal-500',
  'from-amber-500 to-orange-500',
  'from-rose-500 to-pink-500',
];

function formatRelativeSyncTime(iso?: string | null): string | null {
  if (!iso) return null;
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return null;
  const diffMin = Math.max(0, Math.round((Date.now() - parsed) / 60000));
  if (diffMin < 1) return 'Vừa quét xong';
  if (diffMin < 60) return `Quét ${diffMin} phút trước`;
  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 24) return `Quét ${diffHours} giờ trước`;
  return `Quét ${Math.round(diffHours / 24)} ngày trước`;
}

export function AccountManagerModal({
  open,
  accounts,
  selectedAccount,
  subscriptionsByAccount,
  activeTokenUids,
  syncingAccountUids,
  isAddingAccount,
  accountNotice,
  onSelectAccount,
  onAddAccount,
  onSyncAccount,
  onReconnectAccount,
  onRemoveAccount,
  onLogoutAll,
  onClose,
}: AccountManagerModalProps) {
  const [confirmRemoveUid, setConfirmRemoveUid] = useState<string | null>(null);
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmRemoveUid(null);
      setConfirmLogoutAll(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeTokenSet = new Set(activeTokenUids);
  const syncingSet = new Set(syncingAccountUids);
  const totalPlansCount = accounts.reduce(
    (sum, acc) => sum + (subscriptionsByAccount[acc.uid]?.length ?? 0),
    0,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-manager-title"
      data-testid="account-manager-modal"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="animate-backdrop-in fixed inset-0 bg-black/65 backdrop-blur-md"
      />

      {/* Frosted Liquid Glass Sheet */}
      <div className="glass-sheet animate-sheet-in relative z-10 flex max-h-[88dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-[32px] sm:rounded-[32px]">
        {/* Drag Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <span aria-hidden="true" className="h-1.5 w-11 rounded-full bg-white/25" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 pt-2 pb-4">
          <div className="min-w-0">
            <h2
              id="account-manager-title"
              className="text-[17px] font-semibold tracking-tight text-white"
            >
              Tài khoản Google
            </h2>
            <p className="mt-0.5 text-xs text-white/60">
              Đăng nhập nhiều Gmail để tự động quét và gộp tất cả gói đăng ký
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng quản lý tài khoản"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/8 text-white/75 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {accountNotice && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100"
            >
              <AlertCircle size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-rose-300" />
              <span>{accountNotice}</span>
            </div>
          )}

          {/* Merged "All Accounts" Option when 2+ Google accounts exist */}
          {accounts.length > 1 && (
            <button
              type="button"
              onClick={() => {
                onSelectAccount('all');
                onClose();
              }}
              aria-pressed={selectedAccount === 'all'}
              className={`glass-surface spring-press flex w-full items-center justify-between gap-3 rounded-2xl p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 ${
                selectedAccount === 'all'
                  ? 'border-indigo-300/50 bg-indigo-500/15'
                  : 'hover:border-white/25'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  data-keep-white="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-md"
                >
                  <Layers size={18} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    Tất cả tài khoản ({accounts.length})
                  </p>
                  <p className="mt-0.5 text-xs text-white/60 tabular-nums">
                    Gộp toàn bộ · {totalPlansCount} gói đang theo dõi
                  </p>
                </div>
              </div>
              {selectedAccount === 'all' && (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/35 text-indigo-200">
                  <Check size={14} aria-hidden="true" />
                </span>
              )}
            </button>
          )}

          {/* Connected Accounts List */}
          <div className="space-y-2.5" data-testid="connected-accounts-list">
            {accounts.map((account, idx) => {
              const isSelected = selectedAccount === account.uid;
              const hasActiveSession = activeTokenSet.has(account.uid);
              const isSyncing = syncingSet.has(account.uid);
              const planCount = subscriptionsByAccount[account.uid]?.length ?? 0;
              const syncLabel = formatRelativeSyncTime(account.lastSyncedAt);
              const gradient = AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length];
              const isConfirmingRemove = confirmRemoveUid === account.uid;

              return (
                <div
                  key={account.uid}
                  className={`glass-surface rounded-2xl p-3.5 transition-colors ${
                    isSelected ? 'border-indigo-300/50 bg-indigo-500/12' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {/* Select Account Button */}
                    <button
                      type="button"
                      onClick={() => {
                        if (accounts.length > 1) {
                          onSelectAccount(isSelected ? 'all' : account.uid);
                          onClose();
                        }
                      }}
                      aria-label={`Xem gói đăng ký của ${account.email}`}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-none"
                    >
                      {account.photoURL ? (
                        <img
                          src={account.photoURL}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-10 w-10 shrink-0 rounded-full border border-white/25 object-cover"
                        />
                      ) : (
                        <div
                          data-keep-white="true"
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${gradient} text-sm font-bold text-white shadow-sm`}
                        >
                          {getAccountInitial(account)}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">
                          {account.email}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] text-white/60">
                          <span className="tabular-nums">{planCount} gói</span>
                          <span aria-hidden="true" className="text-white/30">
                            ·
                          </span>
                          {isSyncing ? (
                            <span className="font-medium text-indigo-200">Đang quét Gmail...</span>
                          ) : hasActiveSession ? (
                            <span className="font-medium text-emerald-300">
                              {syncLabel ?? 'Đang kết nối'}
                            </span>
                          ) : (
                            <span className="font-medium text-amber-300">Cần kết nối lại</span>
                          )}
                        </div>
                      </div>
                    </button>

                    {/* Per-Account Actions */}
                    <div className="flex shrink-0 items-center gap-1.5">
                      {hasActiveSession ? (
                        <button
                          type="button"
                          disabled={isSyncing}
                          onClick={() => onSyncAccount(account)}
                          aria-label={`Quét lại Gmail cho ${account.email}`}
                          title="Quét lại Gmail"
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/8 text-white/80 transition-colors hover:bg-white/16 hover:text-white disabled:opacity-50"
                        >
                          <RefreshCw
                            size={14}
                            aria-hidden="true"
                            className={isSyncing ? 'animate-spin' : ''}
                          />
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isAddingAccount}
                          onClick={() => onReconnectAccount(account)}
                          aria-label={`Kết nối lại ${account.email}`}
                          className="min-h-[36px] rounded-full border border-amber-300/40 bg-amber-500/20 px-3 text-[11.5px] font-semibold text-amber-200 transition-colors hover:bg-amber-500/30 disabled:opacity-60"
                        >
                          Kết nối lại
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          setConfirmRemoveUid(isConfirmingRemove ? null : account.uid)
                        }
                        aria-label={`Gỡ tài khoản ${account.email}`}
                        title="Gỡ tài khoản"
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/55 transition-colors hover:border-rose-400/35 hover:bg-rose-500/15 hover:text-rose-200"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Inline Remove Confirmation */}
                  {isConfirmingRemove && (
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                      <span className="text-[11.5px] text-rose-200">
                        Gỡ {account.email} khỏi danh sách?
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveUid(null)}
                          className="min-h-[34px] rounded-full border border-white/15 bg-white/8 px-3 text-[11.5px] font-medium text-white hover:bg-white/16"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          data-keep-white="true"
                          onClick={() => {
                            setConfirmRemoveUid(null);
                            onRemoveAccount(account.uid);
                          }}
                          className="min-h-[34px] rounded-full border border-rose-400/50 bg-rose-500/85 px-3 text-[11.5px] font-semibold text-white hover:bg-rose-500"
                        >
                          Xác nhận gỡ
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer: Add Another Google Account + Logout All */}
        <div className="space-y-2.5 border-t border-white/10 bg-black/25 px-5 py-4">
          <button
            type="button"
            disabled={isAddingAccount}
            onClick={onAddAccount}
            data-keep-white="true"
            data-testid="add-google-account-btn"
            className="glass-fab spring-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isAddingAccount ? (
              <>
                <Loader2 size={17} aria-hidden="true" className="animate-spin" />
                <span>Đang mở cửa sổ chọn Google...</span>
              </>
            ) : (
              <>
                <Plus size={17} aria-hidden="true" />
                <span>Thêm tài khoản Google khác</span>
              </>
            )}
          </button>

          {confirmLogoutAll ? (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs text-rose-200">
                Đăng xuất tất cả {accounts.length} tài khoản?
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmLogoutAll(false)}
                  className="min-h-[36px] rounded-full border border-white/15 bg-white/8 px-3.5 text-xs font-medium text-white hover:bg-white/15"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  data-keep-white="true"
                  onClick={() => {
                    setConfirmLogoutAll(false);
                    onLogoutAll();
                  }}
                  className="min-h-[36px] rounded-full border border-rose-400/50 bg-rose-500/85 px-3.5 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  Đăng xuất tất cả
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (accounts.length > 1) {
                  setConfirmLogoutAll(true);
                } else {
                  onLogoutAll();
                }
              }}
              className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl text-xs font-medium text-white/65 transition-colors hover:bg-white/8 hover:text-rose-200"
            >
              <LogOut size={14} aria-hidden="true" />
              <span>
                {accounts.length > 1 ? 'Đăng xuất tất cả tài khoản' : 'Đăng xuất tài khoản'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
