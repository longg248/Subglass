import { useDeferredValue, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { CATEGORY_LIST, SERVICE_PRESETS } from '../data/presets';
import type {
  BillingCycle,
  CategoryId,
  CurrencyCode,
  ServicePreset,
  Subscription,
  SubscriptionFormInput,
} from '../types/subscription';
import { filterServicePresets, resolveBrandKey } from '../utils/brandMatch';
import {
  USD_TO_VND_RATE,
  addDaysToIso,
  convertToVnd,
  formatBillingCycle,
  formatDisplayDate,
  formatVnd,
  getCategoryAccent,
  validateSubscriptionInput,
} from '../utils/subscriptionLogic';
import {
  MAX_SHARED_MEMBERS,
  calculatePerPersonShare,
  normalizeSharedMembersCount,
} from '../utils/vietQr';
import { ServiceBadge } from './ServiceBadge';
import type { VietQrTarget } from './VietQrModal';

interface SubscriptionSheetProps {
  open: boolean;
  editingSubscription: Subscription | null;
  isSyncingGmail: boolean;
  onSyncGmail: () => void;
  onOpenVietQr: (target: VietQrTarget) => void;
  onClose: () => void;
  onSave: (subscription: Subscription) => void;
  onDelete: (id: string, accountUid?: string) => void;
}

function createInitialFormState(editing: Subscription | null): SubscriptionFormInput {
  if (editing) {
    return {
      name: editing.name,
      price: String(editing.price),
      currency: editing.currency,
      billingCycle: editing.billingCycle,
      nextBillingDate: editing.nextBillingDate,
      category: editing.category,
      isTrial: editing.isTrial,
      sharedMembersCount: normalizeSharedMembersCount(editing.sharedMembersCount),
      accentColor: editing.accentColor,
      presetKey: editing.presetKey,
    };
  }
  return {
    name: '',
    price: '',
    currency: 'VND',
    billingCycle: 'monthly',
    nextBillingDate: addDaysToIso(new Date(), 30),
    category: 'entertainment',
    isTrial: false,
    sharedMembersCount: 1,
    accentColor: getCategoryAccent('entertainment'),
    presetKey: undefined,
  };
}

export function SubscriptionSheet({
  open,
  editingSubscription,
  isSyncingGmail,
  onSyncGmail,
  onOpenVietQr,
  onClose,
  onSave,
  onDelete,
}: SubscriptionSheetProps) {
  const [form, setForm] = useState<SubscriptionFormInput>(() =>
    createInitialFormState(editingSubscription),
  );
  const [errors, setErrors] = useState<{
    name?: string;
    price?: string;
    nextBillingDate?: string;
  }>({});
  const [showAdvancedBilling, setShowAdvancedBilling] = useState(Boolean(editingSubscription));
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [presetQuery, setPresetQuery] = useState('');
  const [showAllPresets, setShowAllPresets] = useState(false);
  const deferredPresetQuery = useDeferredValue(presetQuery);

  const filteredPresets = useMemo(
    () => filterServicePresets(SERVICE_PRESETS, deferredPresetQuery),
    [deferredPresetQuery],
  );
  const visiblePresets = useMemo(() => {
    if (deferredPresetQuery.trim() !== '' || showAllPresets) {
      return filteredPresets;
    }
    return filteredPresets.slice(0, 8);
  }, [deferredPresetQuery, filteredPresets, showAllPresets]);

  const detectedBrandKey = useMemo(
    () => resolveBrandKey(form.name, form.presetKey),
    [form.name, form.presetKey],
  );

  useEffect(() => {
    if (open) {
      setForm(createInitialFormState(editingSubscription));
      setErrors({});
      setShowAdvancedBilling(Boolean(editingSubscription));
      setConfirmingDelete(false);
      setPresetQuery('');
      setShowAllPresets(false);
    }
  }, [open, editingSubscription]);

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

  const numericPrice = Number(form.price.trim().replace(/,/g, '.'));
  const liveConvertedVnd =
    form.price.trim() !== '' && Number.isFinite(numericPrice) && numericPrice >= 0
      ? convertToVnd(numericPrice, form.currency)
      : null;

  const handleApplyPreset = (preset: ServicePreset) => {
    setForm((prev) => ({
      ...prev,
      name: preset.name,
      price: prev.isTrial ? '0' : String(preset.defaultPrice),
      currency: preset.defaultCurrency,
      billingCycle: preset.billingCycle,
      category: preset.category,
      accentColor: preset.accentColor,
      presetKey: preset.key,
    }));
    setErrors({});
  };

  const handleToggleTrial = () => {
    setForm((prev) => {
      const nextTrial = !prev.isTrial;
      return {
        ...prev,
        isTrial: nextTrial,
        price: nextTrial && prev.price.trim() === '' ? '0' : prev.price,
      };
    });
    setErrors((prev) => ({ ...prev, price: undefined }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const result = validateSubscriptionInput(form);
    if (!result.valid) {
      setErrors(result.errors);
      if (result.errors.price || result.errors.nextBillingDate) {
        setShowAdvancedBilling(true);
      }
      return;
    }

    const parsedPrice = Number(form.price.trim().replace(/,/g, '.'));
    const priceVnd = convertToVnd(parsedPrice, form.currency);

    const saved: Subscription = {
      id: editingSubscription?.id ?? `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: form.name.trim(),
      price: parsedPrice,
      currency: form.currency,
      priceVnd,
      billingCycle: form.billingCycle,
      nextBillingDate: form.nextBillingDate,
      category: form.category,
      isTrial: form.isTrial,
      accentColor: form.accentColor ?? getCategoryAccent(form.category),
      presetKey: form.presetKey,
      source: editingSubscription?.source ?? 'manual',
      sourceNote: editingSubscription?.sourceNote,
      paymentMethod: editingSubscription?.paymentMethod,
      paymentMethodLabel: editingSubscription?.paymentMethodLabel,
      autoRenew: editingSubscription?.autoRenew,
      sharedMembersCount: normalizeSharedMembersCount(form.sharedMembersCount),
      accountUid: editingSubscription?.accountUid,
      accountEmail: editingSubscription?.accountEmail,
    };

    onSave(saved);
    onClose();
  };

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-title"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="animate-backdrop-in fixed inset-0 bg-black/65 backdrop-blur-md"
      />

      {/* Frosted Liquid Glass Sheet */}
      <div className="glass-sheet animate-sheet-in relative z-10 flex max-h-[90dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-[32px] sm:rounded-[32px]">
        {/* Drag Handle Affordance */}
        <div className="flex justify-center pt-3 pb-1">
          <span aria-hidden="true" className="h-1.5 w-11 rounded-full bg-white/25" />
        </div>

        {/* Sheet Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 pt-2 pb-4">
          <h2 id="sheet-title" className="text-[17px] font-semibold tracking-tight text-white">
            {editingSubscription ? 'Chỉnh sửa gói đăng ký' : 'Thêm hoặc đồng bộ gói'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/8 text-white/75 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          id="subscription-form"
          onSubmit={handleSubmit}
          noValidate
          className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-4"
        >
          {/* Primary Auto-Sync from Gmail CTA (Add Mode) */}
          {!editingSubscription && (
            <button
              type="button"
              disabled={isSyncingGmail}
              onClick={() => {
                onClose();
                onSyncGmail();
              }}
              className="glass-hero spring-press flex w-full items-center justify-between gap-3 rounded-2xl p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 disabled:opacity-70"
            >
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-white">
                  Quét tự động từ tài khoản Gmail
                </p>
                <p className="mt-0.5 text-xs text-white/65">
                  Tự lấy tên gói, giá tiền và ngày gia hạn từ hóa đơn email
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-indigo-300/45 bg-indigo-500/35 text-white">
                <RefreshCw
                  size={17}
                  aria-hidden="true"
                  className={isSyncingGmail ? 'animate-spin' : ''}
                />
              </span>
            </button>
          )}

          {/* Gmail source note when editing a synced item */}
          {editingSubscription?.source === 'gmail' && editingSubscription.sourceNote && (
            <div className="space-y-1 rounded-2xl border border-indigo-300/20 bg-indigo-500/10 px-3.5 py-2.5 text-xs text-indigo-100/90">
              <p>
                Đồng bộ từ Gmail:{' '}
                <span className="text-white/75">{editingSubscription.sourceNote}</span>
              </p>
              {(editingSubscription.paymentMethodLabel || editingSubscription.autoRenew !== false) && (
                <p className="text-[11px] text-white/70">
                  {editingSubscription.autoRenew !== false ? 'Tự động gia hạn' : 'Không tự động gia hạn'}
                  {editingSubscription.paymentMethodLabel
                    ? ` · Thanh toán qua ${editingSubscription.paymentMethodLabel}`
                    : ''}
                </p>
              )}
            </div>
          )}

          {/* Quick-pick Presets with Instant Brand Search (44+ VN & Global brands) */}
          {!editingSubscription && (
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-white/65">
                  Chọn nhanh dịch vụ ({SERVICE_PRESETS.length} thương hiệu)
                </p>
                {presetQuery.trim() === '' && (
                  <button
                    type="button"
                    onClick={() => setShowAllPresets((prev) => !prev)}
                    className="text-[11.5px] font-medium text-indigo-200 transition-colors hover:text-white"
                  >
                    {showAllPresets ? 'Thu gọn' : `Xem tất cả (${SERVICE_PRESETS.length})`}
                  </button>
                )}
              </div>

              <div className="relative mb-2.5">
                <Search
                  size={14}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-white/45"
                />
                <input
                  type="search"
                  value={presetQuery}
                  onChange={(e) => setPresetQuery(e.target.value)}
                  aria-label="Tìm nhanh tên thương hiệu dịch vụ"
                  placeholder="Tìm nhanh: FPT Play, CapCut, Canva, Cursor, Grab..."
                  className="glass-input h-10 w-full rounded-xl pr-3 pl-9 text-xs text-white placeholder:text-white/40"
                />
              </div>

              {visiblePresets.length === 0 ? (
                <p className="py-1.5 text-xs text-white/50">
                  Không thấy mẫu trùng khớp — bạn có thể nhập trực tiếp tên dịch vụ bên dưới.
                </p>
              ) : (
                <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pr-0.5">
                  {visiblePresets.map((preset) => {
                    const active = form.presetKey === preset.key;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => handleApplyPreset(preset)}
                        className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-full border pl-1.5 pr-2.5 text-xs font-medium whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 ${
                          active
                            ? 'border-indigo-300/60 bg-indigo-500/30 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)]'
                            : 'border-white/12 bg-white/[0.05] text-white/80 hover:border-white/25 hover:bg-white/[0.1]'
                        }`}
                      >
                        <ServiceBadge
                          name={preset.name}
                          accentColor={preset.accentColor}
                          category={preset.category}
                          presetKey={preset.key}
                          size="xs"
                        />
                        {preset.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Service Name with Live Brand Badge Auto-Match */}
          <div>
            <label
              htmlFor="sub-name"
              className="mb-1.5 block text-xs font-medium text-white/75"
            >
              Tên dịch vụ
            </label>
            <div className="relative flex items-center">
              {detectedBrandKey && (
                <span className="pointer-events-none absolute left-3 z-10 flex items-center">
                  <ServiceBadge
                    name={form.name || detectedBrandKey}
                    accentColor={form.accentColor ?? getCategoryAccent(form.category)}
                    category={form.category}
                    presetKey={detectedBrandKey}
                    size="xs"
                  />
                </span>
              )}
              <input
                id="sub-name"
                type="text"
                value={form.name}
                onChange={(e) => {
                  const nextName = e.target.value;
                  const matchedKey = resolveBrandKey(nextName);
                  const matchedPreset = matchedKey
                    ? SERVICE_PRESETS.find((p) => p.key === matchedKey)
                    : undefined;
                  setForm((prev) => ({
                    ...prev,
                    name: nextName,
                    presetKey: matchedPreset?.key,
                    category: matchedPreset ? matchedPreset.category : prev.category,
                    accentColor: matchedPreset ? matchedPreset.accentColor : prev.accentColor,
                  }));
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="Ví dụ: Netflix, FPT Play, CapCut Pro, Cursor..."
                className={`glass-input h-12 w-full rounded-2xl pr-4 text-[15px] text-white placeholder:text-white/35 ${
                  detectedBrandKey ? 'pl-10' : 'pl-4'
                }`}
              />
            </div>
            {errors.name && (
              <p role="alert" className="mt-1.5 text-xs text-rose-300">
                {errors.name}
              </p>
            )}
          </div>

          {/* Collapsible Price & Renewal Date (hidden by default on quick-add since auto-filled) */}
          {!editingSubscription && (
            <button
              type="button"
              aria-expanded={showAdvancedBilling}
              onClick={() => setShowAdvancedBilling((prev) => !prev)}
              className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-2xl border border-white/12 bg-white/[0.045] px-4 py-2.5 text-left transition-colors hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-white/85">
                  Tùy chỉnh giá & ngày gia hạn (không bắt buộc)
                </p>
                <p className="mt-0.5 truncate text-[11px] text-white/55 tabular-nums">
                  {liveConvertedVnd !== null
                    ? `${formatVnd(liveConvertedVnd)} · ${formatBillingCycle(form.billingCycle)} · ${formatDisplayDate(form.nextBillingDate)}`
                    : `Mặc định gia hạn ${formatDisplayDate(form.nextBillingDate)}`}
                </p>
              </div>
              <ChevronDown
                size={16}
                aria-hidden="true"
                className={`shrink-0 text-white/60 transition-transform duration-200 ${
                  showAdvancedBilling ? 'rotate-180' : ''
                }`}
              />
            </button>
          )}

          {showAdvancedBilling && (
            <div className="space-y-4">
              {/* Price + Currency Selector */}
              <div>
                <label
                  htmlFor="sub-price"
                  className="mb-1.5 block text-xs font-medium text-white/75"
                >
                  Giá tiền & Tiền tệ
                </label>
                <div className="flex gap-2.5">
                  <input
                    id="sub-price"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={form.price}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, price: e.target.value }));
                      if (errors.price) setErrors((prev) => ({ ...prev, price: undefined }));
                    }}
                    placeholder={form.currency === 'USD' ? '20' : '260000'}
                    className="glass-input h-12 min-w-0 flex-1 rounded-2xl px-4 text-[15px] text-white tabular-nums placeholder:text-white/35"
                  />

                  <div
                    role="group"
                    aria-label="Chọn đơn vị tiền tệ"
                    className="flex h-12 shrink-0 items-center rounded-2xl border border-white/14 bg-white/[0.05] p-1"
                  >
                    {(['VND', 'USD'] as CurrencyCode[]).map((curr) => {
                      const active = form.currency === curr;
                      return (
                        <button
                          key={curr}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setForm((prev) => ({ ...prev, currency: curr }))}
                          className={`h-full min-w-[54px] rounded-xl px-3 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 ${
                            active
                              ? 'border border-indigo-300/60 border-t-white/60 bg-indigo-500/40 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)]'
                              : 'border border-transparent text-white/55 hover:text-white'
                          }`}
                        >
                          {curr}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {form.currency === 'USD' && liveConvertedVnd !== null && (
                  <p
                    data-testid="usd-conversion-preview"
                    className="mt-2 rounded-xl border border-indigo-300/20 bg-indigo-500/12 px-3 py-2 text-xs text-indigo-200 tabular-nums"
                  >
                    Tự động quy đổi (1 USD = {formatVnd(USD_TO_VND_RATE)}):{' '}
                    <strong className="font-semibold text-white">
                      {formatVnd(liveConvertedVnd)}
                    </strong>
                  </p>
                )}

                {errors.price && (
                  <p role="alert" className="mt-1.5 text-xs text-rose-300">
                    {errors.price}
                  </p>
                )}
              </div>

              {/* Billing Cycle + Next Billing Date */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-white/75">Chu kỳ</span>
                  <div
                    role="group"
                    aria-label="Chọn chu kỳ thanh toán"
                    className="grid h-12 grid-cols-2 rounded-2xl border border-white/14 bg-white/[0.05] p-1"
                  >
                    {(
                      [
                        { id: 'monthly', label: 'Hàng tháng' },
                        { id: 'yearly', label: 'Hàng năm' },
                      ] as Array<{ id: BillingCycle; label: string }>
                    ).map((cycle) => {
                      const active = form.billingCycle === cycle.id;
                      return (
                        <button
                          key={cycle.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setForm((prev) => ({ ...prev, billingCycle: cycle.id }))
                          }
                          className={`rounded-xl text-xs font-medium whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 ${
                            active
                              ? 'border border-indigo-300/60 border-t-white/60 bg-indigo-500/40 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)]'
                              : 'border border-transparent text-white/55 hover:text-white'
                          }`}
                        >
                          {cycle.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="sub-date"
                    className="mb-1.5 block text-xs font-medium text-white/75"
                  >
                    Ngày gia hạn tiếp theo
                  </label>
                  <input
                    id="sub-date"
                    type="date"
                    value={form.nextBillingDate}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, nextBillingDate: e.target.value }));
                      if (errors.nextBillingDate) {
                        setErrors((prev) => ({ ...prev, nextBillingDate: undefined }));
                      }
                    }}
                    className="glass-input h-12 w-full rounded-2xl px-3.5 text-[14px] text-white tabular-nums"
                  />
                  {errors.nextBillingDate && (
                    <p role="alert" className="mt-1.5 text-xs text-rose-300">
                      {errors.nextBillingDate}
                    </p>
                  )}
                </div>
              </div>

              {/* Category Selector */}
              <div>
                <span className="mb-2 block text-xs font-medium text-white/75">Danh mục</span>
                <div
                  role="group"
                  aria-label="Chọn danh mục gói đăng ký"
                  className="grid grid-cols-2 gap-2"
                >
                  {CATEGORY_LIST.map((cat) => {
                    const active = form.category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            category: cat.id as CategoryId,
                            accentColor: prev.presetKey ? prev.accentColor : cat.color,
                          }))
                        }
                        className={`flex min-h-[44px] items-center gap-2.5 rounded-2xl border px-3.5 text-left text-[13px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 ${
                          active
                            ? 'border-white/40 border-t-white/60 bg-white/16 text-white'
                            : 'border-white/10 bg-white/[0.04] text-white/65 hover:bg-white/[0.08] hover:text-white'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: cat.color,
                            boxShadow: active ? `0 0 10px ${cat.glowColor}` : 'none',
                          }}
                        />
                        <span className="truncate">{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Family Plan / Group Split Section */}
          <div className="space-y-3 rounded-2xl border border-white/12 bg-white/[0.045] p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Users size={14} aria-hidden="true" className="text-emerald-300" />
                  <span className="text-[13px] font-medium text-white">
                    Chia tiền nhóm (Family Plan)
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-white/55">
                  {form.sharedMembersCount > 1
                    ? `Đang chia đều cho ${form.sharedMembersCount} người dùng chung`
                    : 'Dùng cá nhân (chọn từ 2 người để chia tiền & tạo VietQR)'}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Giảm số người dùng chung"
                  disabled={form.sharedMembersCount <= 1}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      sharedMembersCount: normalizeSharedMembersCount(prev.sharedMembersCount - 1),
                    }))
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/8 text-white transition-colors hover:bg-white/15 disabled:opacity-35"
                >
                  <Minus size={14} aria-hidden="true" />
                </button>

                <input
                  id="sub-shared-members"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_SHARED_MEMBERS}
                  aria-label="Số người dùng chung"
                  value={form.sharedMembersCount}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10);
                    setForm((prev) => ({
                      ...prev,
                      sharedMembersCount: Number.isFinite(parsed)
                        ? normalizeSharedMembersCount(parsed)
                        : 1,
                    }));
                  }}
                  className="glass-input h-9 w-12 rounded-xl text-center text-sm font-semibold text-white tabular-nums"
                />

                <button
                  type="button"
                  aria-label="Tăng số người dùng chung"
                  disabled={form.sharedMembersCount >= MAX_SHARED_MEMBERS}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      sharedMembersCount: normalizeSharedMembersCount(prev.sharedMembersCount + 1),
                    }))
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/8 text-white transition-colors hover:bg-white/15 disabled:opacity-35"
                >
                  <Plus size={14} aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Quick member count chips */}
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 4, 5, 6].map((count) => {
                const active = form.sharedMembersCount === count;
                return (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setForm((prev) => ({ ...prev, sharedMembersCount: count }))
                    }
                    className={`min-h-[32px] rounded-full border px-3 text-[11.5px] font-medium transition-all ${
                      active
                        ? 'border-emerald-300/55 bg-emerald-500/24 text-emerald-100'
                        : 'border-white/10 bg-white/[0.04] text-white/65 hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    {count === 1 ? 'Cá nhân' : `${count} người`}
                  </button>
                );
              })}
            </div>

            {/* Per-person share breakdown + VietQR action */}
            {form.sharedMembersCount > 1 && (
              <div className="space-y-2.5 rounded-2xl border border-emerald-300/25 bg-emerald-500/10 p-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs text-emerald-100/85">Mỗi người phải trả</span>
                  <span
                    data-testid="sheet-per-person-share"
                    className="text-base font-bold text-emerald-300 tabular-nums"
                  >
                    {liveConvertedVnd !== null
                      ? formatVnd(
                          calculatePerPersonShare(liveConvertedVnd, form.sharedMembersCount),
                        )
                      : '0₫'}
                  </span>
                </div>

                {liveConvertedVnd !== null && liveConvertedVnd > 0 && (
                  <p className="text-[11px] text-white/55 tabular-nums">
                    Tổng gói {formatVnd(liveConvertedVnd)} ÷ {form.sharedMembersCount} người
                  </p>
                )}

                <button
                  type="button"
                  disabled={!liveConvertedVnd || liveConvertedVnd <= 0}
                  onClick={() => {
                    if (!liveConvertedVnd || liveConvertedVnd <= 0) return;
                    onOpenVietQr({
                      serviceName: form.name.trim() || 'Gói dùng chung',
                      totalVnd: liveConvertedVnd,
                      sharedMembersCount: form.sharedMembersCount,
                      category: form.category,
                      accentColor: form.accentColor ?? getCategoryAccent(form.category),
                      presetKey: form.presetKey,
                    });
                  }}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-300/45 bg-emerald-500/25 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/80 disabled:opacity-45"
                >
                  <QrCode size={15} aria-hidden="true" className="text-emerald-200" />
                  <span>Tạo mã VietQR chia tiền</span>
                </button>
              </div>
            )}
          </div>

          {/* Free Trial Switch */}
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/12 bg-white/[0.045] px-4 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                {form.isTrial && (
                  <AlertTriangle size={14} aria-hidden="true" className="text-amber-300" />
                )}
                <span className="text-[13px] font-medium text-white">
                  Đây là gói Dùng thử (Free Trial)
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-white/55">
                Hiển thị cảnh báo nổi bật khi sắp đến ngày gia hạn
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={form.isTrial}
              aria-label="Đây là gói Dùng thử (Free Trial)"
              onClick={handleToggleTrial}
              className={`relative flex h-8 w-14 shrink-0 items-center rounded-full border p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 ${
                form.isTrial
                  ? 'border-amber-300/60 bg-amber-500/45'
                  : 'border-white/15 bg-white/10'
              }`}
            >
              <span
                className={`block h-6 w-6 rounded-full bg-white shadow-md transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                  form.isTrial ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </form>

        {/* Pinned Sheet Action Footer */}
        <div className="border-t border-white/10 bg-black/25 px-5 py-4">
          {editingSubscription && confirmingDelete ? (
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-rose-200">
                Xóa gói {editingSubscription.name}?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="min-h-[44px] rounded-full border border-white/15 bg-white/8 px-4 text-xs font-medium text-white hover:bg-white/15"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  data-keep-white="true"
                  onClick={() => {
                    onDelete(editingSubscription.id, editingSubscription.accountUid);
                    onClose();
                  }}
                  className="min-h-[44px] rounded-full border border-rose-400/50 bg-rose-500/85 px-4 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  Xác nhận xóa
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              {editingSubscription && (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  aria-label={`Xóa gói ${editingSubscription.name}`}
                  className="flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 text-sm font-medium text-rose-200 transition-colors hover:bg-rose-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/80"
                >
                  <Trash2 size={16} aria-hidden="true" />
                  Xóa gói
                </button>
              )}

              <button
                type="submit"
                form="subscription-form"
                className="glass-fab h-12 flex-1 rounded-2xl text-[15px] font-semibold text-white transition-transform active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80"
              >
                {editingSubscription ? 'Lưu thay đổi' : 'Thêm gói'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
