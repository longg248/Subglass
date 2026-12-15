import type { VietnamBankOption } from '../types/subscription';

export const VIETNAM_BANKS: VietnamBankOption[] = [
  { bin: '970436', code: 'VCB', shortName: 'Vietcombank', name: 'Ngân hàng TMCP Ngoại thương Việt Nam' },
  { bin: '970407', code: 'TCB', shortName: 'Techcombank', name: 'Ngân hàng TMCP Kỹ thương Việt Nam' },
  { bin: '970422', code: 'MB', shortName: 'MB Bank', name: 'Ngân hàng TMCP Quân đội' },
  { bin: '970418', code: 'BIDV', shortName: 'BIDV', name: 'Ngân hàng TMCP Đầu tư và Phát triển VN' },
  { bin: '970415', code: 'ICB', shortName: 'VietinBank', name: 'Ngân hàng TMCP Công thương Việt Nam' },
  { bin: '970416', code: 'ACB', shortName: 'ACB', name: 'Ngân hàng TMCP Á Châu' },
  { bin: '970432', code: 'VPB', shortName: 'VPBank', name: 'Ngân hàng TMCP Việt Nam Thịnh Vượng' },
  { bin: '970423', code: 'TPB', shortName: 'TPBank', name: 'Ngân hàng TMCP Tiên Phong' },
  { bin: '970403', code: 'STB', shortName: 'Sacombank', name: 'Ngân hàng TMCP Sài Gòn Thương Tín' },
  { bin: '970441', code: 'VIB', shortName: 'VIB', name: 'Ngân hàng TMCP Quốc tế Việt Nam' },
  { bin: '970405', code: 'VBA', shortName: 'Agribank', name: 'Ngân hàng Nông nghiệp và Phát triển Nông thôn' },
  { bin: '970448', code: 'OCB', shortName: 'OCB', name: 'Ngân hàng TMCP Phương Đông' },
  { bin: '970437', code: 'HDB', shortName: 'HDBank', name: 'Ngân hàng TMCP Phát triển TP.HCM' },
  { bin: '970426', code: 'MSB', shortName: 'MSB', name: 'Ngân hàng TMCP Hàng Hải Việt Nam' },
  { bin: '970443', code: 'SHB', shortName: 'SHB', name: 'Ngân hàng TMCP Sài Gòn - Hà Nội' },
  { bin: '970431', code: 'EIB', shortName: 'Eximbank', name: 'Ngân hàng TMCP Xuất Nhập khẩu Việt Nam' },
  { bin: '970440', code: 'SEAB', shortName: 'SeABank', name: 'Ngân hàng TMCP Đông Nam Á' },
  { bin: '970454', code: 'BVB', shortName: 'Timo / BVBank', name: 'Ngân hàng TMCP Bản Việt (Timo)' },
];

export const MAX_SHARED_MEMBERS = 20;

export function findBankByBin(bin: string): VietnamBankOption | undefined {
  return VIETNAM_BANKS.find((bank) => bank.bin === bin);
}

/**
 * Clamp shared members count to an integer between 1 and MAX_SHARED_MEMBERS.
 */
export function normalizeSharedMembersCount(value?: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 1;
  }
  return Math.max(1, Math.min(MAX_SHARED_MEMBERS, Math.round(value)));
}

/**
 * Calculate the rounded VND share each member pays for a shared subscription.
 */
export function calculatePerPersonShare(totalVnd: number, sharedMembersCount?: number): number {
  const safeTotal = Number.isFinite(totalVnd) && totalVnd > 0 ? totalVnd : 0;
  const members = normalizeSharedMembersCount(sharedMembersCount);
  return Math.round(safeTotal / members);
}

/**
 * Convert Vietnamese text into clean ASCII safe for NAPAS VietQR transfer memos (max 50 chars).
 */
export function sanitizeVietQrMemo(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9\s\-_./]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 50);
}

export function buildDefaultSplitMemo(serviceName: string, membersCount: number): string {
  const members = normalizeSharedMembersCount(membersCount);
  const cleanName = sanitizeVietQrMemo(serviceName || 'Goi chung');
  return sanitizeVietQrMemo(`Chia tien ${cleanName} ${members} nguoi`);
}

function formatTlv(tag: string, value: string): string {
  const length = String(value.length).padStart(2, '0');
  return `${tag}${length}${value}`;
}

/**
 * Compute EMVCo CRC-16/CCITT-FALSE checksum (polynomial 0x1021, initial value 0xFFFF).
 */
export function crc16CcittFalse(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export interface VietQrPayloadInput {
  bankBin: string;
  accountNumber: string;
  amountVnd: number;
  memo?: string;
}

/**
 * Build an official NAPAS 247 VietQR EMVCo QR payload scannable by all Vietnamese banking apps & MoMo.
 */
export function buildVietQrPayload(input: VietQrPayloadInput): string {
  const cleanBin = input.bankBin.replace(/\D/g, '').slice(0, 6);
  const cleanAccount = input.accountNumber.replace(/[^a-zA-Z0-9]/g, '').slice(0, 19);
  if (cleanBin.length !== 6 || cleanAccount.length < 4) {
    throw new Error('Thông tin ngân hàng hoặc số tài khoản chưa hợp lệ.');
  }

  const roundedAmount = Number.isFinite(input.amountVnd) ? Math.max(0, Math.round(input.amountVnd)) : 0;
  const cleanMemo = input.memo ? sanitizeVietQrMemo(input.memo) : '';

  // Tag 38: NAPAS 247 Beneficiary Info (GUID A000000727 + Bank BIN + Account + Service QRIBFTTA)
  const beneficiaryOrg = formatTlv('00', cleanBin) + formatTlv('01', cleanAccount);
  const merchantAccountInfo =
    formatTlv('00', 'A000000727') +
    formatTlv('01', beneficiaryOrg) +
    formatTlv('02', 'QRIBFTTA');

  let payload =
    formatTlv('00', '01') +
    formatTlv('01', roundedAmount > 0 ? '12' : '11') +
    formatTlv('38', merchantAccountInfo) +
    formatTlv('53', '704');

  if (roundedAmount > 0) {
    payload += formatTlv('54', String(roundedAmount));
  }

  payload += formatTlv('58', 'VN');

  if (cleanMemo) {
    const additionalData = formatTlv('08', cleanMemo);
    payload += formatTlv('62', additionalData);
  }

  const payloadWithCrcTag = `${payload}6304`;
  return `${payloadWithCrcTag}${crc16CcittFalse(payloadWithCrcTag)}`;
}
