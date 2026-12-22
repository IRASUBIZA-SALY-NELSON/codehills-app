/**
 * Weekly trends for the admin overview charts.
 *
 * Weeks run Monday to Sunday on the Kigali calendar (UTC+2, no daylight
 * saving), so a Sunday-night order lands in the week a Kigali admin expects.
 */

export const TREND_WEEKS = 12;

const DAY_MS = 24 * 60 * 60 * 1000;
const KIGALI_OFFSET_MS = 2 * 60 * 60 * 1000;

/** UTC instant of Monday 00:00 Kigali time for the week containing `date`. */
export function kigaliWeekStart(date) {
  const local = new Date(new Date(date).getTime() + KIGALI_OFFSET_MS);
  const daysSinceMonday = (local.getUTCDay() + 6) % 7;
  const mondayLocal = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - daysSinceMonday * DAY_MS;
  return new Date(mondayLocal - KIGALI_OFFSET_MS);
}

/** First instant of the oldest week in the window. */
export function trendWindowStart(now = new Date(), weeks = TREND_WEEKS) {
  return new Date(kigaliWeekStart(now).getTime() - (weeks - 1) * 7 * DAY_MS);
}

/** "YYYY-MM-DD" of the Kigali Monday a week starts on. */
function weekKey(weekStart) {
  return new Date(weekStart.getTime() + KIGALI_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * @param {object} input
 * @param {{ createdAt: Date, totalRwf: number, status: string }[]} input.orders  orders created in the window
 * @param {{ createdAt: Date }[]} input.users  users created in the window
 * @param {number} input.usersBefore  users created before the window
 * @param {{ productName: string, quantity: number }[]} input.topProducts
 */
export function buildTrends({ orders, users, usersBefore, topProducts, now = new Date(), weeks = TREND_WEEKS }) {
  const start = trendWindowStart(now, weeks);
  const buckets = Array.from({ length: weeks }, (_, i) => {
    const weekStart = new Date(start.getTime() + i * 7 * DAY_MS);
    return { week: weekKey(weekStart), orders: 0, valueRwf: 0, newUsers: 0, totalUsers: 0 };
  });
  const index = (date) => Math.floor((new Date(date).getTime() - start.getTime()) / (7 * DAY_MS));

  for (const order of orders) {
    const bucket = buckets[index(order.createdAt)];
    if (!bucket) continue;
    bucket.orders += 1;
    if (order.status !== 'cancelled') bucket.valueRwf += order.totalRwf ?? 0;
  }
  for (const user of users) {
    const bucket = buckets[index(user.createdAt)];
    if (bucket) bucket.newUsers += 1;
  }
  let running = usersBefore;
  for (const bucket of buckets) {
    running += bucket.newUsers;
    bucket.totalUsers = running;
  }

  return {
    weeks: buckets,
    topProducts: topProducts.map((p) => ({ name: p.productName, quantity: p.quantity })),
  };
}
