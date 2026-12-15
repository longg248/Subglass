import test from 'node:test';
import assert from 'node:assert/strict';
import type { ConnectedGoogleAccount, Subscription } from '../types/subscription';
import {
  aggregateAccountSubscriptions,
  formatShortAccountHandle,
  getAccountInitial,
  getSubscriptionCompositeKey,
  removeConnectedAccount,
  resolveSelectedAccountFilter,
  tagAccountSubscriptions,
  upsertConnectedAccount,
} from './multiAccount';
import { mergeSyncedSubscriptions } from './receiptParser';
import { calculateSpendSummary } from './subscriptionLogic';

const ACC_PERSONAL: ConnectedGoogleAccount = {
  uid: 'uid-personal',
  email: 'long.personal@gmail.com',
  displayName: 'Long Nguyễn',
};

const ACC_WORK: ConnectedGoogleAccount = {
  uid: 'uid-work',
  email: 'long.work@company.com',
  displayName: 'Long Work',
};

function makeSub(overrides: Partial<Subscription> = {}): Subscription {
  return {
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
    ...overrides,
  };
}

test('upsertConnectedAccount adds multiple distinct Google accounts and deduplicates by uid or email', () => {
  let list: ConnectedGoogleAccount[] = [];
  list = upsertConnectedAccount(list, ACC_PERSONAL);
  list = upsertConnectedAccount(list, ACC_WORK);
  assert.equal(list.length, 2);

  // Re-authenticating the same account with updated sync metadata updates in place
  list = upsertConnectedAccount(list, {
    uid: 'uid-personal',
    email: 'LONG.PERSONAL@GMAIL.COM',
    lastSyncedAt: '2026-12-14T10:00:00.000Z',
    lastScannedEmailsCount: 24,
  });
  assert.equal(list.length, 2);
  assert.equal(list[0].lastScannedEmailsCount, 24);
  assert.equal(list[0].displayName, 'Long Nguyễn');
});

test('aggregateAccountSubscriptions merges same-service plans across two Google accounts without ID collisions', () => {
  const accounts = [ACC_PERSONAL, ACC_WORK];
  const personalSubs = tagAccountSubscriptions(
    [makeSub({ price: 135556, priceVnd: 135556 })],
    ACC_PERSONAL,
  );
  const workSubs = tagAccountSubscriptions(
    [
      makeSub({
        name: 'Google One (2 TB)',
        price: 225000,
        priceVnd: 225000,
      }),
      makeSub({
        id: 'gmail-chatgpt',
        name: 'ChatGPT Plus',
        price: 20,
        currency: 'USD',
        priceVnd: 508000,
        category: 'work_ai',
        presetKey: 'chatgpt',
      }),
    ],
    ACC_WORK,
  );

  const byAccount: Record<string, Subscription[]> = {
    [ACC_PERSONAL.uid]: personalSubs,
    [ACC_WORK.uid]: workSubs,
  };

  const mergedAll = aggregateAccountSubscriptions(accounts, byAccount, 'all');
  assert.equal(mergedAll.length, 3);

  // Composite keys stay unique even though both accounts share the same gmail subscription ID
  const compositeKeys = new Set(mergedAll.map((s) => getSubscriptionCompositeKey(s)));
  assert.equal(compositeKeys.size, 3);

  // Combined monthly total sums across both Google accounts
  const summary = calculateSpendSummary(mergedAll);
  assert.equal(summary.monthlyTotalVnd, 135556 + 225000 + 508000);

  // Filtering to a single Google account isolates only its subscriptions
  const personalOnly = aggregateAccountSubscriptions(accounts, byAccount, ACC_PERSONAL.uid);
  assert.equal(personalOnly.length, 1);
  assert.equal(personalOnly[0].accountEmail, 'long.personal@gmail.com');

  const workOnly = aggregateAccountSubscriptions(accounts, byAccount, ACC_WORK.uid);
  assert.equal(workOnly.length, 2);
  assert.equal(workOnly[0].accountEmail, 'long.work@company.com');
});

test('removeConnectedAccount and resolveSelectedAccountFilter fall back cleanly to all', () => {
  const accounts = [ACC_PERSONAL, ACC_WORK];
  assert.equal(resolveSelectedAccountFilter(accounts, ACC_WORK.uid), ACC_WORK.uid);

  const afterRemove = removeConnectedAccount(accounts, ACC_WORK.uid);
  assert.equal(afterRemove.length, 1);
  assert.equal(afterRemove[0].uid, ACC_PERSONAL.uid);
  assert.equal(resolveSelectedAccountFilter(afterRemove, ACC_WORK.uid), 'all');
});

test('re-syncing one Google account preserves its manual items and Family Plan split while leaving other accounts untouched', () => {
  const existingPersonal = tagAccountSubscriptions(
    [
      makeSub({ sharedMembersCount: 4 }),
      makeSub({
        id: 'manual-gym',
        name: 'California Gym',
        source: 'manual',
        category: 'health',
        presetKey: undefined,
        price: 500000,
        priceVnd: 500000,
      }),
    ],
    ACC_PERSONAL,
  );

  const resyncedPersonal = tagAccountSubscriptions(
    mergeSyncedSubscriptions(existingPersonal, [makeSub({ price: 140000, priceVnd: 140000 })]),
    ACC_PERSONAL,
  );

  assert.equal(resyncedPersonal.length, 2);
  const googleOne = resyncedPersonal.find((s) => s.id === 'gmail-google_one-ai-pro-5tb');
  assert.equal(googleOne?.priceVnd, 140000);
  assert.equal(googleOne?.sharedMembersCount, 4);
  assert.equal(googleOne?.accountEmail, ACC_PERSONAL.email);
  assert.ok(resyncedPersonal.some((s) => s.id === 'manual-gym'));
});

test('formatShortAccountHandle and getAccountInitial produce compact, safe labels', () => {
  assert.equal(formatShortAccountHandle('long2482008@gmail.com'), 'long2482008');
  assert.equal(
    formatShortAccountHandle('very.long.corporate.email.address@company.com'),
    'very.long.corpo…',
  );
  assert.equal(formatShortAccountHandle(null), '');
  assert.equal(getAccountInitial(ACC_PERSONAL), 'L');
  assert.equal(getAccountInitial({ email: 'anh@gmail.com', displayName: null }), 'A');
});
