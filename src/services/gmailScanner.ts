import type { Subscription } from '../types/subscription';
import {
  parseSubscriptionsFromEmails,
  type RawEmailRecord,
} from '../utils/receiptParser';

const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';

// Query 1: Direct billing senders for Google Play/One, Apple, and popular cloud/storage platforms
// Ensures real cloud/storage receipts are never crowded out by unrelated e-commerce/bank emails
const CLOUD_AND_STORE_RECEIPT_QUERY =
  'newer_than:370d -category:promotions -category:social from:(googleplay-noreply@google.com OR payments-noreply@google.com OR googleone-noreply@google.com OR no_reply@email.apple.com OR microsoft.com OR microsoftstore.com OR dropbox.com OR dropboxmail.com OR mega.nz OR mega.io OR proton.me OR protonmail.com OR pcloud.com OR backblaze.com OR stripe.com OR paddle.com OR momo.vn OR openai.com OR anthropic.com OR canva.com OR cursor.sh OR cursor.com OR github.com OR adobe.com OR figma.com OR duolingo.com OR fptplay.vn OR galaxyplay.vn OR grab.com OR nordvpn.com OR perplexity.ai OR zoom.us)';

// Query 2: General Vietnamese & English transactional receipts, VAT invoices, renewals, and refunds
const GENERAL_RECEIPT_QUERY =
  'newer_than:370d -category:promotions -category:social ("biên nhận" OR "hóa đơn" OR "biên lai" OR "mã đơn hàng" OR "mã giao dịch" OR "tự động gia hạn" OR "ví momo" OR "thanh toán thành công" OR "đã thanh toán" OR "bao gồm thuế" OR "thuế GTGT" OR "VAT" OR "hoàn tiền" OR "hủy đăng ký" OR subject:(receipt OR invoice OR "order receipt" OR "payment received" OR "refund") OR "your receipt" OR "amount paid" OR "total charged" OR "auto-renews")';

interface GmailListResponse {
  messages?: Array<{ id: string; threadId: string }>;
}

export interface GmailMessagePart {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailMessagePart[];
}

interface GmailMessageDetail {
  id: string;
  snippet?: string;
  internalDate?: string;
  payload?: {
    headers?: Array<{ name: string; value: string }>;
    mimeType?: string;
    body?: { data?: string };
    parts?: GmailMessagePart[];
  };
}

export class GmailAuthExpiredError extends Error {
  constructor(message = 'Phiên đăng nhập Google đã hết hạn. Vui lòng đăng nhập lại.') {
    super(message);
    this.name = 'GmailAuthExpiredError';
  }
}

function decodeBase64Url(data: string): string {
  try {
    const normalized = data.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(normalized);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return '';
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#8363;|&#x20ab;/gi, '₫')
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : ' ';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : ' ';
    });
}

export function cleanHtmlToText(html: string): string {
  const stripped = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<(?:br|\/p|\/div|\/tr|\/li|\/h[1-6]|\/section|\/article)\b[^>]*>/gi, '\n')
    .replace(/<\/(?:td|th)\b[^>]*>/gi, '  ')
    .replace(/<[^>]+>/g, ' ');

  return decodeHtmlEntities(stripped)
    .replace(/[ \t\r]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

const CURRENCY_HINT_REGEX = /(?:₫|vnd|vnđ|\$|usd|eur|€|tổng cộng|total)/i;

function collectPayloadTexts(
  part: GmailMessagePart | undefined,
  plainParts: string[],
  htmlParts: string[],
): void {
  if (!part) return;
  if (part.mimeType === 'text/plain' && part.body?.data) {
    const decoded = decodeBase64Url(part.body.data).trim();
    if (decoded) plainParts.push(decoded);
  } else if (part.mimeType === 'text/html' && part.body?.data) {
    const decoded = decodeBase64Url(part.body.data);
    const cleaned = cleanHtmlToText(decoded);
    if (cleaned) htmlParts.push(cleaned);
  }

  if (part.parts && part.parts.length > 0) {
    for (const child of part.parts) {
      collectPayloadTexts(child, plainParts, htmlParts);
    }
  }
}

/**
 * Extract the richest readable receipt text from a Gmail message payload.
 * Prefers HTML table text whenever text/plain is short or omits currency/tax totals.
 */
export function extractBodyTextFromPayload(part?: GmailMessagePart): string {
  const plainParts: string[] = [];
  const htmlParts: string[] = [];
  collectPayloadTexts(part, plainParts, htmlParts);

  const plainText = plainParts.join('\n').trim();
  const htmlText = htmlParts.join('\n').trim();

  if (plainText && htmlText) {
    const plainHasCurrency = CURRENCY_HINT_REGEX.test(plainText);
    const htmlHasCurrency = CURRENCY_HINT_REGEX.test(htmlText);
    if (!plainHasCurrency && htmlHasCurrency) {
      return `${plainText}\n${htmlText}`.slice(0, 14000);
    }
    if (plainText.length < 180 && htmlText.length > plainText.length) {
      return htmlText.slice(0, 14000);
    }
    return plainText.slice(0, 14000);
  }

  return (plainText || htmlText).slice(0, 14000);
}

function getHeader(
  headers: Array<{ name: string; value: string }> | undefined,
  name: string,
): string {
  if (!headers) return '';
  const found = headers.find((h) => h.name.toLowerCase() === name.toLowerCase());
  return found?.value ?? '';
}

async function fetchMessageIdsForQuery(
  accessToken: string,
  query: string,
  maxResults: number,
): Promise<string[]> {
  const listUrl = `${GMAIL_API_BASE}/messages?q=${encodeURIComponent(query)}&maxResults=${maxResults}`;
  const listRes = await fetch(listUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (listRes.status === 401 || listRes.status === 403) {
    throw new GmailAuthExpiredError();
  }
  if (!listRes.ok) {
    throw new Error('Không thể đọc danh sách email hóa đơn từ Gmail.');
  }

  const listJson: GmailListResponse = await listRes.json();
  return (listJson.messages ?? []).map((m) => m.id);
}

/**
 * Fetch and parse active subscriptions from the user's real Gmail billing emails.
 */
export async function scanGmailSubscriptions(accessToken: string): Promise<{
  subscriptions: Subscription[];
  scannedEmailsCount: number;
}> {
  const [storeIds, generalIds] = await Promise.all([
    fetchMessageIdsForQuery(accessToken, CLOUD_AND_STORE_RECEIPT_QUERY, 45),
    fetchMessageIdsForQuery(accessToken, GENERAL_RECEIPT_QUERY, 45),
  ]);

  const seenIds = new Set<string>();
  const uniqueIds: string[] = [];
  for (const id of [...storeIds, ...generalIds]) {
    if (!seenIds.has(id)) {
      seenIds.add(id);
      uniqueIds.push(id);
    }
    if (uniqueIds.length >= 65) break;
  }

  if (uniqueIds.length === 0) {
    return { subscriptions: [], scannedEmailsCount: 0 };
  }

  const emails: RawEmailRecord[] = [];
  const batchSize = 15;

  for (let i = 0; i < uniqueIds.length; i += batchSize) {
    const chunk = uniqueIds.slice(i, i + batchSize);
    const details = await Promise.all(
      chunk.map(async (id) => {
        const msgRes = await fetch(
          `${GMAIL_API_BASE}/messages/${encodeURIComponent(id)}?format=full`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          },
        );
        if (msgRes.status === 401) {
          throw new GmailAuthExpiredError();
        }
        if (!msgRes.ok) return null;
        return (await msgRes.json()) as GmailMessageDetail;
      }),
    );

    for (const msg of details) {
      if (!msg) continue;
      const headers = msg.payload?.headers;
      const from = getHeader(headers, 'From');
      const subject = getHeader(headers, 'Subject');
      const headerDate = getHeader(headers, 'Date');
      const parsedHeaderMs = headerDate ? Date.parse(headerDate) : Number.NaN;
      const isoDate = Number.isFinite(parsedHeaderMs)
        ? new Date(parsedHeaderMs).toISOString()
        : msg.internalDate
          ? new Date(Number(msg.internalDate)).toISOString()
          : new Date().toISOString();

      emails.push({
        id: msg.id,
        from,
        subject,
        date: isoDate,
        snippet: msg.snippet ?? '',
        bodyText: extractBodyTextFromPayload(msg.payload),
      });
    }
  }

  const subscriptions = parseSubscriptionsFromEmails(emails);
  return {
    subscriptions,
    scannedEmailsCount: emails.length,
  };
}
