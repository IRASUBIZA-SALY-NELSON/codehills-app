import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { buildTrends, kigaliWeekStart, trendWindowStart } from '../src/modules/admin/admin.trends.js';

// Tuesday 22 Dec 2026, 10:00 Kigali
const NOW = new Date('2026-12-22T08:00:00Z');

describe('Admin overview trends', () => {
  it('starts weeks on Monday 00:00 Kigali time', () => {
    assert.equal(kigaliWeekStart(NOW).toISOString(), '2026-12-20T22:00:00.000Z');
    // Sunday 23:30 Kigali still belongs to the previous week
    assert.equal(kigaliWeekStart(new Date('2026-12-20T21:30:00Z')).toISOString(), '2026-12-13T22:00:00.000Z');
  });

  it('covers twelve weeks ending with the current one', () => {
    const t = buildTrends({ orders: [], users: [], usersBefore: 0, topProducts: [], now: NOW });
    assert.equal(t.weeks.length, 12);
    assert.equal(t.weeks.at(-1).week, '2026-12-21');
    assert.equal(t.weeks[0].week, '2026-10-05');
    assert.equal(trendWindowStart(NOW).toISOString(), '2026-10-04T22:00:00.000Z');
  });

  it('counts orders, leaves cancelled ones out of the value, and keeps a running user total', () => {
    const t = buildTrends({
      now: NOW,
      usersBefore: 10,
      orders: [
        { createdAt: new Date('2026-12-21T09:00:00Z'), totalRwf: 5000, status: 'pending' },
        { createdAt: new Date('2026-12-22T07:00:00Z'), totalRwf: 9000, status: 'cancelled' },
        { createdAt: new Date('2026-12-15T09:00:00Z'), totalRwf: 3000, status: 'fulfilled' },
        { createdAt: new Date('2026-01-01T09:00:00Z'), totalRwf: 1000, status: 'fulfilled' },
      ],
      users: [{ createdAt: new Date('2026-12-15T09:00:00Z') }, { createdAt: new Date('2026-12-22T07:00:00Z') }],
      topProducts: [{ productName: 'Agaseke Basket', quantity: 7 }],
    });
    const last = t.weeks.at(-1);
    const prev = t.weeks.at(-2);
    assert.deepEqual([last.orders, last.valueRwf], [2, 5000]);
    assert.deepEqual([prev.orders, prev.valueRwf], [1, 3000]);
    assert.equal(t.weeks[0].totalUsers, 10);
    assert.equal(prev.totalUsers, 11);
    assert.equal(last.totalUsers, 12);
    assert.deepEqual(t.topProducts, [{ name: 'Agaseke Basket', quantity: 7 }]);
  });
});
