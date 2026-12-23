import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  COUPON_PLACEHOLDER,
  PLANS,
  defaultJoinProgress,
  discountedPrice,
  exploredCount,
  hasRealCoupon,
  isUnlocked,
  markFeature,
} from '../codeHills.ts';

test('prices with the code match what NTS published', () => {
  const byKey = Object.fromEntries(PLANS.map((p) => [p.key, p]));
  assert.equal(byKey.student.priceRwf, 60000);
  assert.equal(discountedPrice(byKey.student), 51000);
  assert.equal(byKey.institution.priceRwf, 2500000);
  assert.equal(discountedPrice(byKey.institution), 2250000);
});

test('the offer unlocks after three different features', () => {
  let p = defaultJoinProgress;
  p = markFeature(p, 'stories');
  p = markFeature(p, 'stories');
  p = markFeature(p, 'places');
  assert.equal(exploredCount(p), 2);
  assert.equal(isUnlocked(p), false);
  p = markFeature(p, 'shop');
  assert.equal(isUnlocked(p), true);
});

test('marking a feature twice returns the same object', () => {
  const p = markFeature(defaultJoinProgress, 'business');
  assert.equal(markFeature(p, 'business'), p);
});

test('the placeholder and empty text do not count as a coupon', () => {
  assert.equal(hasRealCoupon(COUPON_PLACEHOLDER), false);
  assert.equal(hasRealCoupon('  '), false);
  assert.equal(hasRealCoupon('NTS-ABC123'), true);
});
