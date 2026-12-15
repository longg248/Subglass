import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectAutoRenew,
  extractExplicitRenewalDate,
  extractPaymentMethod,
  extractPriceFromText,
  extractPriceWithTaxBreakdown,
  filterSubscriptionsByPaymentTab,
  mergeSyncedSubscriptions,
  parseSubscriptionsFromEmails,
  type RawEmailRecord,
} from './receiptParser';
import {
  cleanHtmlToText,
  extractBodyTextFromPayload,
  type GmailMessagePart,
} from '../services/gmailScanner';
import { resolveBrandKey } from './brandMatch';
import type { Subscription } from '../types/subscription';

function encodeBase64Url(input: string): string {
  return Buffer.from(input, 'utf-8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

test('extractPriceWithTaxBreakdown handles grand totals, Subtotal + VAT lines, and pre-tax VAT rates without double-taxing', () => {
  // 1. Google Play explicit grand total with tax
  assert.deepEqual(
    extractPriceFromText(
      'Chi phí: 122.000 ₫/tháng (Tổng cộng 135.556 ₫/tháng bao gồm thuế)',
    ),
    { price: 135556, currency: 'VND' },
  );

  // 2. Separate Subtotal + VAT amount (no explicit grand total line)
  const vndSubtotalPlusVat = extractPriceWithTaxBreakdown(
    'Giá gói: 200.000 ₫\nThuế GTGT (10%): 20.000 ₫\nPhương thức thanh toán: Ví MoMo',
  );
  assert.ok(vndSubtotalPlusVat);
  assert.equal(vndSubtotalPlusVat.price, 220000);
  assert.equal(vndSubtotalPlusVat.subtotal, 200000);
  assert.equal(vndSubtotalPlusVat.taxAmount, 20000);
  assert.equal(vndSubtotalPlusVat.taxIncluded, true);

  // 3. USD Subtotal + VAT line
  const usdSubtotalPlusVat = extractPriceWithTaxBreakdown(
    'Subtotal: $9.99\nVAT (10%): $1.00\nPayment confirmed.',
  );
  assert.ok(usdSubtotalPlusVat);
  assert.equal(usdSubtotalPlusVat.price, 10.99);
  assert.equal(usdSubtotalPlusVat.currency, 'USD');
  assert.equal(usdSubtotalPlusVat.taxIncluded, true);

  // 4. Pre-tax price with explicit VAT percentage
  const preTaxRate = extractPriceWithTaxBreakdown(
    'Giá gói Microsoft 365: 150.000 ₫ (chưa bao gồm VAT 10%)',
  );
  assert.ok(preTaxRate);
  assert.equal(preTaxRate.price, 165000);
  assert.equal(preTaxRate.taxAmount, 15000);
  assert.equal(preTaxRate.taxIncluded, true);

  // 5. Already tax-inclusive -> must NEVER double-tax
  const alreadyInclusive = extractPriceWithTaxBreakdown(
    'Tổng cộng: 135.556 ₫ (đã bao gồm thuế GTGT 10%: 13.556 ₫)',
  );
  assert.ok(alreadyInclusive);
  assert.equal(alreadyInclusive.price, 135556);
  assert.equal(alreadyInclusive.taxIncluded, true);

  // 6. Standard VND/USD formats
  assert.deepEqual(extractPriceFromText('Tổng thanh toán: 260.000₫ cho Netflix'), {
    price: 260000,
    currency: 'VND',
  });
  assert.deepEqual(extractPriceFromText('Đã trừ 89,000 VND cho Spotify'), {
    price: 89000,
    currency: 'VND',
  });
  assert.deepEqual(extractPriceFromText('Receipt from OpenAI: $20.00 USD'), {
    price: 20,
    currency: 'USD',
  });
  assert.equal(extractPriceFromText('Chào mừng bạn đến với dịch vụ'), null);
});

test('extractExplicitRenewalDate parses Vietnamese and English renewal dates', () => {
  assert.equal(
    extractExplicitRenewalDate('Trạng thái: Tự động gia hạn vào ngày 5 tháng 1, 2027'),
    '2027-01-05',
  );
  assert.equal(
    extractExplicitRenewalDate('Tự động gia hạn vào 18 thg 2 năm 2027'),
    '2027-02-18',
  );
  assert.equal(extractExplicitRenewalDate('Auto-renews on Jan 5, 2027'), '2027-01-05');
});

test('cleanHtmlToText and extractBodyTextFromPayload preserve HTML tax tables when plain text omits amounts', () => {
  const html = `
    <html>
      <head><style>${'.a{color:red}'.repeat(300)}</style></head>
      <body>
        <div>Biên nhận đơn hàng trên Google Play</div>
        <table>
          <tr><td>Google One - Google AI Pro (5 TB)</td><td>122.000 &#8363;/tháng</td></tr>
          <tr><td>Thuế GTGT</td><td>13.556 &#8363;</td></tr>
          <tr><td>Tổng cộng</td><td>135.556 &#8363;/tháng</td></tr>
        </table>
        <p>Tự động gia hạn vào ngày 5 tháng 1, 2027</p>
      </body>
    </html>
  `;
  const text = cleanHtmlToText(html);
  assert.ok(text.includes('Google One - Google AI Pro (5 TB)'));
  assert.ok(text.includes('135.556 ₫/tháng'));
  assert.ok(!text.includes('.a{color:red}'));

  const payload: GmailMessagePart = {
    mimeType: 'multipart/alternative',
    parts: [
      {
        mimeType: 'text/plain',
        body: {
          data: encodeBase64Url('Cảm ơn bạn đã đặt hàng trên Google Play. Vui lòng xem chi tiết bên dưới.'),
        },
      },
      {
        mimeType: 'text/html',
        body: { data: encodeBase64Url(html) },
      },
    ],
  };

  const extracted = extractBodyTextFromPayload(payload);
  assert.deepEqual(extractPriceFromText(extracted), { price: 135556, currency: 'VND' });
});

test('parseSubscriptionsFromEmails detects real Vietnamese Google Play AI Pro receipt and excludes refunded AI Plus plan', () => {
  const fixedNow = new Date(2026, 11, 14); // 2026-12-14
  const emails: RawEmailRecord[] = [
    {
      id: 'gp-ai-pro',
      from: 'Google Play <googleplay-noreply@google.com>',
      subject: 'Biên nhận đơn hàng trên Google Play của bạn vào ngày 5 thg 12, 2026',
      date: '2026-12-05T08:00:00Z',
      snippet: 'Cảm ơn bạn đã đặt hàng trên Google Play.',
      bodyText: [
        'Google One - Google AI Pro (5 TB)',
        'Ngày mua: 5 tháng 12, 2026',
        'Chi phí: 122.000 ₫/tháng (Tổng cộng 135.556 ₫/tháng bao gồm thuế)',
        'Trạng thái: Tự động gia hạn vào ngày 5 tháng 1, 2027',
        'Phương thức thanh toán: Ví MoMo',
        'Mã đơn hàng: GPA.3381-1234-5678-90123',
        'Điều khoản dịch vụ · Chính sách quyền riêng tư',
      ].join('\n'),
    },
    {
      id: 'gp-ai-plus-refunded',
      from: 'Google Play <googleplay-noreply@google.com>',
      subject: 'Thông báo hoàn tiền đơn hàng trên Google Play',
      date: '2026-12-05T09:00:00Z',
      snippet: 'Đã nhận được thông báo chấp nhận hoàn tiền vào ngày 5 tháng 12, 2026',
      bodyText: [
        'Google One - Google AI Plus (400 GB)',
        'Ngày đăng ký dùng thử: 25 tháng 10, 2026',
        'Trạng thái: Đã nhận được thông báo chấp nhận hoàn tiền vào ngày 5 tháng 12, 2026',
        'Mã giao dịch: GPA.3381-9999-8888-77777',
      ].join('\n'),
    },
  ];

  const detected = parseSubscriptionsFromEmails(emails, fixedNow);
  assert.equal(detected.length, 1);
  assert.equal(detected[0].presetKey, 'google_one');
  assert.equal(detected[0].name, 'Google One · AI Pro (5 TB)');
  assert.equal(detected[0].priceVnd, 135556);
  assert.equal(detected[0].billingCycle, 'monthly');
  assert.equal(detected[0].nextBillingDate, '2027-01-05');
  assert.equal(detected[0].isTrial, false);
  assert.ok(detected[0].sourceNote?.includes('Đã gồm thuế VAT'));
  assert.equal(detected[0].paymentMethod, 'momo');
  assert.equal(detected[0].paymentMethodLabel, 'Ví MoMo');
  assert.equal(detected[0].autoRenew, true);
});

test('extractPaymentMethod, detectAutoRenew, and filterSubscriptionsByPaymentTab accurately filter Gmail MoMo vs bank card auto-renewals', () => {
  assert.deepEqual(extractPaymentMethod('Phương thức thanh toán: Ví MoMo'), {
    type: 'momo',
    label: 'Ví MoMo',
  });
  assert.deepEqual(extractPaymentMethod('Payment method: Visa ending in 4242'), {
    type: 'bank_card',
    label: 'Visa •••• 4242',
  });
  assert.deepEqual(extractPaymentMethod('Thanh toán qua Mastercard •••• 8899'), {
    type: 'bank_card',
    label: 'Mastercard •••• 8899',
  });
  assert.deepEqual(extractPaymentMethod('Nguồn tiền: Thẻ tín dụng Vietcombank'), {
    type: 'bank_card',
    label: 'Thẻ Vietcombank',
  });
  assert.equal(detectAutoRenew('Tự động gia hạn vào ngày 5 tháng 1, 2027', true), true);
  assert.equal(detectAutoRenew('Gói không tự động gia hạn', false), false);

  const items: Subscription[] = [
    {
      id: 'gmail-google-one',
      name: 'Google One · AI Pro (5 TB)',
      price: 135556,
      currency: 'VND',
      priceVnd: 135556,
      billingCycle: 'monthly',
      nextBillingDate: '2027-01-05',
      category: 'storage',
      isTrial: false,
      accentColor: '#4285F4',
      presetKey: 'google_one',
      source: 'gmail',
      paymentMethod: 'momo',
      paymentMethodLabel: 'Ví MoMo',
      autoRenew: true,
    },
    {
      id: 'gmail-netflix',
      name: 'Netflix',
      price: 260000,
      currency: 'VND',
      priceVnd: 260000,
      billingCycle: 'monthly',
      nextBillingDate: '2027-01-08',
      category: 'entertainment',
      isTrial: false,
      accentColor: '#E50914',
      presetKey: 'netflix',
      source: 'gmail',
      paymentMethod: 'bank_card',
      paymentMethodLabel: 'Visa •••• 4242',
      autoRenew: true,
    },
    {
      id: 'gmail-non-renew-momo',
      name: 'VieON',
      price: 69000,
      currency: 'VND',
      priceVnd: 69000,
      billingCycle: 'monthly',
      nextBillingDate: '2027-01-12',
      category: 'entertainment',
      isTrial: false,
      accentColor: '#00D26A',
      presetKey: 'vieon',
      source: 'gmail',
      paymentMethod: 'momo',
      paymentMethodLabel: 'Ví MoMo',
      autoRenew: false,
    },
    {
      id: 'manual-momo',
      name: 'Spotify Manual',
      price: 59000,
      currency: 'VND',
      priceVnd: 59000,
      billingCycle: 'monthly',
      nextBillingDate: '2027-01-15',
      category: 'entertainment',
      isTrial: false,
      accentColor: '#1DB954',
      source: 'manual',
      paymentMethod: 'momo',
      autoRenew: true,
    },
  ];

  assert.equal(filterSubscriptionsByPaymentTab(items, 'all').length, 4);
  const momoOnly = filterSubscriptionsByPaymentTab(items, 'gmail_momo');
  assert.equal(momoOnly.length, 1);
  assert.equal(momoOnly[0].id, 'gmail-google-one');

  const cardOnly = filterSubscriptionsByPaymentTab(items, 'gmail_bank_card');
  assert.equal(cardOnly.length, 1);
  assert.equal(cardOnly[0].id, 'gmail-netflix');
});

test('parseSubscriptionsFromEmails detects popular cloud storage receipts with full VAT (iCloud+, OneDrive/M365, Dropbox, MEGA, Proton, pCloud)', () => {
  const fixedNow = new Date(2026, 11, 14);
  const emails: RawEmailRecord[] = [
    {
      id: 'icloud-2tb',
      from: 'Apple <no_reply@email.apple.com>',
      subject: 'Hóa đơn của bạn từ Apple.',
      date: '2026-12-08T08:00:00Z',
      snippet: 'iCloud+ 2TB (Hàng tháng)',
      bodyText:
        'Mã đơn hàng: M998123\niCloud+ 2TB\nTạm tính: 226.364 ₫\nThuế GTGT (10%): 22.636 ₫\nTổng cộng: 249.000 ₫\nTự động gia hạn vào ngày 8 tháng 1, 2027',
    },
    {
      id: 'm365-personal',
      from: 'Microsoft Store <microsoft-noreply@microsoft.com>',
      subject: 'Hóa đơn thanh toán Microsoft 365 Personal',
      date: '2026-12-02T08:00:00Z',
      snippet: 'Thanh toán thành công Microsoft 365 Personal hàng năm.',
      bodyText:
        'Mã đơn hàng: MS-88219\nMicrosoft 365 Personal (1 TB OneDrive) - Hàng năm\nGiá gói: 1.544.545 ₫\nThuế GTGT (10%): 154.455 ₫\nThanh toán thành công.',
    },
    {
      id: 'dropbox-plus',
      from: 'Dropbox <no-reply@dropboxmail.com>',
      subject: 'Your Dropbox Plus receipt',
      date: '2026-12-10T08:00:00Z',
      snippet: 'Receipt from Dropbox',
      bodyText:
        'Invoice #DB-10293\nDropbox Plus (2 TB)\nSubtotal: $11.99\nVAT (10%): $1.20\nPayment received.',
    },
    {
      id: 'mega-pro',
      from: 'MEGA <billing@mega.nz>',
      subject: 'MEGA PRO I payment receipt',
      date: '2026-12-04T08:00:00Z',
      snippet: 'Thank you for your payment',
      bodyText:
        'Invoice number: MG-7731\nMEGA PRO I (2 TB)\nTotal (incl. VAT): $10.99 USD\nAuto-renews on Jan 4, 2027',
    },
    {
      id: 'proton-drive',
      from: 'Proton <billing@proton.me>',
      subject: 'Your Proton Drive invoice',
      date: '2026-12-06T08:00:00Z',
      snippet: 'Payment confirmed for Proton Drive',
      bodyText:
        'Invoice #PR-4451\nProton Drive Plus (200 GB)\nAmount paid: $4.99 USD (VAT included)',
    },
    {
      id: 'pcloud-2tb',
      from: 'pCloud <billing@pcloud.com>',
      subject: 'pCloud Premium 2TB Payment Receipt',
      date: '2026-12-07T08:00:00Z',
      snippet: 'Order receipt from pCloud',
      bodyText:
        'Order number: PC-5512\npCloud Premium 2TB\nTotal charged: $9.99 USD',
    },
  ];

  const detected = parseSubscriptionsFromEmails(emails, fixedNow);
  assert.equal(detected.length, 6);

  const icloud = detected.find((s) => s.presetKey === 'icloud');
  assert.ok(icloud);
  assert.equal(icloud.name, 'iCloud+ 2TB');
  assert.equal(icloud.priceVnd, 249000);
  assert.equal(icloud.nextBillingDate, '2027-01-08');

  const onedrive = detected.find((s) => s.presetKey === 'onedrive');
  assert.ok(onedrive);
  assert.equal(onedrive.name, 'Microsoft 365 Personal');
  assert.equal(onedrive.priceVnd, 1699000);
  assert.equal(onedrive.billingCycle, 'yearly');

  const dropbox = detected.find((s) => s.presetKey === 'dropbox');
  assert.ok(dropbox);
  assert.equal(dropbox.name, 'Dropbox Plus');
  assert.equal(dropbox.price, 13.19);
  assert.equal(dropbox.currency, 'USD');

  const mega = detected.find((s) => s.presetKey === 'mega');
  assert.ok(mega);
  assert.equal(mega.name, 'MEGA PRO I');
  assert.equal(mega.price, 10.99);
  assert.equal(mega.nextBillingDate, '2027-01-04');

  const proton = detected.find((s) => s.presetKey === 'proton');
  assert.ok(proton);
  assert.equal(proton.name, 'Proton Drive Plus');
  assert.equal(proton.price, 4.99);

  const pcloud = detected.find((s) => s.presetKey === 'pcloud');
  assert.ok(pcloud);
  assert.equal(pcloud.name, 'pCloud 2TB');
  assert.equal(pcloud.price, 9.99);

  // Verify brand icons resolve for all new cloud storage providers
  assert.equal(resolveBrandKey('Microsoft 365 Personal', 'onedrive'), 'onedrive');
  assert.equal(resolveBrandKey('Dropbox Plus', 'dropbox'), 'dropbox');
  assert.equal(resolveBrandKey('MEGA PRO I', 'mega'), 'mega');
  assert.equal(resolveBrandKey('Proton Drive Plus', 'proton'), 'proton');
  assert.equal(resolveBrandKey('pCloud 2TB', 'pcloud'), 'pcloud');
  assert.equal(resolveBrandKey('Backblaze', 'backblaze'), 'backblaze');
});

test('parseSubscriptionsFromEmails rejects marketing, security alerts, old receipts, missing prices, and unrelated store purchases', () => {
  const fixedNow = new Date(2026, 11, 14);
  const falsePositiveEmails: RawEmailRecord[] = [
    {
      id: 'promo-yt',
      from: 'YouTube <noreply@youtube.com>',
      subject: 'Trải nghiệm miễn phí YouTube Premium 1 tháng',
      date: '2026-12-10T10:00:00Z',
      snippet: 'Bắt đầu dùng thử ngay YouTube Premium chỉ 79.000₫/tháng.',
    },
    {
      id: 'promo-g1',
      from: 'Google One <googleone-noreply@google.com>',
      subject: 'Nâng cấp ngay Google One để có thêm 100GB',
      date: '2026-12-09T10:00:00Z',
      snippet: 'Ưu đãi gói Google One chỉ 45.000₫/tháng.',
    },
    {
      id: 'welcome-openai',
      from: 'OpenAI <noreply@tm.openai.com>',
      subject: 'Welcome to ChatGPT — Verify your email',
      date: '2026-12-11T10:00:00Z',
      snippet: 'Your verification code is 491022. Upgrade to ChatGPT Plus anytime.',
    },
    {
      id: 'stale-netflix',
      from: 'Netflix <info@account.netflix.com>',
      subject: 'Your receipt from Netflix',
      date: '2026-04-01T10:00:00Z',
      snippet: 'Amount paid: 260.000₫.',
    },
    {
      id: 'no-price-openai',
      from: 'OpenAI <billing@openai.com>',
      subject: 'ChatGPT Plus billing update',
      date: '2026-12-12T10:00:00Z',
      snippet: 'Your subscription policy has been updated.',
    },
    {
      id: 'unrelated-google-play',
      from: 'Google Play <googleplay-noreply@google.com>',
      subject: 'Your Google Play Order Receipt from Dec 12, 2026',
      date: '2026-12-12T10:00:00Z',
      snippet: 'Order number: GPA.1234. Liên Quân Mobile - 20 Quân Huy. Total paid: 25.000₫.',
    },
    {
      id: 'unrelated-apple-store',
      from: 'Apple <no_reply@email.apple.com>',
      subject: 'Your receipt from Apple.',
      date: '2026-12-12T10:00:00Z',
      snippet: 'Order number: M1234. Goodnotes 6 One-Time Purchase. Total charged: 199.000₫.',
    },
  ];

  const detected = parseSubscriptionsFromEmails(falsePositiveEmails, fixedNow);
  assert.equal(detected.length, 0);
});

test('parseSubscriptionsFromEmails detects genuine recent receipts, confirmed trials, and excludes cancelled plans', () => {
  const fixedNow = new Date(2026, 11, 14);
  const emails: RawEmailRecord[] = [
    {
      id: '1',
      from: 'OpenAI <billing@openai.com>',
      subject: 'Your receipt from OpenAI — ChatGPT Plus',
      date: '2026-12-01T10:00:00Z',
      snippet: 'Thank you for your payment. Amount paid: $20.00 USD.',
    },
    {
      id: '2',
      from: 'Netflix <info@account.netflix.com>',
      subject: 'Hóa đơn thanh toán Netflix hàng tháng',
      date: '2026-12-05T10:00:00Z',
      snippet: 'Thanh toán thành công. Số tiền thanh toán: 260.000₫.',
    },
    {
      id: '3',
      from: 'Spotify <no-reply@spotify.com>',
      subject: 'Your Spotify subscription has been cancelled',
      date: '2026-12-10T10:00:00Z',
      snippet: 'Your Spotify Premium membership canceled successfully.',
    },
    {
      id: '4',
      from: 'Spotify <no-reply@spotify.com>',
      subject: 'Your receipt for Spotify Premium',
      date: '2026-11-25T10:00:00Z',
      snippet: 'Amount paid: 89.000₫',
    },
    {
      id: '5',
      from: 'YouTube <noreply@youtube.com>',
      subject: 'Gói dùng thử của bạn đã bắt đầu — YouTube Premium',
      date: '2026-12-12T10:00:00Z',
      snippet: 'Xác nhận dùng thử YouTube Premium (0₫).',
    },
  ];

  const subs = parseSubscriptionsFromEmails(emails, fixedNow);
  assert.equal(subs.length, 3);

  const chatgpt = subs.find((s) => s.presetKey === 'chatgpt');
  assert.ok(chatgpt);
  assert.equal(chatgpt.priceVnd, 508000);
  assert.equal(chatgpt.currency, 'USD');

  const netflix = subs.find((s) => s.presetKey === 'netflix');
  assert.ok(netflix);
  assert.equal(netflix.priceVnd, 260000);
  assert.equal(netflix.nextBillingDate, '2027-01-05');

  const yt = subs.find((s) => s.presetKey === 'youtube');
  assert.ok(yt);
  assert.equal(yt.isTrial, true);
  assert.equal(yt.priceVnd, 0);

  // Spotify was cancelled on Dec 10, so excluded
  assert.equal(subs.find((s) => s.presetKey === 'spotify'), undefined);
});

test('mergeSyncedSubscriptions preserves manual entries and respects dismissed Gmail IDs', () => {
  const manualGym: Subscription = {
    id: 'manual-gym',
    name: 'Gym California',
    price: 450000,
    currency: 'VND',
    priceVnd: 450000,
    billingCycle: 'monthly',
    nextBillingDate: '2027-01-10',
    category: 'health',
    isTrial: false,
    accentColor: '#34D399',
    presetKey: 'gym',
    source: 'manual',
  };

  const syncedNetflix: Subscription = {
    id: 'gmail-netflix',
    name: 'Netflix',
    price: 260000,
    currency: 'VND',
    priceVnd: 260000,
    billingCycle: 'monthly',
    nextBillingDate: '2027-01-05',
    category: 'entertainment',
    isTrial: false,
    accentColor: '#E50914',
    presetKey: 'netflix',
    source: 'gmail',
  };

  const merged = mergeSyncedSubscriptions([manualGym], [syncedNetflix], ['gmail-netflix']);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].id, 'manual-gym');
});

test('parseSubscriptionsFromEmails detects newly expanded Vietnamese and global brands (FPT Play, Cursor, Canva, CapCut, GrabUnlimited)', () => {
  const fixedNow = new Date(2026, 11, 14);
  const emails: RawEmailRecord[] = [
    {
      id: 'fpt-play-1',
      from: 'FPT Play <billing@fptplay.vn>',
      subject: 'Hóa đơn thanh toán gói FPT Play SMAX',
      date: '2026-12-06T08:00:00Z',
      snippet: 'Thanh toán thành công gói FPT Play SMAX hàng tháng.',
      bodyText:
        'Mã đơn hàng: FPT-9021\nGói FPT Play SMAX\nTổng cộng: 66.000 ₫/tháng (đã bao gồm thuế)\nPhương thức thanh toán: Ví MoMo\nTự động gia hạn vào ngày 6 tháng 1, 2027',
    },
    {
      id: 'cursor-pro-1',
      from: 'Cursor <billing@cursor.com>',
      subject: 'Your receipt from Cursor',
      date: '2026-12-08T08:00:00Z',
      snippet: 'Receipt for Cursor Pro subscription',
      bodyText:
        'Invoice #CUR-4421\nCursor Pro (Monthly)\nAmount paid: $20.00 USD\nPayment method: Visa ending in 1234',
    },
    {
      id: 'canva-pro-1',
      from: 'Canva <no-reply@canva.com>',
      subject: 'Hóa đơn thanh toán Canva Pro của bạn',
      date: '2026-12-03T08:00:00Z',
      snippet: 'Cảm ơn bạn đã thanh toán Canva Pro.',
      bodyText:
        'Mã đơn hàng: CNV-3312\nCanva Pro Hàng tháng\nTổng thanh toán: 150.000 ₫\nTự động gia hạn vào ngày 3 tháng 1, 2027',
    },
    {
      id: 'capcut-pro-1',
      from: 'Google Play <googleplay-noreply@google.com>',
      subject: 'Biên nhận đơn hàng trên Google Play của bạn',
      date: '2026-12-10T08:00:00Z',
      snippet: 'CapCut Pro (Hàng tháng)',
      bodyText:
        'Mã đơn hàng: GPA.5512-1111\nCapCut Pro - Hàng tháng\nTổng cộng: 199.000 ₫ bao gồm thuế\nPhương thức thanh toán: Ví MoMo',
    },
    {
      id: 'grab-unlimited-1',
      from: 'Grab <no-reply@grab.com>',
      subject: 'Hóa đơn gia hạn GrabUnlimited',
      date: '2026-12-09T08:00:00Z',
      snippet: 'Gia hạn GrabUnlimited thành công',
      bodyText:
        'Mã giao dịch: GRB-8821\nGói GrabUnlimited hàng tháng\nSố tiền thanh toán: 49.000 ₫',
    },
  ];

  const detected = parseSubscriptionsFromEmails(emails, fixedNow);
  assert.equal(detected.length, 5);

  const fpt = detected.find((s) => s.presetKey === 'fpt_play');
  assert.ok(fpt);
  assert.equal(fpt.priceVnd, 66000);
  assert.equal(fpt.paymentMethod, 'momo');

  const cursor = detected.find((s) => s.presetKey === 'cursor');
  assert.ok(cursor);
  assert.equal(cursor.currency, 'USD');
  assert.equal(cursor.price, 20);
  assert.equal(cursor.paymentMethod, 'bank_card');

  const canva = detected.find((s) => s.presetKey === 'canva');
  assert.ok(canva);
  assert.equal(canva.priceVnd, 150000);

  const capcut = detected.find((s) => s.presetKey === 'capcut');
  assert.ok(capcut);
  assert.equal(capcut.priceVnd, 199000);

  const grab = detected.find((s) => s.presetKey === 'grab_unlimited');
  assert.ok(grab);
  assert.equal(grab.priceVnd, 49000);
});
