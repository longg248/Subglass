import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode, Users, X } from 'lucide-react';
import type { CategoryId } from '../types/subscription';
import { loadVietQrProfile, saveVietQrProfile } from '../utils/storage';
import { formatVnd } from '../utils/subscriptionLogic';
import {
  VIETNAM_BANKS,
  buildDefaultSplitMemo,
  buildVietQrPayload,
  calculatePerPersonShare,
  findBankByBin,
  normalizeSharedMembersCount,
  sanitizeVietQrMemo,
} from '../utils/vietQr';
import { ServiceBadge } from './ServiceBadge';

export interface VietQrTarget {
  serviceName: string;
  totalVnd: number;
  sharedMembersCount: number;
  category: CategoryId;
  accentColor: string;
  presetKey?: string;
}

interface VietQrModalProps {
  target: VietQrTarget | null;
  onClose: () => void;
}

export function VietQrModal({ target, onClose }: VietQrModalProps) {
  const [bankBin, setBankBin] = useState<string>('970436');
  const [accountNumber, setAccountNumber] = useState<string>('');
  const [accountName, setAccountName] = useState<string>('');
  const [memo, setMemo] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<'account' | 'summary' | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    if (!target) return;
    const saved = loadVietQrProfile();
    setBankBin(saved.bankBin);
    setAccountNumber(saved.accountNumber);
    setAccountName(saved.accountName);
    setMemo(buildDefaultSplitMemo(target.serviceName, target.sharedMembersCount));
    setCopiedKey(null);
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [target, onClose]);

  const membersCount = normalizeSharedMembersCount(target?.sharedMembersCount);
  const perPersonVnd = useMemo(
    () => (target ? calculatePerPersonShare(target.totalVnd, membersCount) : 0),
    [target, membersCount],
  );

  const selectedBank = useMemo(() => findBankByBin(bankBin) ?? VIETNAM_BANKS[0], [bankBin]);
  const cleanAccount = accountNumber.replace(/[^a-zA-Z0-9]/g, '');
  const isAccountValid = cleanAccount.length >= 4;

  // Persist user bank profile whenever changed
  useEffect(() => {
    if (!target) return;
    saveVietQrProfile({
      bankBin,
      accountNumber,
      accountName,
    });
  }, [target, bankBin, accountNumber, accountName]);

  // Generate scannable NAPAS 247 VietQR data URL locally
  useEffect(() => {
    if (!target || !isAccountValid) {
      setQrDataUrl(null);
      return;
    }

    let cancelled = false;
    try {
      const payload = buildVietQrPayload({
        bankBin,
        accountNumber: cleanAccount,
        amountVnd: perPersonVnd,
        memo,
      });

      void QRCode.toDataURL(payload, {
        width: 520,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#0B1020',
          light: '#FFFFFF',
        },
      })
        .then((url) => {
          if (!cancelled) setQrDataUrl(url);
        })
        .catch(() => {
          if (!cancelled) setQrDataUrl(null);
        });
    } catch {
      setQrDataUrl(null);
    }

    return () => {
      cancelled = true;
    };
  }, [target, bankBin, cleanAccount, isAccountValid, perPersonVnd, memo]);

  const handleCopy = async (kind: 'account' | 'summary') => {
    if (!target) return;
    const cleanMemo = sanitizeVietQrMemo(memo);
    const text =
      kind === 'account'
        ? cleanAccount
        : [
            `Chia tiền gói ${target.serviceName} (${membersCount} người): ${formatVnd(perPersonVnd)}/người`,
            `Ngân hàng: ${selectedBank.shortName}`,
            `STK: ${cleanAccount}${accountName.trim() ? ` (${accountName.trim().toUpperCase()})` : ''}`,
            cleanMemo ? `Nội dung CK: ${cleanMemo}` : '',
          ]
            .filter(Boolean)
            .join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(kind);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard API unavailable in restricted iframe contexts
    }
  };

  const handleDownloadCard = async () => {
    if (!target || !qrDataUrl || isDownloading) return;
    setIsDownloading(true);

    try {
      const qrImage = new Image();
      await new Promise<void>((resolve, reject) => {
        qrImage.onload = () => resolve();
        qrImage.onerror = () => reject(new Error('Không thể tạo ảnh QR'));
        qrImage.src = qrDataUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = 760;
      canvas.height = 1020;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Deep midnight Liquid Glass backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 760, 1020);
      bgGrad.addColorStop(0, '#0B1026');
      bgGrad.addColorStop(0.55, '#121936');
      bgGrad.addColorStop(1, '#080C1C');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 760, 1020);

      // Soft indigo glow orb
      const orb = ctx.createRadialGradient(380, 180, 40, 380, 180, 360);
      orb.addColorStop(0, 'rgba(99, 102, 241, 0.28)');
      orb.addColorStop(1, 'rgba(99, 102, 241, 0)');
      ctx.fillStyle = orb;
      ctx.fillRect(0, 0, 760, 620);

      // Header text
      ctx.textAlign = 'center';
      ctx.fillStyle = '#A5B4FC';
      ctx.font = '600 24px Inter, system-ui, sans-serif';
      ctx.fillText('VIETQR · NAPAS 247', 380, 78);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 36px Inter, system-ui, sans-serif';
      ctx.fillText(target.serviceName.slice(0, 30), 380, 130);

      ctx.fillStyle = '#6EE7B7';
      ctx.font = '700 48px Inter, system-ui, sans-serif';
      ctx.fillText(`${formatVnd(perPersonVnd)} / người`, 380, 192);

      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.font = '500 22px Inter, system-ui, sans-serif';
      ctx.fillText(
        `Nhóm ${membersCount} người · Tổng gói ${formatVnd(target.totalVnd)}`,
        380,
        232,
      );

      // Crisp white QR frame
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(140, 272, 480, 480, 32);
      ctx.fill();
      ctx.drawImage(qrImage, 168, 300, 424, 424);

      // Bank details footer
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 28px Inter, system-ui, sans-serif';
      ctx.fillText(`${selectedBank.shortName} · ${cleanAccount}`, 380, 822);

      if (accountName.trim()) {
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        ctx.font = '600 24px Inter, system-ui, sans-serif';
        ctx.fillText(accountName.trim().toUpperCase(), 380, 864);
      }

      const cleanMemo = sanitizeVietQrMemo(memo);
      if (cleanMemo) {
        ctx.fillStyle = '#C7D2FE';
        ctx.font = '500 22px Inter, system-ui, sans-serif';
        ctx.fillText(`Nội dung: ${cleanMemo}`, 380, 916);
      }

      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '500 18px Inter, system-ui, sans-serif';
      ctx.fillText('Quét bằng ứng dụng ngân hàng hoặc Ví MoMo để chuyển khoản', 380, 968);

      const link = document.createElement('a');
      const slug = sanitizeVietQrMemo(target.serviceName).toLowerCase().replace(/\s+/g, '-') || 'goi';
      link.download = `vietqr-${slug}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setIsDownloading(false);
    }
  };

  if (!target) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vietqr-modal-title"
    >
      <div
        onClick={onClose}
        className="animate-backdrop-in fixed inset-0 bg-black/72 backdrop-blur-md"
      />

      <div className="glass-sheet animate-sheet-in relative z-10 flex max-h-[92dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-[32px] sm:rounded-[32px]">
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1">
          <span aria-hidden="true" className="h-1.5 w-11 rounded-full bg-white/25" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 pt-2 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-300/35 bg-emerald-500/20 text-emerald-200">
              <QrCode size={18} aria-hidden="true" />
            </span>
            <div>
              <h2
                id="vietqr-modal-title"
                className="text-[16px] font-semibold tracking-tight text-white"
              >
                Mã VietQR chia tiền nhóm
              </h2>
              <p className="text-[11.5px] text-white/55">
                Quét chuyển khoản nhanh qua mọi app ngân hàng & MoMo
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ VietQR"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/8 text-white/75 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Split Summary Header Card */}
          <div className="glass-hero flex items-center justify-between gap-3 rounded-2xl p-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <ServiceBadge
                name={target.serviceName}
                accentColor={target.accentColor}
                category={target.category}
                presetKey={target.presetKey}
                size="sm"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{target.serviceName}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-white/60 tabular-nums">
                  <Users size={12} aria-hidden="true" className="text-emerald-300" />
                  <span>
                    Nhóm {membersCount} người · Tổng {formatVnd(target.totalVnd)}
                  </span>
                </p>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <p className="text-[11px] font-medium text-emerald-200/85">Mỗi người</p>
              <p
                data-testid="vietqr-per-person-amount"
                className="text-base font-bold text-emerald-300 tabular-nums"
              >
                {formatVnd(perPersonVnd)}
              </p>
            </div>
          </div>

          {/* Bank Selection & Account Inputs */}
          <div className="space-y-3">
            <div>
              <label
                htmlFor="vietqr-bank"
                className="mb-1.5 block text-xs font-medium text-white/75"
              >
                Ngân hàng nhận tiền
              </label>
              <select
                id="vietqr-bank"
                value={bankBin}
                onChange={(e) => setBankBin(e.target.value)}
                className="glass-input h-12 w-full rounded-2xl bg-[#11162b] px-4 text-[14px] text-white"
              >
                {VIETNAM_BANKS.map((bank) => (
                  <option key={bank.bin} value={bank.bin} className="bg-[#0e1326] text-white">
                    {bank.shortName} ({bank.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="vietqr-account"
                  className="mb-1.5 block text-xs font-medium text-white/75"
                >
                  Số tài khoản
                </label>
                <input
                  id="vietqr-account"
                  type="text"
                  inputMode="numeric"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="Ví dụ: 0123456789"
                  className="glass-input h-12 w-full rounded-2xl px-4 text-[14.5px] text-white tabular-nums placeholder:text-white/35"
                />
              </div>

              <div>
                <label
                  htmlFor="vietqr-holder"
                  className="mb-1.5 block text-xs font-medium text-white/75"
                >
                  Tên chủ TK (không bắt buộc)
                </label>
                <input
                  id="vietqr-holder"
                  type="text"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="NGUYEN VAN A"
                  className="glass-input h-12 w-full rounded-2xl px-4 text-[14px] text-white uppercase placeholder:normal-case placeholder:text-white/35"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="vietqr-memo"
                className="mb-1.5 block text-xs font-medium text-white/75"
              >
                Nội dung chuyển khoản
              </label>
              <input
                id="vietqr-memo"
                type="text"
                maxLength={50}
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="Chia tien Netflix 4 nguoi"
                className="glass-input h-11 w-full rounded-2xl px-4 text-[13.5px] text-white placeholder:text-white/35"
              />
            </div>
          </div>

          {/* Live VietQR Display Card */}
          {isAccountValid && qrDataUrl ? (
            <div
              data-testid="vietqr-card"
              className="glass-surface flex flex-col items-center rounded-[26px] px-5 py-5 text-center"
            >
              <p className="text-[11px] font-semibold tracking-[0.14em] text-indigo-200/85 uppercase">
                VietQR · Napas 247
              </p>

              <div className="mt-3 rounded-[22px] bg-white p-3 shadow-[0_14px_36px_rgba(2,6,23,0.45)]">
                <img
                  src={qrDataUrl}
                  alt={`Mã VietQR chuyển khoản ${formatVnd(perPersonVnd)} tới ${selectedBank.shortName} ${cleanAccount}`}
                  className="h-52 w-52 rounded-xl object-contain sm:h-56 sm:w-56"
                />
              </div>

              <div className="mt-3.5 w-full space-y-1 text-center">
                <div className="flex items-center justify-center gap-2">
                  <span className="text-sm font-semibold text-white">
                    {selectedBank.shortName} ·{' '}
                    <span className="tabular-nums">{cleanAccount}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy('account')}
                    aria-label="Sao chép số tài khoản"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/8 text-white/75 hover:bg-white/15 hover:text-white"
                  >
                    {copiedKey === 'account' ? (
                      <Check size={13} aria-hidden="true" className="text-emerald-300" />
                    ) : (
                      <Copy size={13} aria-hidden="true" />
                    )}
                  </button>
                </div>

                {accountName.trim() && (
                  <p className="text-xs font-medium tracking-wide text-white/75 uppercase">
                    {accountName.trim()}
                  </p>
                )}

                <p className="text-xs text-white/55">
                  Số tiền: <strong className="text-emerald-300 tabular-nums">{formatVnd(perPersonVnd)}</strong>
                  {sanitizeVietQrMemo(memo) ? ` · ${sanitizeVietQrMemo(memo)}` : ''}
                </p>
              </div>
            </div>
          ) : (
            <div className="glass-surface flex flex-col items-center rounded-[24px] px-5 py-7 text-center">
              <QrCode size={28} aria-hidden="true" className="text-white/35" />
              <p className="mt-2.5 text-sm font-medium text-white/80">
                Nhập số tài khoản để tạo mã VietQR
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/50">
                Số tài khoản và ngân hàng sẽ được tự động lưu lại cho các lần chia tiền tiếp theo.
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="border-t border-white/10 bg-black/25 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={!isAccountValid}
              onClick={() => void handleCopy('summary')}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-white/16 bg-white/8 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 disabled:opacity-45 sm:text-[13px]"
            >
              {copiedKey === 'summary' ? (
                <>
                  <Check size={16} aria-hidden="true" className="text-emerald-300" />
                  <span>Đã sao chép</span>
                </>
              ) : (
                <>
                  <Copy size={15} aria-hidden="true" />
                  <span>Sao chép tin nhắn</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={!isAccountValid || !qrDataUrl || isDownloading}
              onClick={() => void handleDownloadCard()}
              className="glass-fab flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-xs font-semibold text-white transition-transform active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 disabled:opacity-45 sm:text-[13px]"
            >
              <Download size={16} aria-hidden="true" />
              <span>{isDownloading ? 'Đang tạo ảnh...' : 'Tải ảnh QR'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
