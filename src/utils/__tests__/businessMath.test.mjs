import { test } from 'node:test';
import assert from 'node:assert/strict';
import { breakEven, parseRwf, roundPrice, suggestPrice } from '../businessMath.ts';

test('roundPrice rounds up to friendly amounts', () => {
  assert.equal(roundPrice(4_310), 4_400);
  assert.equal(roundPrice(4_400), 4_400);
  assert.equal(roundPrice(12_010), 12_500);
  assert.equal(roundPrice(-5), 0);
  assert.equal(roundPrice(NaN), 0);
});

test('suggestPrice spreads fixed costs and adds the margin', () => {
  const r = suggestPrice({ materialsRwf: 2_000, labourRwf: 1_000, monthlyFixedRwf: 30_000, unitsPerMonth: 60 }, 30);
  assert.equal(r.variableCostRwf, 3_000);
  assert.equal(r.fixedShareRwf, 500);
  assert.equal(r.unitCostRwf, 3_500);
  assert.equal(r.priceRwf, 4_600); // 3,500 × 1.3 = 4,550 → 4,600
  assert.equal(r.profitPerUnitRwf, 1_100);
});

test('suggestPrice copes with empty or zero inputs', () => {
  const r = suggestPrice({ materialsRwf: 0, labourRwf: 0, monthlyFixedRwf: 10_000, unitsPerMonth: 0 }, 0);
  assert.equal(r.fixedShareRwf, 10_000);
  assert.equal(r.priceRwf, 10_000);
});

test('breakEven counts units and revenue, and flags loss-making prices', () => {
  assert.deepEqual(breakEven(5_000, 3_000, 30_000), { contributionRwf: 2_000, unitsPerMonth: 15, revenueRwf: 75_000 });
  assert.deepEqual(breakEven(5_000, 3_000, 31_000), { contributionRwf: 2_000, unitsPerMonth: 16, revenueRwf: 80_000 });
  assert.equal(breakEven(3_000, 3_000, 30_000).unitsPerMonth, null);
  assert.equal(breakEven(5_000, 3_000, 0).unitsPerMonth, 0);
});

test('parseRwf reads typed amounts', () => {
  assert.equal(parseRwf('12,500'), 12_500);
  assert.equal(parseRwf('RWF 3 000'), 3_000);
  assert.equal(parseRwf(''), 0);
});
