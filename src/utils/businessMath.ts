/**
 * Pricing and break-even maths for the business toolkit. Amounts are in RWF.
 * Self-contained (no imports) so Node's test runner can load it directly.
 */

export interface UnitCostInput {
  /** Materials for one unit. */
  materialsRwf: number;
  /** Labour for one unit (your time counts too). */
  labourRwf: number;
  /** Monthly fixed costs: rent, transport, phone, market fees… */
  monthlyFixedRwf: number;
  /** Units you expect to make in a month. */
  unitsPerMonth: number;
}

export interface PriceResult {
  variableCostRwf: number;
  fixedShareRwf: number;
  unitCostRwf: number;
  priceRwf: number;
  profitPerUnitRwf: number;
}

export interface BreakEvenResult {
  /** Profit on each unit after its own materials and labour. */
  contributionRwf: number;
  /** Units a month to cover fixed costs; null when each sale loses money. */
  unitsPerMonth: number | null;
  revenueRwf: number | null;
}

const num = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);

/** Rounds up to a price a customer can pay easily (nearest 100 RWF, 500 from 10,000). */
export function roundPrice(rwf: number): number {
  const step = rwf >= 10_000 ? 500 : 100;
  return Math.ceil(num(rwf) / step) * step;
}

/** Cost of one unit and a suggested price for a margin given in percent. */
export function suggestPrice(input: UnitCostInput, marginPercent: number): PriceResult {
  const variableCostRwf = num(input.materialsRwf) + num(input.labourRwf);
  const units = Math.max(1, Math.floor(num(input.unitsPerMonth)));
  const fixedShareRwf = num(input.monthlyFixedRwf) / units;
  const unitCostRwf = variableCostRwf + fixedShareRwf;
  const priceRwf = roundPrice(unitCostRwf * (1 + num(marginPercent) / 100));
  return {
    variableCostRwf: Math.round(variableCostRwf),
    fixedShareRwf: Math.round(fixedShareRwf),
    unitCostRwf: Math.round(unitCostRwf),
    priceRwf,
    profitPerUnitRwf: Math.round(priceRwf - unitCostRwf),
  };
}

/** How many units a month cover the fixed costs at a given price. */
export function breakEven(priceRwf: number, variableCostRwf: number, monthlyFixedRwf: number): BreakEvenResult {
  const contributionRwf = num(priceRwf) - num(variableCostRwf);
  if (contributionRwf <= 0) return { contributionRwf: Math.round(contributionRwf), unitsPerMonth: null, revenueRwf: null };
  const unitsPerMonth = Math.ceil(num(monthlyFixedRwf) / contributionRwf);
  return { contributionRwf: Math.round(contributionRwf), unitsPerMonth, revenueRwf: Math.round(unitsPerMonth * num(priceRwf)) };
}

/** Parses what the owner typed ("12,500", "12 500") into a whole number of RWF. */
export function parseRwf(text: string): number {
  const n = Number(String(text).replace(/[^\d]/g, ''));
  return Number.isFinite(n) ? n : 0;
}
