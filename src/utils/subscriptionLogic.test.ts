import test from 'node:test';
import assert from 'node:assert/strict';
import {
  USD_TO_VND_RATE,
  calculateCategoryBreakdown,
  calculatePotentialSavings,
  calculateSpendSummary,
  convertToVnd,
  createInitialSubscriptions,
  formatCountdownLabel,
  formatVnd,
  getDaysUntilRenewal,
  getMonthlyVnd,
  getMostExpensiveSubscription,
  getUpcomingSubscriptions,
  getYearlyVnd,
  validateSubscriptionInput,
} from './subscriptionLogic';

test('convertToVnd converts USD using 25,400 rate and keeps VND rounded', () => {
  assert.equal(USD_TO_VND_RATE, 25400);
  assert.equal(convertToVnd(20, 'USD'), 508000);
  assert.equal(convertToVnd(9.99, 'USD'), 253746);
  assert.equal(convertToVnd(260000, 'VND'), 260000);
  assert.equal(convertToVnd(-10, 'USD'), 0);
});

test('formatVnd formats Vietnamese currency with dot separators and ₫ symbol', () => {
  assert.equal(formatVnd(0), '0₫');
  assert.equal(formatVnd(79000), '79.000₫');
  assert.equal(formatVnd(260000), '260.000₫');
  assert.equal(formatVnd(11232000), '11.232.000₫');
});

test('monthly and yearly normalization handles both cycles accurately', () => {
  assert.equal(getMonthlyVnd({ priceVnd: 260000, billingCycle: 'monthly' }), 260000);
  assert.equal(getYearlyVnd({ priceVnd: 260000, billingCycle: 'monthly' }), 3120000);
  assert.equal(getMonthlyVnd({ priceVnd: 1200000, billingCycle: 'yearly' }), 100000);
  assert.equal(getYearlyVnd({ priceVnd: 1200000, billingCycle: 'yearly' }), 1200000);
});

test('seed subscriptions compute expected totals, upcoming window, and countdown labels', () => {
  const fixedNow = new Date(2026, 11, 14); // 2026-12-14
  const seeds = createInitialSubscriptions(fixedNow);
  assert.equal(seeds.length, 5);

  const summary = calculateSpendSummary(seeds);
  // 508,000 + 260,000 + 89,000 + 79,000 + 0 = 936,000
  assert.equal(summary.monthlyTotalVnd, 936000);
  assert.equal(summary.yearlyTotalVnd, 11232000);
  assert.equal(summary.trialCount, 1);

  const upcoming = getUpcomingSubscriptions(seeds, 7, fixedNow);
  assert.equal(upcoming.length, 3);
  assert.equal(upcoming[0].name, 'YouTube Premium');
  assert.equal(upcoming[0].daysLeft, 2);
  assert.equal(upcoming[0].isTrial, true);
  assert.equal(upcoming[1].name, 'Spotify Family');
  assert.equal(upcoming[1].daysLeft, 4);
  assert.equal(upcoming[2].name, 'ChatGPT Plus');
  assert.equal(upcoming[2].daysLeft, 6);

  assert.equal(getDaysUntilRenewal('2026-12-14', fixedNow), 0);
  assert.equal(formatCountdownLabel(0), 'Hôm nay');
  assert.equal(formatCountdownLabel(1), 'Ngày mai');
  assert.equal(formatCountdownLabel(5), 'Còn 5 ngày');
  assert.equal(formatCountdownLabel(-2), 'Quá hạn 2 ngày');
});

test('analytics breakdown, most expensive, and potential savings work accurately', () => {
  const fixedNow = new Date(2026, 11, 14);
  const seeds = createInitialSubscriptions(fixedNow);

  const breakdown = calculateCategoryBreakdown(seeds);
  assert.equal(breakdown[0].category, 'work_ai');
  assert.equal(breakdown[0].monthlyVnd, 508000);
  assert.equal(breakdown[1].category, 'entertainment');
  assert.equal(breakdown[1].monthlyVnd, 349000);
  assert.equal(breakdown[2].category, 'storage');
  assert.equal(breakdown[2].monthlyVnd, 79000);
  assert.equal(breakdown[3].category, 'health');
  assert.equal(breakdown[3].monthlyVnd, 0);

  const mostExpensive = getMostExpensiveSubscription(seeds);
  assert.ok(mostExpensive);
  assert.equal(mostExpensive.name, 'ChatGPT Plus');

  const savings = calculatePotentialSavings(seeds);
  assert.equal(savings.eligibleMonthlyCount, 4);
  assert.equal(savings.upcomingTrialCount, 1);
  assert.ok(savings.annualSwitchSavingsVnd > 1000000);
  assert.equal(savings.topCategoryLabel, 'Công việc & AI');
});

test('validateSubscriptionInput rejects empty names, invalid prices, and invalid dates', () => {
  const emptyResult = validateSubscriptionInput({
    name: '   ',
    price: '',
    currency: 'VND',
    billingCycle: 'monthly',
    nextBillingDate: 'invalid',
    category: 'entertainment',
    isTrial: false,
    sharedMembersCount: 1,
  });
  assert.equal(emptyResult.valid, false);
  assert.ok(emptyResult.errors.name);
  assert.ok(emptyResult.errors.price);
  assert.ok(emptyResult.errors.nextBillingDate);

  const zeroNonTrial = validateSubscriptionInput({
    name: 'Netflix',
    price: '0',
    currency: 'VND',
    billingCycle: 'monthly',
    nextBillingDate: '2026-12-20',
    category: 'entertainment',
    isTrial: false,
    sharedMembersCount: 1,
  });
  assert.equal(zeroNonTrial.valid, false);
  assert.ok(zeroNonTrial.errors.price);

  const zeroTrial = validateSubscriptionInput({
    name: 'YouTube Premium',
    price: '0',
    currency: 'VND',
    billingCycle: 'monthly',
    nextBillingDate: '2026-12-20',
    category: 'entertainment',
    isTrial: true,
    sharedMembersCount: 1,
  });
  assert.equal(zeroTrial.valid, true);
});

test('resolveBrandKey matches preset keys and custom Vietnamese/English service names across 45 brands', async () => {
  const { resolveBrandKey, filterServicePresets } = await import('./brandMatch');
  const { SERVICE_PRESETS } = await import('../data/presets');

  assert.ok(SERVICE_PRESETS.length >= 40);
  assert.equal(resolveBrandKey('Netflix 4K'), 'netflix');
  assert.equal(resolveBrandKey('Spotify Family'), 'spotify');
  assert.equal(resolveBrandKey('YouTube Premium'), 'youtube');
  assert.equal(resolveBrandKey('iCloud+ 200GB'), 'icloud');
  assert.equal(resolveBrandKey('ChatGPT Plus'), 'chatgpt');
  assert.equal(resolveBrandKey('VieON VIP'), 'vieon');
  assert.equal(resolveBrandKey('FPT Play SMAX'), 'fpt_play');
  assert.equal(resolveBrandKey('Galaxy Play Mobile'), 'galaxy_play');
  assert.equal(resolveBrandKey('TV360 VIP'), 'tv360');
  assert.equal(resolveBrandKey('Truyền hình K+'), 'k_plus');
  assert.equal(resolveBrandKey('CapCut Pro'), 'capcut');
  assert.equal(resolveBrandKey('Canva Pro'), 'canva');
  assert.equal(resolveBrandKey('Cursor Pro'), 'cursor');
  assert.equal(resolveBrandKey('GitHub Copilot Pro'), 'github_copilot');
  assert.equal(resolveBrandKey('Perplexity Pro'), 'perplexity');
  assert.equal(resolveBrandKey('Midjourney Standard'), 'midjourney');
  assert.equal(resolveBrandKey('Adobe Creative Cloud'), 'adobe');
  assert.equal(resolveBrandKey('Figma Professional'), 'figma');
  assert.equal(resolveBrandKey('Duolingo Super'), 'duolingo');
  assert.equal(resolveBrandKey('ELSA Speak Pro'), 'elsa');
  assert.equal(resolveBrandKey('Grammarly Premium'), 'grammarly');
  assert.equal(resolveBrandKey('Zoom Pro'), 'zoom');
  assert.equal(resolveBrandKey('LinkedIn Premium'), 'linkedin');
  assert.equal(resolveBrandKey('TeraBox Premium 2TB'), 'terabox');
  assert.equal(resolveBrandKey('NordVPN Plus'), 'nordvpn');
  assert.equal(resolveBrandKey('GrabUnlimited'), 'grab_unlimited');
  assert.equal(resolveBrandKey('PlayStation Plus Extra'), 'playstation');
  assert.equal(resolveBrandKey('Xbox Game Pass Ultimate'), 'xbox_game_pass');
  assert.equal(resolveBrandKey('Strava Summit'), 'strava');
  assert.equal(resolveBrandKey('Calm Premium'), 'calm');
  assert.equal(resolveBrandKey('Apple Fitness+'), 'apple_fitness');
  assert.equal(resolveBrandKey('Custom Local Club'), null);

  // Instant Vietnamese/English preset search
  const fptMatches = filterServicePresets(SERVICE_PRESETS, 'fpt');
  assert.ok(fptMatches.some((p) => p.key === 'fpt_play'));
  const capcutMatches = filterServicePresets(SERVICE_PRESETS, 'capcut');
  assert.ok(capcutMatches.some((p) => p.key === 'capcut'));
  const grabMatches = filterServicePresets(SERVICE_PRESETS, 'grab');
  assert.ok(grabMatches.some((p) => p.key === 'grab_unlimited'));
  const emptyQueryMatches = filterServicePresets(SERVICE_PRESETS, '   ');
  assert.equal(emptyQueryMatches.length, SERVICE_PRESETS.length);
});

test('toggleGlassTheme toggles between dark and light Liquid Glass themes', async () => {
  const { toggleGlassTheme } = await import('./storage');
  assert.equal(toggleGlassTheme('dark'), 'light');
  assert.equal(toggleGlassTheme('light'), 'dark');
});

