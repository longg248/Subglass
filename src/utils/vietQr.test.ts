import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VIETNAM_BANKS,
  buildDefaultSplitMemo,
  buildVietQrPayload,
  calculatePerPersonShare,
  crc16CcittFalse,
  normalizeSharedMembersCount,
  sanitizeVietQrMemo,
} from './vietQr';
import { mergeSyncedSubscriptions } from './receiptParser';
import type { Subscription } from '../types/subscription';

test('calculatePerPersonShare and normalizeSharedMembersCount compute exact VND splits', () => {
  assert.equal(normalizeSharedMembersCount(undefined), 1);
  assert.equal(normalizeSharedMembersCount(0), 1);
  assert.equal(normalizeSharedMembersCount(50), 20);
  assert.equal(normalizeSharedMembersCount(4), 4);

  assert.equal(calculatePerPersonShare(260000, 4), 65000);
  assert.equal(calculatePerPersonShare(135556, 5), 27111);
  assert.equal(calculatePerPersonShare(89000, 6), 14833);
  assert.equal(calculatePerPersonShare(79000, 1), 79000);
  assert.equal(calculatePerPersonShare(0, 4), 0);
});

test('sanitizeVietQrMemo strips Vietnamese accents into safe ASCII within 50 chars', () => {
  assert.equal(
    sanitizeVietQrMemo('Chia tiền gói Google One · AI Pro (5 TB)'),
    'Chia tien goi Google One AI Pro 5 TB',
  );
  assert.equal(
    buildDefaultSplitMemo('Netflix Gia Đình', 4),
    'Chia tien Netflix Gia Dinh 4 nguoi',
  );
  assert.ok(sanitizeVietQrMemo('A'.repeat(100)).length <= 50);
});

test('buildVietQrPayload produces spec-compliant NAPAS 247 EMVCo VietQR with valid CRC-16', () => {
  const payload = buildVietQrPayload({
    bankBin: '970436', // Vietcombank
    accountNumber: '0123456789',
    amountVnd: 65000,
    memo: 'Chia tiền Netflix 4 người',
  });

  // Starts with Payload Format 000201 + Dynamic Point of Initiation 010212
  assert.ok(payload.startsWith('000201010212'));
  // Contains NAPAS GUID A000000727, Bank BIN 970436, Account 0123456789, Service QRIBFTTA
  assert.ok(payload.includes('0010A000000727'));
  assert.ok(payload.includes('000697043601100123456789'));
  assert.ok(payload.includes('0208QRIBFTTA'));
  // Contains Currency 704 (VND), Amount 65000, Country VN, and sanitized memo
  assert.ok(payload.includes('5303704'));
  assert.ok(payload.includes('540565000'));
  assert.ok(payload.includes('5802VN'));
  assert.ok(payload.includes('Chia tien Netflix 4 nguoi'));

  // Verify CRC-16/CCITT-FALSE checksum matches last 4 hex characters
  const bodyWithoutCrc = payload.slice(0, -4);
  const trailingCrc = payload.slice(-4);
  assert.ok(bodyWithoutCrc.endsWith('6304'));
  assert.equal(trailingCrc, crc16CcittFalse(bodyWithoutCrc));
  assert.equal(VIETNAM_BANKS.length >= 15, true);

  // Invalid bank/account throws clear error
  assert.throws(() =>
    buildVietQrPayload({ bankBin: '123', accountNumber: '12', amountVnd: 10000 }),
  );
});

test('mergeSyncedSubscriptions preserves user-configured sharedMembersCount on Gmail re-sync', () => {
  const existingShared: Subscription = {
    id: 'gmail-google_one-ai-pro-5tb',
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
    sharedMembersCount: 5,
  };

  const refreshedFromGmail: Subscription = {
    ...existingShared,
    sharedMembersCount: undefined,
  };

  const merged = mergeSyncedSubscriptions([existingShared], [refreshedFromGmail]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].sharedMembersCount, 5);
});
