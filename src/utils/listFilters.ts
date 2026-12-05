/**
 * Pure search, filter and sort helpers shared by the list screens (Shop,
 * Stories, Events, Map). No React or React Native imports, so they can be
 * unit-tested with `node --test` (see src/utils/__tests__).
 */

/** Lower-cases and strips accents, so "Café" matches "cafe" and "Rwanda" matches "RWANDA". */
export function normalizeText(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * True when every word of the query appears somewhere in the given fields.
 * An empty query matches everything.
 */
export function matchesQuery(fields: (string | null | undefined)[], query: string): boolean {
  const words = normalizeText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = fields.map(normalizeText).join(' ');
  return words.every((w) => haystack.includes(w));
}

// ─── Products ────────────────────────────────────────────────────────────────

export type ProductSort = 'featured' | 'price-asc' | 'price-desc' | 'name';

export type PriceRange = 'all' | 'under-10k' | '10k-20k' | 'over-20k';

export const PRICE_RANGES: { id: PriceRange; label: string; min: number; max: number }[] = [
  { id: 'all', label: 'Any price', min: 0, max: Number.POSITIVE_INFINITY },
  { id: 'under-10k', label: 'Under RWF 10,000', min: 0, max: 9999 },
  { id: '10k-20k', label: 'RWF 10,000–20,000', min: 10000, max: 20000 },
  { id: 'over-20k', label: 'Over RWF 20,000', min: 20001, max: Number.POSITIVE_INFINITY },
];

export interface FilterableProduct {
  id: string;
  name: string;
  shortDescription?: string;
  description?: string;
  category: string;
  priceRwf: number;
  tags?: string[];
  sellerName?: string;
}

export interface ProductFilters {
  query: string;
  category: string; // 'All' for no category filter
  price: PriceRange;
  sort: ProductSort;
}

export const DEFAULT_PRODUCT_FILTERS: ProductFilters = { query: '', category: 'All', price: 'all', sort: 'featured' };

/** Coerces a price that may arrive as a string from the API into a number. */
export function toPrice(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(String(value ?? '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

export function filterProducts<T extends FilterableProduct>(items: T[], f: ProductFilters): T[] {
  const range = PRICE_RANGES.find((r) => r.id === f.price) ?? PRICE_RANGES[0];
  const filtered = items.filter((p) => {
    if (f.category !== 'All' && p.category !== f.category) return false;
    const price = toPrice(p.priceRwf);
    if (price < range.min || price > range.max) return false;
    return matchesQuery([p.name, p.shortDescription, p.description, p.category, p.sellerName, ...(p.tags ?? [])], f.query);
  });
  return sortProducts(filtered, f.sort);
}

/** Stable sort: items that compare equal keep their original (featured) order. */
export function sortProducts<T extends FilterableProduct>(items: T[], sort: ProductSort): T[] {
  const indexed = items.map((item, index) => ({ item, index }));
  const byIndex = (a: { index: number }, b: { index: number }) => a.index - b.index;
  const cmp: Record<ProductSort, (a: { item: T; index: number }, b: { item: T; index: number }) => number> = {
    featured: byIndex,
    'price-asc': (a, b) => toPrice(a.item.priceRwf) - toPrice(b.item.priceRwf) || byIndex(a, b),
    'price-desc': (a, b) => toPrice(b.item.priceRwf) - toPrice(a.item.priceRwf) || byIndex(a, b),
    name: (a, b) => a.item.name.localeCompare(b.item.name, 'en', { sensitivity: 'base' }) || byIndex(a, b),
  };
  return indexed.sort(cmp[sort]).map((x) => x.item);
}

/** Number of filters that differ from the defaults (the sort order does not count). */
export function activeFilterCount(f: ProductFilters): number {
  return (f.query.trim() ? 1 : 0) + (f.category !== 'All' ? 1 : 0) + (f.price !== 'all' ? 1 : 0);
}

// ─── Stories ─────────────────────────────────────────────────────────────────

export type StorySort = 'default' | 'name';

export interface FilterableStory {
  id: string;
  title: string;
  subtitle?: string;
  summary?: string;
  category: string;
  tags?: string[];
  location?: string;
}

export function filterStories<T extends FilterableStory>(
  items: T[],
  opts: { query: string; filter: string; savedIds: string[]; sort: StorySort },
): T[] {
  const out = items.filter((s) => {
    if (opts.filter === 'Saved' && !opts.savedIds.includes(s.id)) return false;
    if (opts.filter !== 'All' && opts.filter !== 'Saved' && s.category !== opts.filter) return false;
    return matchesQuery([s.title, s.subtitle, s.summary, s.category, s.location, ...(s.tags ?? [])], opts.query);
  });
  if (opts.sort === 'name') {
    return out
      .map((item, index) => ({ item, index }))
      .sort((a, b) => a.item.title.localeCompare(b.item.title, 'en', { sensitivity: 'base' }) || a.index - b.index)
      .map((x) => x.item);
  }
  return out;
}

// ─── Events ──────────────────────────────────────────────────────────────────

export interface FilterableEvent {
  id: string;
  title: string;
  category: string;
  location?: string;
  district?: string | null;
  summary?: string;
  /** ISO date or date-time; null when the date is not announced yet. */
  startsAt?: string | null;
  endsAt?: string | null;
  isFree?: boolean | null;
}

export interface EventFilters {
  query: string;
  category: string; // 'All'
  month: string; // 'All' or 'YYYY-MM'
  district: string; // 'All'
  price: 'all' | 'free' | 'paid';
}

export const DEFAULT_EVENT_FILTERS: EventFilters = { query: '', category: 'All', month: 'All', district: 'All', price: 'all' };

/** Parses a date-only ("2027-02-01") or date-time string; returns null when missing or invalid. */
export function parseEventDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  // A bare date is a day in Kigali (UTC+2): treat it as the start of that day there.
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00+02:00` : value;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** An event is past once its end (or, without an end, its start day) is over. */
export function isPastEvent(e: FilterableEvent, now: Date): boolean {
  const end = parseEventDate(e.endsAt) ?? parseEventDate(e.startsAt);
  if (!end) return false; // undated (TBA) events stay listed
  const endOfDay = /^\d{4}-\d{2}-\d{2}$/.test(e.endsAt ?? e.startsAt ?? '') ? end.getTime() + 24 * 3600 * 1000 : end.getTime();
  return endOfDay < now.getTime();
}

/** "YYYY-MM" for the event's start in Kigali time, or null when undated. */
export function eventMonthKey(e: FilterableEvent): string | null {
  const d = parseEventDate(e.startsAt);
  if (!d) return null;
  const kigali = new Date(d.getTime() + 2 * 3600 * 1000);
  return `${kigali.getUTCFullYear()}-${String(kigali.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Upcoming events matching the filters, soonest first; undated (TBA) events go last. */
export function filterEvents<T extends FilterableEvent>(items: T[], f: EventFilters, now: Date): T[] {
  const out = items.filter((e) => {
    if (isPastEvent(e, now)) return false;
    if (f.category !== 'All' && e.category !== f.category) return false;
    if (f.district !== 'All' && e.district !== f.district) return false;
    if (f.month !== 'All' && eventMonthKey(e) !== f.month) return false;
    if (f.price === 'free' && e.isFree !== true) return false;
    if (f.price === 'paid' && e.isFree !== false) return false;
    return matchesQuery([e.title, e.summary, e.category, e.location, e.district], f.query);
  });
  return sortEventsBySoonest(out);
}

export function sortEventsBySoonest<T extends FilterableEvent>(items: T[]): T[] {
  return items
    .map((item, index) => ({ item, index, t: parseEventDate(item.startsAt)?.getTime() ?? Number.POSITIVE_INFINITY }))
    .sort((a, b) => (a.t === b.t ? a.index - b.index : a.t - b.t))
    .map((x) => x.item);
}

// ─── Places ──────────────────────────────────────────────────────────────────

export interface FilterablePlace {
  name: string;
  category: string;
  summary?: string;
  district?: string | null;
  province?: string | null;
  nameRw?: string | null;
}

export function filterPlaces<T extends FilterablePlace>(items: T[], opts: { query: string; category: string }): T[] {
  return items.filter(
    (p) =>
      (opts.category === 'All' || p.category === opts.category) &&
      matchesQuery([p.name, p.nameRw, p.summary, p.category, p.district, p.province], opts.query),
  );
}
