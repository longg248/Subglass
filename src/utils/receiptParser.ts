import type {
  BillingCycle,
  CategoryId,
  CurrencyCode,
  PaymentFilterId,
  PaymentMethodType,
  Subscription,
} from '../types/subscription';
import { addDaysToIso, convertToVnd, toIsoDateString } from './subscriptionLogic';

export interface RawEmailRecord {
  id: string;
  from: string;
  subject: string;
  date: string;
  snippet: string;
  bodyText?: string;
}

export interface ExtractedPriceWithTax {
  price: number;
  currency: CurrencyCode;
  subtotal?: number;
  taxAmount?: number;
  taxIncluded: boolean;
}

interface KnownServiceRule {
  key: string;
  name: string;
  category: CategoryId;
  accentColor: string;
  senderDomains: string[];
  keywordHints: string[];
}

interface PlanVariantInfo {
  variantKey: string;
  displayName: string;
}

const BILLING_STORE_DOMAINS = [
  'apple.com',
  'payments-noreply@google.com',
  'googleplay-noreply@google.com',
  'noreply-payments@google.com',
  'googleone-noreply@google.com',
  'stripe.com',
  'paypal.com',
  'paddle.com',
  'fastspring.com',
  'momo.vn',
  'zalopay.vn',
  'vnpay.vn',
];

const KNOWN_SERVICES: KnownServiceRule[] = [
  {
    key: 'google_one',
    name: 'Google One',
    category: 'storage',
    accentColor: '#4285F4',
    senderDomains: ['google.com'],
    keywordHints: [
      'google one',
      'google ai pro',
      'google ai plus',
      'google ai ultra',
      'google ai premium',
      'google drive storage',
      'dung lượng google',
    ],
  },
  {
    key: 'icloud',
    name: 'iCloud+',
    category: 'storage',
    accentColor: '#38BDF8',
    senderDomains: ['icloud.com', 'apple.com'],
    keywordHints: ['icloud+', 'icloud storage', 'dung lượng icloud', 'apple icloud'],
  },
  {
    key: 'onedrive',
    name: 'Microsoft 365 / OneDrive',
    category: 'storage',
    accentColor: '#0078D4',
    senderDomains: ['microsoft.com', 'microsoftstore.com'],
    keywordHints: ['onedrive', 'microsoft 365', 'office 365', 'dung lượng onedrive'],
  },
  {
    key: 'dropbox',
    name: 'Dropbox',
    category: 'storage',
    accentColor: '#0061FF',
    senderDomains: ['dropbox.com', 'dropboxmail.com'],
    keywordHints: [
      'dropbox plus',
      'dropbox essentials',
      'dropbox family',
      'dropbox professional',
      'dropbox standard',
      'dropbox business',
      'dropbox',
    ],
  },
  {
    key: 'mega',
    name: 'MEGA Cloud',
    category: 'storage',
    accentColor: '#D9272E',
    senderDomains: ['mega.nz', 'mega.io'],
    keywordHints: ['mega pro', 'mega cloud', 'mega.nz', 'mega storage'],
  },
  {
    key: 'proton',
    name: 'Proton Drive',
    category: 'storage',
    accentColor: '#6D4AFF',
    senderDomains: ['proton.me', 'protonmail.com'],
    keywordHints: ['proton drive', 'proton unlimited', 'proton duo', 'proton family', 'proton plus'],
  },
  {
    key: 'pcloud',
    name: 'pCloud',
    category: 'storage',
    accentColor: '#19C2D8',
    senderDomains: ['pcloud.com'],
    keywordHints: ['pcloud', 'pcloud premium', 'pcloud ultra', 'pcloud family'],
  },
  {
    key: 'backblaze',
    name: 'Backblaze',
    category: 'storage',
    accentColor: '#E21E29',
    senderDomains: ['backblaze.com'],
    keywordHints: ['backblaze', 'backblaze b2', 'computer backup'],
  },
  {
    key: 'netflix',
    name: 'Netflix',
    category: 'entertainment',
    accentColor: '#E50914',
    senderDomains: ['netflix.com'],
    keywordHints: ['netflix'],
  },
  {
    key: 'spotify',
    name: 'Spotify',
    category: 'entertainment',
    accentColor: '#1DB954',
    senderDomains: ['spotify.com'],
    keywordHints: ['spotify'],
  },
  {
    key: 'youtube',
    name: 'YouTube Premium',
    category: 'entertainment',
    accentColor: '#FF0000',
    senderDomains: ['youtube.com'],
    keywordHints: ['youtube premium', 'youtube music', 'youtube tv'],
  },
  {
    key: 'chatgpt',
    name: 'ChatGPT Plus',
    category: 'work_ai',
    accentColor: '#10A37F',
    senderDomains: ['openai.com', 'tm.openai.com'],
    keywordHints: ['chatgpt plus', 'chatgpt pro', 'chatgpt team', 'chatgpt go', 'chatgpt'],
  },
  {
    key: 'apple_music',
    name: 'Apple Music',
    category: 'entertainment',
    accentColor: '#FA233B',
    senderDomains: ['apple.com'],
    keywordHints: ['apple music'],
  },
  {
    key: 'vieon',
    name: 'VieON',
    category: 'entertainment',
    accentColor: '#00D26A',
    senderDomains: ['vieon.vn'],
    keywordHints: ['vieon'],
  },
  {
    key: 'claude',
    name: 'Claude Pro',
    category: 'work_ai',
    accentColor: '#D97757',
    senderDomains: ['anthropic.com'],
    keywordHints: ['claude pro', 'claude max', 'anthropic'],
  },
  {
    key: 'notion',
    name: 'Notion',
    category: 'work_ai',
    accentColor: '#FFFFFF',
    senderDomains: ['makenotion.com', 'notion.so'],
    keywordHints: ['notion plus', 'notion business', 'notion ai'],
  },
  {
    key: 'discord',
    name: 'Discord Nitro',
    category: 'entertainment',
    accentColor: '#5865F2',
    senderDomains: ['discord.com'],
    keywordHints: ['discord nitro'],
  },
  {
    key: 'fpt_play',
    name: 'FPT Play',
    category: 'entertainment',
    accentColor: '#F36F21',
    senderDomains: ['fptplay.vn', 'fpt.vn', 'fptplay.net'],
    keywordHints: ['fpt play', 'fptplay', 'gói izi', 'gói max', 'gói svip'],
  },
  {
    key: 'galaxy_play',
    name: 'Galaxy Play',
    category: 'entertainment',
    accentColor: '#F59E0B',
    senderDomains: ['galaxyplay.vn'],
    keywordHints: ['galaxy play', 'galaxyplay'],
  },
  {
    key: 'tv360',
    name: 'TV360',
    category: 'entertainment',
    accentColor: '#EE0033',
    senderDomains: ['tv360.vn', 'viettel.vn'],
    keywordHints: ['tv360', 'tv 360'],
  },
  {
    key: 'k_plus',
    name: 'K+',
    category: 'entertainment',
    accentColor: '#E11D48',
    senderDomains: ['kplus.vn'],
    keywordHints: ['truyền hình k+', 'kplus', 'k+ trọn vẹn', 'k+ tiện lợi'],
  },
  {
    key: 'apple_tv',
    name: 'Apple TV+',
    category: 'entertainment',
    accentColor: '#111827',
    senderDomains: ['apple.com'],
    keywordHints: ['apple tv+', 'apple tv plus'],
  },
  {
    key: 'disney_plus',
    name: 'Disney+',
    category: 'entertainment',
    accentColor: '#113CCF',
    senderDomains: ['disneyplus.com', 'disney.com'],
    keywordHints: ['disney+', 'disney plus'],
  },
  {
    key: 'playstation',
    name: 'PlayStation Plus',
    category: 'entertainment',
    accentColor: '#003791',
    senderDomains: ['playstation.com', 'sonyentertainmentnetwork.com'],
    keywordHints: ['playstation plus', 'ps plus'],
  },
  {
    key: 'xbox_game_pass',
    name: 'Xbox Game Pass',
    category: 'entertainment',
    accentColor: '#107C10',
    senderDomains: ['microsoft.com', 'xbox.com'],
    keywordHints: ['xbox game pass', 'pc game pass', 'game pass ultimate'],
  },
  {
    key: 'capcut',
    name: 'CapCut Pro',
    category: 'work_ai',
    accentColor: '#18181B',
    senderDomains: ['capcut.com', 'bytedance.com'],
    keywordHints: ['capcut pro', 'capcut standard', 'capcut'],
  },
  {
    key: 'canva',
    name: 'Canva Pro',
    category: 'work_ai',
    accentColor: '#00C4CC',
    senderDomains: ['canva.com'],
    keywordHints: ['canva pro', 'canva teams', 'canva'],
  },
  {
    key: 'cursor',
    name: 'Cursor Pro',
    category: 'work_ai',
    accentColor: '#111827',
    senderDomains: ['cursor.sh', 'cursor.com', 'anysphere.inc'],
    keywordHints: ['cursor pro', 'cursor business', 'cursor ultra', 'anysphere'],
  },
  {
    key: 'github_copilot',
    name: 'GitHub Copilot',
    category: 'work_ai',
    accentColor: '#24292F',
    senderDomains: ['github.com'],
    keywordHints: ['github copilot', 'copilot pro', 'github pro'],
  },
  {
    key: 'perplexity',
    name: 'Perplexity Pro',
    category: 'work_ai',
    accentColor: '#20B2AA',
    senderDomains: ['perplexity.ai'],
    keywordHints: ['perplexity pro', 'perplexity max', 'perplexity'],
  },
  {
    key: 'midjourney',
    name: 'Midjourney',
    category: 'work_ai',
    accentColor: '#1E293B',
    senderDomains: ['midjourney.com'],
    keywordHints: ['midjourney'],
  },
  {
    key: 'adobe',
    name: 'Adobe Creative Cloud',
    category: 'work_ai',
    accentColor: '#FF0000',
    senderDomains: ['adobe.com'],
    keywordHints: ['adobe creative cloud', 'photoshop', 'lightroom', 'premiere pro', 'adobe acrobat'],
  },
  {
    key: 'figma',
    name: 'Figma Pro',
    category: 'work_ai',
    accentColor: '#A259FF',
    senderDomains: ['figma.com'],
    keywordHints: ['figma professional', 'figma organization', 'figma'],
  },
  {
    key: 'duolingo',
    name: 'Duolingo Super',
    category: 'work_ai',
    accentColor: '#58CC02',
    senderDomains: ['duolingo.com'],
    keywordHints: ['duolingo super', 'duolingo max', 'duolingo plus', 'super duolingo'],
  },
  {
    key: 'elsa',
    name: 'ELSA Speak Pro',
    category: 'work_ai',
    accentColor: '#3B82F6',
    senderDomains: ['elsanow.io', 'elsaspeak.com'],
    keywordHints: ['elsa speak', 'elsa pro', 'elsa premium'],
  },
  {
    key: 'grammarly',
    name: 'Grammarly Pro',
    category: 'work_ai',
    accentColor: '#15C39A',
    senderDomains: ['grammarly.com'],
    keywordHints: ['grammarly pro', 'grammarly premium', 'grammarly'],
  },
  {
    key: 'zoom',
    name: 'Zoom Pro',
    category: 'work_ai',
    accentColor: '#2D8CFF',
    senderDomains: ['zoom.us'],
    keywordHints: ['zoom pro', 'zoom workplace', 'zoom one'],
  },
  {
    key: 'linkedin',
    name: 'LinkedIn Premium',
    category: 'work_ai',
    accentColor: '#0A66C2',
    senderDomains: ['linkedin.com'],
    keywordHints: ['linkedin premium', 'sales navigator'],
  },
  {
    key: 'terabox',
    name: 'TeraBox Premium',
    category: 'storage',
    accentColor: '#2563EB',
    senderDomains: ['terabox.com', 'flextech.co.jp'],
    keywordHints: ['terabox premium', 'terabox'],
  },
  {
    key: 'nordvpn',
    name: 'NordVPN',
    category: 'storage',
    accentColor: '#4687FF',
    senderDomains: ['nordvpn.com', 'nordaccount.com'],
    keywordHints: ['nordvpn', 'nordpass'],
  },
  {
    key: 'grab_unlimited',
    name: 'GrabUnlimited',
    category: 'health',
    accentColor: '#00B14F',
    senderDomains: ['grab.com'],
    keywordHints: ['grabunlimited', 'grab unlimited'],
  },
  {
    key: 'strava',
    name: 'Strava',
    category: 'health',
    accentColor: '#FC4C02',
    senderDomains: ['strava.com'],
    keywordHints: ['strava subscription', 'strava summit', 'strava'],
  },
  {
    key: 'calm',
    name: 'Calm',
    category: 'health',
    accentColor: '#2563EB',
    senderDomains: ['calm.com'],
    keywordHints: ['calm premium', 'calm subscription'],
  },
  {
    key: 'apple_fitness',
    name: 'Apple Fitness+',
    category: 'health',
    accentColor: '#84CC16',
    senderDomains: ['apple.com'],
    keywordHints: ['apple fitness+'],
  },
];

// Subject-level rejection for marketing, upsell, security, or policy emails (never rejects real receipt footers)
const SUBJECT_REJECT_REGEX =
  /(try it free|try for free|start your free trial|get started|upgrade now|upgrade to|special offer|limited time|claim your|verify your|verification code|one-time code|security alert|new sign-in|sign in to|reset your password|password reset|terms of service|privacy policy|policy update|introducing |what's new|come back|rejoin|reactivate|finish signing up|complete your setup|ưu đãi|khuyến mãi|giảm giá|nâng cấp ngay|dùng thử ngay|bắt đầu dùng thử|trải nghiệm miễn phí|mã xác minh|mã xác nhận|cảnh báo bảo mật|đăng nhập mới|đặt lại mật khẩu|điều khoản dịch vụ|chính sách quyền riêng tư|khám phá ngay)/i;

// Unambiguous non-receipt cues in email body (only applied when email does NOT carry an order/invoice number)
const BODY_NON_RECEIPT_REGEX =
  /(verification code|one-time code|security alert|reset your password|start your free trial|try it free|upgrade now|claim your offer|mã xác minh|mã xác nhận|cảnh báo bảo mật|đặt lại mật khẩu|bắt đầu dùng thử|trải nghiệm miễn phí|dùng thử ngay|nâng cấp ngay)/i;

// High-confidence order/invoice identifiers that distinguish genuine receipts from marketing copy
const STRONG_ORDER_RECEIPT_REGEX =
  /(biên nhận đơn hàng|mã đơn hàng|mã giao dịch|hóa đơn thanh toán|hóa đơn điện tử|hóa đơn giá trị gia tăng|order receipt|order number|tax invoice|vat invoice|invoice #|invoice number|payment receipt|receipt from|transaction id)/i;

// Strict transactional receipt/payment confirmation cues (Vietnamese + English)
const STRICT_PAYMENT_RECEIPT_REGEX =
  /(your receipt|payment receipt|order receipt|tax invoice|vat invoice|invoice #|invoice number|payment received|payment confirmed|thank you for your payment|thanks for your payment|you paid|amount paid|total paid|total charged|we charged|has been charged|successfully renewed|billing statement|receipt from|order number|order date|auto-renews|automatically renews|biên nhận|hóa đơn thanh toán|hóa đơn điện tử|biên lai|đã thanh toán|thanh toán thành công|số tiền thanh toán|tổng thanh toán|tổng cộng|đã trừ tiền|gia hạn thành công|tự động gia hạn|xác nhận thanh toán|phiếu thu|mã đơn hàng|mã giao dịch|phương thức thanh toán|đơn đặt hàng|ngày mua|bao gồm thuế|thuế gtgt)/i;

// Strict confirmation of an ALREADY STARTED active free trial (not an ad to start one)
const ACTIVE_TRIAL_CONFIRMATION_REGEX =
  /(your free trial has started|free trial started|welcome to your free trial|trial will automatically renew|free trial receipt|gói dùng thử của bạn đã bắt đầu|đã bắt đầu dùng thử|xác nhận dùng thử|dùng thử miễn phí đã được kích hoạt)/i;

// Cancellation OR Refund confirmation (both mean the plan is NO LONGER active)
const REFUND_OR_CANCELLATION_REGEX =
  /(subscription has been cancel|cancelled your|canceled your|membership canceled|membership cancelled|we're sorry to see you go|cancelled subscription|has been refunded|refund approved|your refund|refund confirmation|đã hủy gói|hủy đăng ký thành công|hủy gói thành công|chấp nhận hoàn tiền|đã hoàn tiền|thông báo hoàn tiền|hoàn tiền thành công|phê duyệt hoàn tiền)/i;

const YEARLY_REGEX = /(annual|yearly|per year|\/year|\/yr|12 tháng|hàng năm|mỗi năm|\/năm|1 năm)/i;

const TAX_INCLUDED_CUE_REGEX =
  /(?:(?<!chưa\s)(?<!không\s)bao gồm\s*(?:thuế|vat|gtgt)|đã\s*(?:bao\s*)?gồm\s*(?:thuế|vat|gtgt)|incl\.?\s*(?:vat|tax|gst)|including\s*(?:vat|tax|gst)|tax\s*included|vat\s*included)/i;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const ENGLISH_MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function roundCurrency(value: number, currency: CurrencyCode): number {
  return currency === 'VND' ? Math.round(value) : Number(value.toFixed(2));
}

function parseSingleCurrencyAmount(
  text: string,
): { price: number; currency: CurrencyCode } | null {
  // Match VND amounts like "135.556 ₫/tháng", "260.000₫", "260,000 VND", "79.000 đ", "89.000 VNĐ"
  const vndSuffix =
    /(?:^|[\s:(\-])(\d{1,3}(?:[.,]\d{3})+|\d{4,8})\s*(?:₫(?=$|[^a-zA-ZÀ-ỹ])|(?:vnd|vnđ|đ)(?=$|[\s.,)/:;!?]))/i.exec(
      text,
    );
  if (vndSuffix) {
    const rawDigits = vndSuffix[1].replace(/[.,]/g, '');
    const value = Number(rawDigits);
    if (Number.isFinite(value) && value >= 0 && value <= 100_000_000) {
      return { price: value, currency: 'VND' };
    }
  }

  // Match prefix VND amounts like "₫ 135.556" or "VND 135,556"
  const vndPrefix =
    /(?:₫|vnd|vnđ)\s*(\d{1,3}(?:[.,]\d{3})+|\d{4,8})(?=$|[\s.,)/:;!?])/i.exec(text);
  if (vndPrefix) {
    const rawDigits = vndPrefix[1].replace(/[.,]/g, '');
    const value = Number(rawDigits);
    if (Number.isFinite(value) && value >= 0 && value <= 100_000_000) {
      return { price: value, currency: 'VND' };
    }
  }

  // Match USD amounts like "$20.00", "US$9.99", "USD 19.99", "19.99 USD"
  const usdMatch =
    /(?:US\$|\$|USD\s?)(\d{1,4}(?:\.\d{1,2})?)/i.exec(text) ??
    /(\d{1,4}(?:\.\d{1,2})?)\s*USD\b/i.exec(text);
  if (usdMatch) {
    const value = Number(usdMatch[1]);
    if (Number.isFinite(value) && value >= 0 && value <= 5000) {
      return { price: value, currency: 'USD' };
    }
  }

  return null;
}

/**
 * Extract full VAT-inclusive price and tax breakdown from Vietnamese & English receipts:
 * 1. Prefers explicit tax-inclusive grand totals ("Tổng cộng 135.556 ₫ bao gồm thuế", "Total paid", "Grand Total").
 * 2. If only Subtotal + separate Tax/VAT line exist (without a grand total), sums Subtotal + VAT.
 * 3. If a pre-tax subtotal specifies an explicit VAT rate ("chưa bao gồm VAT 10%", "+ 10% VAT"), computes total with VAT.
 * 4. Falls back to the first non-tax currency amount while skipping standalone VAT/tax lines.
 */
export function extractPriceWithTaxBreakdown(text: string): ExtractedPriceWithTax | null {
  // 1. Explicit Grand Total / Billed Total (never matches "Subtotal")
  const totalSegmentRegex =
    /(?:^|[\s(\-])(?:tổng cộng|tổng thanh toán|tổng tiền|tổng giá trị thanh toán|thành tiền|số tiền (?:đã )?thanh toán|số tiền đã trừ|grand total|total paid|total charged|amount paid|amount charged|total billed|total due|total\s*\([^)]{0,32}(?:tax|vat|gst|thuế)[^)]{0,32}\)|total\s+(?:incl(?:uding)?\.?\s*(?:tax|vat|gst))|(?<!sub)(?<!sub-)(?<!sub\s)total)\s*[:\-]?\s*([^\n]{0,44}(?:\n[^\n]{1,44})?)/gi;

  let totalMatch: RegExpExecArray | null;
  while ((totalMatch = totalSegmentRegex.exec(text)) !== null) {
    const segment = totalMatch[1];
    // Skip lines that are actually describing a tax subtotal like "Total tax: 13.556 ₫"
    if (/^\s*(?:tax|vat|gst|thuế)\b/i.test(segment)) {
      continue;
    }
    const parsed = parseSingleCurrencyAmount(segment);
    if (parsed !== null) {
      return {
        price: parsed.price,
        currency: parsed.currency,
        taxIncluded: TAX_INCLUDED_CUE_REGEX.test(text) || /thuế|vat|gtgt|tax|gst/i.test(text),
      };
    }
  }

  // 2. Separate Subtotal + Explicit Tax/VAT amount (e.g. "Tạm tính: 200.000 ₫" + "Thuế GTGT (10%): 20.000 ₫")
  const subtotalRegex =
    /(?:tạm tính|chi phí|giá gói|giá trước thuế|giá chưa thuế|cộng tiền hàng|tiền dịch vụ|subtotal|sub-total|plan price|item price|net amount)\s*[:\-]?\s*([^\n]{0,44})/gi;
  let subtotalAmount: { price: number; currency: CurrencyCode; rawSegment: string } | null = null;
  let subMatch: RegExpExecArray | null;
  while ((subMatch = subtotalRegex.exec(text)) !== null) {
    const parsed = parseSingleCurrencyAmount(subMatch[1]);
    if (parsed !== null && parsed.price > 0) {
      subtotalAmount = { ...parsed, rawSegment: subMatch[1] };
      break;
    }
  }

  const taxLineRegex =
    /(?:thuế\s*(?:gtgt|vat|thu nhập|dịch vụ)?|tiền thuế|vat|gst|sales tax|tax)(?:\s*\(\s*\d{1,2}(?:[.,]\d)?\s*%\s*\)|\s+\d{1,2}(?:[.,]\d)?\s*%)?\s*[:\-]?\s*([^\n]{0,40})/gi;
  let taxAmount: { price: number; currency: CurrencyCode } | null = null;
  let taxMatch: RegExpExecArray | null;
  while ((taxMatch = taxLineRegex.exec(text)) !== null) {
    // Ignore phrases like "bao gồm thuế" that don't label a tax-only line
    const prefixStart = Math.max(0, taxMatch.index - 18);
    const prefix = text.slice(prefixStart, taxMatch.index).toLowerCase();
    if (/(?:bao gồm|gồm|incl|including)\s*$/.test(prefix)) {
      continue;
    }
    const parsed = parseSingleCurrencyAmount(taxMatch[1]);
    if (parsed !== null && parsed.price > 0) {
      taxAmount = parsed;
      break;
    }
  }

  if (
    subtotalAmount &&
    taxAmount &&
    subtotalAmount.currency === taxAmount.currency &&
    taxAmount.price <= subtotalAmount.price * 0.35 &&
    !TAX_INCLUDED_CUE_REGEX.test(subtotalAmount.rawSegment)
  ) {
    return {
      price: roundCurrency(subtotalAmount.price + taxAmount.price, subtotalAmount.currency),
      currency: subtotalAmount.currency,
      subtotal: subtotalAmount.price,
      taxAmount: taxAmount.price,
      taxIncluded: true,
    };
  }

  // 3. Explicit pre-tax price + VAT percentage rate (e.g. "100.000 ₫ chưa bao gồm VAT 10%" or "$10.00 + 10% VAT")
  const hasTaxIncludedCue = TAX_INCLUDED_CUE_REGEX.test(text);
  const preTaxRateMatch =
    /(?:chưa\s*(?:bao\s*)?gồm\s*(?:thuế\s*)?(?:vat|gtgt)\s*(\d{1,2}(?:[.,]\d)?)\s*%)|(?:(?:\+|cộng|plus)\s*(\d{1,2}(?:[.,]\d)?)\s*%\s*(?:thuế\s*)?(?:vat|gtgt|gst|tax))|(?:excl(?:uding)?\.?\s*(?:vat|tax|gst)\s*\(?\s*(\d{1,2}(?:[.,]\d)?)\s*%\s*\)?)/i.exec(
      text,
    );

  // Find a base price from non-tax lines for Case 3 & fallback
  const nonTaxLines = text
    .split('\n')
    .filter((line) => !/^\s*(?:thuế|tiền thuế|vat|gst|sales tax|tax)\b/i.test(line))
    .join('\n');

  const baseAmount =
    subtotalAmount ?? parseSingleCurrencyAmount(nonTaxLines) ?? parseSingleCurrencyAmount(text);
  if (!baseAmount) {
    return null;
  }

  if (!hasTaxIncludedCue && preTaxRateMatch && baseAmount.price > 0) {
    const rateRaw = (preTaxRateMatch[1] ?? preTaxRateMatch[2] ?? preTaxRateMatch[3] ?? '').replace(
      ',',
      '.',
    );
    const rate = Number(rateRaw);
    if (Number.isFinite(rate) && rate > 0 && rate <= 30) {
      const computedTax = roundCurrency((baseAmount.price * rate) / 100, baseAmount.currency);
      return {
        price: roundCurrency(baseAmount.price + computedTax, baseAmount.currency),
        currency: baseAmount.currency,
        subtotal: baseAmount.price,
        taxAmount: computedTax,
        taxIncluded: true,
      };
    }
  }

  // 4. Direct fallback amount (respecting whether tax is already included)
  return {
    price: baseAmount.price,
    currency: baseAmount.currency,
    taxIncluded: hasTaxIncludedCue,
  };
}

/**
 * Extract final billed price (with full VAT when stated or derivable) from receipt text.
 */
export function extractPriceFromText(
  text: string,
): { price: number; currency: CurrencyCode } | null {
  const result = extractPriceWithTaxBreakdown(text);
  if (!result) return null;
  return { price: result.price, currency: result.currency };
}

/**
 * Extract an explicit next renewal / billing date from Vietnamese or English receipts.
 * Example: "Tự động gia hạn vào ngày 5 tháng 1, 2027" -> "2027-01-05".
 */
export function extractExplicitRenewalDate(text: string): string | null {
  // Vietnamese: "Tự động gia hạn vào ngày 5 tháng 1, 2027" or "gia hạn vào 5 thg 1 năm 2027"
  const viLong =
    /(?:tự động gia hạn|gia hạn|thanh toán tiếp theo)[^\n]{0,40}?(?:vào\s*)?(?:ngày\s*)?(\d{1,2})\s*(?:tháng|thg\.?)\s*(\d{1,2})(?:[,\s]+(?:năm\s+)?)(\d{4})/i.exec(
      text,
    );
  if (viLong) {
    const day = Number(viLong[1]);
    const month = Number(viLong[2]);
    const year = Number(viLong[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 2020 && year <= 2040) {
      return toIsoDateString(new Date(year, month - 1, day));
    }
  }

  // Numeric DD/MM/YYYY near renewal wording
  const viSlash =
    /(?:tự động gia hạn|gia hạn|thanh toán tiếp theo)[^\n]{0,40}?(\d{1,2})\/(\d{1,2})\/(\d{4})/i.exec(
      text,
    );
  if (viSlash) {
    const day = Number(viSlash[1]);
    const month = Number(viSlash[2]);
    const year = Number(viSlash[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 2020 && year <= 2040) {
      return toIsoDateString(new Date(year, month - 1, day));
    }
  }

  // English: "Auto-renews on Jan 5, 2027" or "Next billing date: January 5, 2027"
  const enNamed =
    /(?:auto-?renews?|automatically renews?|next billing date|renews on)[^\n]{0,30}?\b([a-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})/i.exec(
      text,
    );
  if (enNamed) {
    const month = ENGLISH_MONTHS[enNamed[1].toLowerCase()];
    const day = Number(enNamed[2]);
    const year = Number(enNamed[3]);
    if (month && day >= 1 && day <= 31 && year >= 2020 && year <= 2040) {
      return toIsoDateString(new Date(year, month - 1, day));
    }
  }

  // ISO date near renewal wording: "Next billing date: 2027-01-05"
  const isoNear =
    /(?:auto-?renews?|renews on|next billing date|gia hạn)[^\n]{0,30}?(\d{4}-\d{2}-\d{2})/i.exec(
      text,
    );
  if (isoNear) {
    return isoNear[1];
  }

  return null;
}

function normalizeCapacityLabel(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').toUpperCase();
}

function extractPlanVariant(service: KnownServiceRule, combinedText: string): PlanVariantInfo {
  const lower = combinedText.toLowerCase();

  if (service.key === 'google_one') {
    const aiTierMatch =
      /google ai\s+(ultra|pro|plus|premium)(?:\s*[-–]?\s*\(([^)]{2,18})\)|\s+(\d+\s*(?:GB|TB)))?/i.exec(
        combinedText,
      );
    if (aiTierMatch) {
      const tierRaw = aiTierMatch[1];
      const tierLabel = tierRaw.charAt(0).toUpperCase() + tierRaw.slice(1).toLowerCase();
      const capRaw = aiTierMatch[2] ?? aiTierMatch[3];
      const cap = capRaw ? normalizeCapacityLabel(capRaw) : null;
      const capSlug = cap ? `-${cap.toLowerCase().replace(/\s+/g, '')}` : '';
      return {
        variantKey: `ai-${tierRaw.toLowerCase()}${capSlug}`,
        displayName: cap ? `Google One · AI ${tierLabel} (${cap})` : `Google One · AI ${tierLabel}`,
      };
    }

    const storageAfter = /google one[^\n]{0,36}?\b(\d+\s*(?:GB|TB))\b/i.exec(combinedText);
    const storageBefore = /\b(\d+\s*(?:GB|TB))\b[^\n]{0,20}?\(?\s*google one/i.exec(combinedText);
    const storageMatch = storageAfter ?? storageBefore;
    if (storageMatch) {
      const cap = normalizeCapacityLabel(storageMatch[1]);
      return {
        variantKey: cap.toLowerCase().replace(/\s+/g, ''),
        displayName: `Google One (${cap})`,
      };
    }
  }

  if (service.key === 'icloud') {
    const capMatch =
      /icloud\+?[^\n]{0,28}?\b(\d+\s*(?:GB|TB))\b/i.exec(combinedText) ??
      /\b(\d+\s*(?:GB|TB))\b[^\n]{0,20}?icloud\+?/i.exec(combinedText);
    if (capMatch) {
      const cap = capMatch[1].replace(/\s+/g, '').toUpperCase();
      return { variantKey: cap.toLowerCase(), displayName: `iCloud+ ${cap}` };
    }
  }

  if (service.key === 'onedrive') {
    if (lower.includes('microsoft 365 family') || lower.includes('office 365 family')) {
      return { variantKey: 'm365-family', displayName: 'Microsoft 365 Family' };
    }
    if (lower.includes('microsoft 365 personal') || lower.includes('office 365 personal')) {
      return { variantKey: 'm365-personal', displayName: 'Microsoft 365 Personal' };
    }
    if (lower.includes('microsoft 365 basic')) {
      return { variantKey: 'm365-basic', displayName: 'Microsoft 365 Basic' };
    }
    const capMatch = /onedrive[^\n]{0,28}?\b(\d+\s*(?:GB|TB))\b/i.exec(combinedText);
    if (capMatch) {
      const cap = capMatch[1].replace(/\s+/g, '').toUpperCase();
      return { variantKey: `onedrive-${cap.toLowerCase()}`, displayName: `OneDrive ${cap}` };
    }
    return { variantKey: 'default', displayName: 'Microsoft 365 / OneDrive' };
  }

  if (service.key === 'dropbox') {
    if (lower.includes('dropbox family')) {
      return { variantKey: 'family', displayName: 'Dropbox Family' };
    }
    if (lower.includes('dropbox essentials')) {
      return { variantKey: 'essentials', displayName: 'Dropbox Essentials' };
    }
    if (lower.includes('dropbox professional')) {
      return { variantKey: 'professional', displayName: 'Dropbox Professional' };
    }
    if (lower.includes('dropbox business') || lower.includes('dropbox standard')) {
      return { variantKey: 'business', displayName: 'Dropbox Business' };
    }
    if (lower.includes('dropbox plus')) {
      return { variantKey: 'plus', displayName: 'Dropbox Plus' };
    }
  }

  if (service.key === 'mega') {
    const tierMatch = /mega\s+(pro\s*(?:lite|iii|ii|i|flex))/i.exec(combinedText);
    if (tierMatch) {
      const label = tierMatch[1].replace(/\s+/g, ' ').toUpperCase();
      return {
        variantKey: label.toLowerCase().replace(/\s+/g, '-'),
        displayName: `MEGA ${label}`,
      };
    }
  }

  if (service.key === 'proton') {
    if (lower.includes('proton unlimited')) {
      return { variantKey: 'unlimited', displayName: 'Proton Unlimited' };
    }
    if (lower.includes('proton family')) {
      return { variantKey: 'family', displayName: 'Proton Family' };
    }
    if (lower.includes('proton duo')) {
      return { variantKey: 'duo', displayName: 'Proton Duo' };
    }
    if (lower.includes('proton drive')) {
      return { variantKey: 'drive', displayName: 'Proton Drive Plus' };
    }
  }

  if (service.key === 'pcloud') {
    const capMatch = /pcloud[^\n]{0,30}?\b(\d+\s*(?:GB|TB))\b/i.exec(combinedText);
    if (capMatch) {
      const cap = capMatch[1].replace(/\s+/g, '').toUpperCase();
      return { variantKey: cap.toLowerCase(), displayName: `pCloud ${cap}` };
    }
    if (lower.includes('pcloud ultra')) return { variantKey: 'ultra', displayName: 'pCloud Ultra' };
    if (lower.includes('pcloud premium')) {
      return { variantKey: 'premium', displayName: 'pCloud Premium' };
    }
  }

  if (service.key === 'spotify') {
    if (lower.includes('family')) return { variantKey: 'family', displayName: 'Spotify Family' };
    if (lower.includes('duo')) return { variantKey: 'duo', displayName: 'Spotify Duo' };
    if (lower.includes('student')) return { variantKey: 'student', displayName: 'Spotify Student' };
    return { variantKey: 'individual', displayName: 'Spotify Premium' };
  }

  if (service.key === 'chatgpt') {
    if (lower.includes('chatgpt pro')) return { variantKey: 'pro', displayName: 'ChatGPT Pro' };
    if (lower.includes('chatgpt team')) return { variantKey: 'team', displayName: 'ChatGPT Team' };
    if (lower.includes('chatgpt go')) return { variantKey: 'go', displayName: 'ChatGPT Go' };
    return { variantKey: 'plus', displayName: 'ChatGPT Plus' };
  }

  if (service.key === 'youtube') {
    if (lower.includes('youtube music')) {
      return { variantKey: 'music', displayName: 'YouTube Music' };
    }
    if (lower.includes('family') || lower.includes('gia đình')) {
      return { variantKey: 'premium-family', displayName: 'YouTube Premium Family' };
    }
    return { variantKey: 'premium', displayName: 'YouTube Premium' };
  }

  if (service.key === 'claude') {
    if (lower.includes('claude max')) return { variantKey: 'max', displayName: 'Claude Max' };
    return { variantKey: 'pro', displayName: 'Claude Pro' };
  }

  return { variantKey: 'default', displayName: service.name };
}

function advanceDateToFuture(baseDate: Date, cycle: BillingCycle, now: Date): string {
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const cursor = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());

  let guard = 0;
  while (cursor.getTime() < todayMidnight.getTime() && guard < 24) {
    if (cycle === 'yearly') {
      cursor.setFullYear(cursor.getFullYear() + 1);
    } else {
      cursor.setMonth(cursor.getMonth() + 1);
    }
    guard += 1;
  }

  if (cursor.getTime() === todayMidnight.getTime()) {
    if (cycle === 'yearly') {
      cursor.setFullYear(cursor.getFullYear() + 1);
    } else {
      cursor.setMonth(cursor.getMonth() + 1);
    }
  }

  return toIsoDateString(cursor);
}

function isTrustedBillingSender(fromLower: string, service: KnownServiceRule): boolean {
  if (service.senderDomains.some((domain) => fromLower.includes(domain))) {
    return true;
  }
  return BILLING_STORE_DOMAINS.some((domain) => fromLower.includes(domain));
}

function detectService(email: RawEmailRecord): KnownServiceRule | null {
  const fromLower = email.from.toLowerCase();
  const fullLower = `${email.subject}\n${email.snippet}\n${email.bodyText ?? ''}`.toLowerCase();

  for (const rule of KNOWN_SERVICES) {
    if (!isTrustedBillingSender(fromLower, rule)) continue;
    if (rule.keywordHints.some((kw) => fullLower.includes(kw))) {
      return rule;
    }
  }

  return null;
}

const CARD_BRAND_REGEX =
  /\b(visa|mastercard|master\s*card|jcb|amex|american express|napas|unionpay)\b(?:[^\n]{0,18}?(?:ending in|đuôi|••••|\*{2,4}|x{2,4}|-)\s*(\d{4})\b)?/i;

const VN_BANK_REGEX =
  /\b(vietcombank|vcb|techcombank|mb\s*bank|mbbank|bidv|vietinbank|acb|vpbank|tpbank|sacombank|vib|agribank|shb|ocb|hdbank|msb|seabank|timo)\b/i;

const GENERIC_BANK_CARD_REGEX =
  /(thẻ tín dụng|thẻ ghi nợ|thẻ ngân hàng|thẻ thanh toán|thẻ quốc tế|thẻ atm|credit card|debit card|bank card|card ending in|đuôi thẻ|tài khoản ngân hàng)/i;

const NON_AUTORENEW_REGEX =
  /(không tự động gia hạn|đã tắt tự động gia hạn|will not auto-?renew|does not auto-?renew|auto-?renew(?:al)? is off|one-time purchase|mua một lần)/i;

const AUTORENEW_CUE_REGEX =
  /(tự động gia hạn|gia hạn tự động|sẽ tự động gia hạn|auto-?renews?|automatically renews?|will automatically renew|recurring|định kỳ|gia hạn thành công|successfully renewed|\/tháng|\/năm|hàng tháng|hàng năm|per month|\/month|per year|\/year)/i;

function formatCardBrandLabel(rawBrand: string, last4?: string): string {
  const lower = rawBrand.toLowerCase().replace(/\s+/g, '');
  let brand = 'Thẻ ngân hàng';
  if (lower === 'visa') brand = 'Visa';
  else if (lower === 'mastercard') brand = 'Mastercard';
  else if (lower === 'jcb') brand = 'JCB';
  else if (lower === 'amex' || lower === 'americanexpress') brand = 'Amex';
  else if (lower === 'napas') brand = 'Napas';
  else if (lower === 'unionpay') brand = 'UnionPay';
  return last4 ? `${brand} •••• ${last4}` : `Thẻ ${brand}`;
}

function matchPaymentFromSegment(
  segment: string,
  allowLooseMomo: boolean,
): { type: PaymentMethodType; label: string } | null {
  const momoPattern = allowLooseMomo
    ? /(?:ví\s*momo|momo\s*e-?wallet|momo\s*wallet|thanh toán qua momo|\bmomo\b)/i
    : /(?:ví\s*momo|momo\s*e-?wallet|momo\s*wallet|thanh toán qua momo)/i;

  if (momoPattern.test(segment)) {
    return { type: 'momo', label: 'Ví MoMo' };
  }

  const cardBrandMatch = CARD_BRAND_REGEX.exec(segment);
  if (cardBrandMatch) {
    return {
      type: 'bank_card',
      label: formatCardBrandLabel(cardBrandMatch[1], cardBrandMatch[2]),
    };
  }

  const bankMatch = VN_BANK_REGEX.exec(segment);
  if (bankMatch) {
    const bankName = bankMatch[1].trim();
    const last4Match = /(?:ending in|đuôi|••••|\*{2,4}|x{2,4}|-)\s*(\d{4})\b/i.exec(segment);
    return {
      type: 'bank_card',
      label: last4Match ? `${bankName} •••• ${last4Match[1]}` : `Thẻ ${bankName}`,
    };
  }

  if (GENERIC_BANK_CARD_REGEX.test(segment)) {
    const last4Match = /(?:ending in|đuôi|••••|\*{2,4}|x{2,4}|-)\s*(\d{4})\b/i.exec(segment);
    return {
      type: 'bank_card',
      label: last4Match ? `Thẻ •••• ${last4Match[1]}` : 'Thẻ ngân hàng',
    };
  }

  return null;
}

/**
 * Extract payment method (Ví MoMo or Bank Card) from a Gmail billing receipt.
 */
export function extractPaymentMethod(
  text: string,
  from = '',
): { type: PaymentMethodType; label?: string } {
  // 1. Prioritize explicit payment method line
  const paymentLineRegex =
    /(?:phương thức thanh toán|hình thức thanh toán|nguồn tiền|payment method|paid with|paid via|billed to|charged to)\s*[:\-]?\s*([^\n]{1,72})/gi;
  let lineMatch: RegExpExecArray | null;
  while ((lineMatch = paymentLineRegex.exec(text)) !== null) {
    const found = matchPaymentFromSegment(lineMatch[1], true);
    if (found) return found;
  }

  // 2. Check sender domain for direct MoMo billing notices
  if (from.toLowerCase().includes('momo.vn')) {
    return { type: 'momo', label: 'Ví MoMo' };
  }

  // 3. Scan full receipt body with strict cues
  const bodyMatch = matchPaymentFromSegment(text, false);
  if (bodyMatch) return bodyMatch;

  return { type: 'other' };
}

/**
 * Determine whether a verified Gmail subscription receipt is set to auto-renew.
 */
export function detectAutoRenew(text: string, hasFutureExplicitRenewal: boolean): boolean {
  if (NON_AUTORENEW_REGEX.test(text)) {
    return false;
  }
  if (hasFutureExplicitRenewal || AUTORENEW_CUE_REGEX.test(text)) {
    return true;
  }
  return true;
}

/**
 * Filter subscriptions by Gmail auto-renew payment quick-filter tab.
 */
export function filterSubscriptionsByPaymentTab(
  subscriptions: Subscription[],
  paymentFilter: PaymentFilterId,
): Subscription[] {
  if (paymentFilter === 'all') {
    return subscriptions;
  }
  if (paymentFilter === 'gmail_momo') {
    return subscriptions.filter(
      (sub) => sub.source === 'gmail' && sub.autoRenew !== false && sub.paymentMethod === 'momo',
    );
  }
  return subscriptions.filter(
    (sub) => sub.source === 'gmail' && sub.autoRenew !== false && sub.paymentMethod === 'bank_card',
  );
}

/**
 * Parse Gmail message records into strictly verified, currently active Subscription objects.
 * - Supports Google One, Google AI Pro/Plus/Ultra, iCloud+, OneDrive/Microsoft 365, Dropbox, MEGA, Proton, pCloud, Backblaze, and major SaaS.
 * - Extracts full VAT-inclusive totals (from grand totals, Subtotal + VAT lines, or pre-tax + VAT rate).
 * - Excludes refunded/cancelled plans per plan variant without wiping out an upgraded active tier.
 * - Never fabricates subscriptions from promotional/marketing emails or missing price data.
 */
export function parseSubscriptionsFromEmails(
  emails: RawEmailRecord[],
  now: Date = new Date(),
): Subscription[] {
  const sorted = [...emails].sort((a, b) => {
    const timeA = Date.parse(a.date) || 0;
    const timeB = Date.parse(b.date) || 0;
    return timeB - timeA;
  });

  const seenPlanKeys = new Set<string>();
  const cancelledServiceWide = new Set<string>();
  const detected: Subscription[] = [];

  for (const email of sorted) {
    const service = detectService(email);
    if (!service) continue;

    const combinedText = `${email.subject}\n${email.snippet}\n${email.bodyText ?? ''}`;
    const variant = extractPlanVariant(service, combinedText);
    const planKey = `${service.key}:${variant.variantKey}`;

    if (seenPlanKeys.has(planKey) || cancelledServiceWide.has(service.key)) {
      continue;
    }

    // If newest email for this plan confirms refund or cancellation, mark inactive and exclude
    if (REFUND_OR_CANCELLATION_REGEX.test(combinedText)) {
      seenPlanKeys.add(planKey);
      if (variant.variantKey === 'default') {
        cancelledServiceWide.add(service.key);
      }
      continue;
    }

    // Reject marketing, upsell, security, or policy emails based on subject
    if (SUBJECT_REJECT_REGEX.test(email.subject)) {
      continue;
    }

    const hasStrongOrderReceipt = STRONG_ORDER_RECEIPT_REGEX.test(combinedText);
    if (!hasStrongOrderReceipt && BODY_NON_RECEIPT_REGEX.test(combinedText)) {
      continue;
    }

    const parsedDateMs = Date.parse(email.date);
    if (!Number.isFinite(parsedDateMs)) {
      continue;
    }
    const receiptDate = new Date(parsedDateMs);
    const ageDays = Math.floor((now.getTime() - receiptDate.getTime()) / MS_PER_DAY);

    const extractedPrice = extractPriceWithTaxBreakdown(combinedText);
    const hasStrictReceipt = hasStrongOrderReceipt || STRICT_PAYMENT_RECEIPT_REGEX.test(combinedText);
    const isConfirmedTrial = ACTIVE_TRIAL_CONFIRMATION_REGEX.test(combinedText);

    // Must either be:
    // (1) A verified paid receipt with BOTH strict receipt proof AND an actual extracted price > 0, OR
    // (2) An explicitly confirmed active free trial
    const isVerifiedPaidReceipt =
      hasStrictReceipt && extractedPrice !== null && extractedPrice.price > 0;
    const isVerifiedFreeTrial =
      isConfirmedTrial && (extractedPrice === null || extractedPrice.price === 0);

    if (!isVerifiedPaidReceipt && !isVerifiedFreeTrial) {
      continue;
    }

    const billingCycle: BillingCycle = YEARLY_REGEX.test(combinedText) ? 'yearly' : 'monthly';
    const explicitRenewal = extractExplicitRenewalDate(combinedText);

    // Recency check: keep active plans with recent billing OR an explicit future renewal date
    const todayIso = toIsoDateString(now);
    const hasFutureExplicitRenewal = explicitRenewal !== null && explicitRenewal >= todayIso;
    const maxAgeDays = isVerifiedFreeTrial ? 35 : billingCycle === 'yearly' ? 370 : 45;
    if (!hasFutureExplicitRenewal && (ageDays > maxAgeDays || ageDays < -2)) {
      continue;
    }

    const price = isVerifiedFreeTrial ? 0 : extractedPrice!.price;
    const currency: CurrencyCode = isVerifiedFreeTrial ? 'VND' : extractedPrice!.currency;
    const priceVnd = convertToVnd(price, currency);

    const nextBillingDate = hasFutureExplicitRenewal
      ? explicitRenewal!
      : isVerifiedFreeTrial
        ? addDaysToIso(now, 7)
        : advanceDateToFuture(receiptDate, billingCycle, now);

    seenPlanKeys.add(planKey);
    const subscriptionId =
      variant.variantKey === 'default'
        ? `gmail-${service.key}`
        : `gmail-${service.key}-${variant.variantKey}`;

    const taxTag = !isVerifiedFreeTrial && extractedPrice?.taxIncluded ? ' · Đã gồm thuế VAT' : '';
    const payment = extractPaymentMethod(combinedText, email.from);
    const autoRenew = detectAutoRenew(combinedText, hasFutureExplicitRenewal);

    detected.push({
      id: subscriptionId,
      name: variant.displayName,
      price,
      currency,
      priceVnd,
      billingCycle,
      nextBillingDate,
      category: service.category,
      isTrial: isVerifiedFreeTrial,
      accentColor: service.accentColor,
      presetKey: service.key,
      source: 'gmail',
      sourceNote: `${email.subject.trim() || 'Hóa đơn Gmail'} (${toIsoDateString(receiptDate)})${taxTag}`,
      paymentMethod: payment.type,
      paymentMethodLabel: payment.label,
      autoRenew,
    });
  }

  return detected;
}

/**
 * Merge newly synced Gmail subscriptions with existing user subscriptions:
 * - Preserves manually added subscriptions (`source !== 'gmail'`)
 * - Excludes any Gmail subscription IDs the user explicitly dismissed/deleted
 * - Replaces stale Gmail entries cleanly
 */
export function mergeSyncedSubscriptions(
  existing: Subscription[],
  synced: Subscription[],
  dismissedIds: string[] = [],
): Subscription[] {
  const dismissedSet = new Set(dismissedIds);
  const existingById = new Map(existing.map((item) => [item.id, item]));

  const filteredSynced = synced
    .filter((s) => !dismissedSet.has(s.id))
    .map((s) => {
      const prev = existingById.get(s.id);
      if (prev?.sharedMembersCount && prev.sharedMembersCount > 1) {
        return { ...s, sharedMembersCount: prev.sharedMembersCount };
      }
      return s;
    });

  const syncedKeys = new Set(filteredSynced.map((s) => s.presetKey ?? s.name.toLowerCase()));

  const keptManual = existing.filter((item) => {
    if (item.source === 'gmail') return false;
    const key = item.presetKey ?? item.name.toLowerCase();
    return !syncedKeys.has(key);
  });

  return [...filteredSynced, ...keptManual];
}
