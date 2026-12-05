// Run with: npm test  (node --experimental-strip-types --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeText,
  matchesQuery,
  filterProducts,
  sortProducts,
  activeFilterCount,
  toPrice,
  DEFAULT_PRODUCT_FILTERS,
  filterStories,
  filterEvents,
  isPastEvent,
  eventMonthKey,
  parseEventDate,
  DEFAULT_EVENT_FILTERS,
  filterPlaces,
} from '../listFilters.ts';

const products = [
  { id: 'a', name: 'Imigongo Art', category: 'Art', priceRwf: 15000, tags: ['Kirehe'], sellerName: 'CodeHills' },
  { id: 'b', name: 'Rwandan Coffee', category: 'Food & Drinks', priceRwf: 8000, tags: ['Arabica'] },
  { id: 'c', name: 'Traditional Basket', category: 'Handicrafts', priceRwf: 12000, shortDescription: 'Agaseke' },
  { id: 'd', name: 'Highland Tea', category: 'Food & Drinks', priceRwf: '6000' },
  { id: 'e', name: 'traditional T-Shirt', category: 'Handicrafts', priceRwf: 25000 },
  { id: 'f', name: 'Café Mug', category: 'Handicrafts', priceRwf: 20000 },
];
const ids = (xs) => xs.map((x) => x.id);

test('normalizeText strips accents, case and spaces', () => {
  assert.equal(normalizeText('  Café RWANDA '), 'cafe rwanda');
  assert.equal(normalizeText(null), '');
});

test('matchesQuery needs every word, in any field, any order', () => {
  assert.ok(matchesQuery(['Traditional Basket', 'Agaseke'], 'agaseke basket'));
  assert.ok(!matchesQuery(['Traditional Basket'], 'basket coffee'));
  assert.ok(matchesQuery(['x'], '   '));
});

test('toPrice handles numbers, numeric strings and junk', () => {
  assert.equal(toPrice(1200), 1200);
  assert.equal(toPrice('RWF 6,000'), 6000);
  assert.equal(toPrice(undefined), 0);
});

test('category, price range and search combine', () => {
  const f = { ...DEFAULT_PRODUCT_FILTERS, category: 'Handicrafts', price: '10k-20k', query: 'cafe' };
  assert.deepEqual(ids(filterProducts(products, f)), ['f']);
  assert.deepEqual(ids(filterProducts(products, { ...DEFAULT_PRODUCT_FILTERS, price: 'under-10k' })), ['b', 'd']);
  assert.deepEqual(ids(filterProducts(products, { ...DEFAULT_PRODUCT_FILTERS, price: 'over-20k' })), ['e']);
});

test('price boundaries: 10,000 and 20,000 belong to the middle range', () => {
  const edge = [
    { id: 'x', name: 'x', category: 'Art', priceRwf: 9999 },
    { id: 'y', name: 'y', category: 'Art', priceRwf: 10000 },
    { id: 'z', name: 'z', category: 'Art', priceRwf: 20000 },
    { id: 'w', name: 'w', category: 'Art', priceRwf: 20001 },
  ];
  assert.deepEqual(ids(filterProducts(edge, { ...DEFAULT_PRODUCT_FILTERS, price: '10k-20k' })), ['y', 'z']);
});

test('sorting: price both ways (string prices too), A-Z case-insensitive, featured keeps order', () => {
  assert.deepEqual(ids(sortProducts(products, 'price-asc')), ['d', 'b', 'c', 'a', 'f', 'e']);
  assert.deepEqual(ids(sortProducts(products, 'price-desc')), ['e', 'f', 'a', 'c', 'b', 'd']);
  assert.deepEqual(ids(sortProducts(products, 'name')), ['f', 'd', 'a', 'b', 'c', 'e']);
  assert.deepEqual(ids(sortProducts(products, 'featured')), ids(products));
});

test('sorting does not mutate the input', () => {
  const copy = [...products];
  sortProducts(products, 'price-desc');
  assert.deepEqual(products, copy);
});

test('activeFilterCount ignores sort and empty search', () => {
  assert.equal(activeFilterCount({ ...DEFAULT_PRODUCT_FILTERS, sort: 'name', query: '  ' }), 0);
  assert.equal(activeFilterCount({ query: 'x', category: 'Art', price: 'over-20k', sort: 'featured' }), 3);
});

const stories = [
  { id: 's1', title: 'Umuganura', category: 'Traditions', tags: ['harvest'], location: 'Nyanza' },
  { id: 's2', title: 'Agaseke', category: 'Artisans', summary: 'Weaving peace' },
  { id: 's3', title: 'inyambo', category: 'Heritage' },
];

test('stories: category, saved and search combine; A-Z sort', () => {
  assert.deepEqual(ids(filterStories(stories, { query: '', filter: 'Saved', savedIds: ['s2'], sort: 'default' })), ['s2']);
  assert.deepEqual(ids(filterStories(stories, { query: 'harvest', filter: 'Traditions', savedIds: [], sort: 'default' })), ['s1']);
  assert.deepEqual(ids(filterStories(stories, { query: 'nyanza', filter: 'All', savedIds: [], sort: 'default' })), ['s1']);
  assert.deepEqual(ids(filterStories(stories, { query: '', filter: 'All', savedIds: [], sort: 'name' })), ['s2', 's3', 's1']);
});

const now = new Date('2026-12-05T10:00:00+02:00');
const events = [
  { id: 'past', title: 'Old', category: 'Festival', startsAt: '2026-11-01' },
  { id: 'today', title: 'Today', category: 'Culture', startsAt: '2026-12-05', district: 'Gasabo', isFree: true },
  { id: 'feb', title: 'Tour du Rwanda', category: 'Sport', startsAt: '2027-02-21T09:00:00+02:00', district: 'Nyarugenge', isFree: true },
  { id: 'tba', title: 'Kwita Izina', category: 'Culture', startsAt: null, district: 'Musanze' },
  { id: 'jan', title: 'Expo', category: 'Business', startsAt: '2027-01-10', endsAt: '2027-01-20', isFree: false },
  { id: 'running', title: 'Running fair', category: 'Business', startsAt: '2026-11-30', endsAt: '2026-12-08' },
];

test('events: past hidden, ongoing kept, soonest first, TBA last', () => {
  assert.deepEqual(ids(filterEvents(events, DEFAULT_EVENT_FILTERS, now)), ['running', 'today', 'jan', 'feb', 'tba']);
});

test('events: an event on today\'s date is not past until the day ends', () => {
  assert.equal(isPastEvent({ startsAt: '2026-12-05' }, now), false);
  assert.equal(isPastEvent({ startsAt: '2026-12-04' }, now), true);
});

test('events: month, district, free/paid and category combine', () => {
  assert.deepEqual(ids(filterEvents(events, { ...DEFAULT_EVENT_FILTERS, month: '2027-02' }, now)), ['feb']);
  assert.deepEqual(ids(filterEvents(events, { ...DEFAULT_EVENT_FILTERS, district: 'Musanze' }, now)), ['tba']);
  assert.deepEqual(ids(filterEvents(events, { ...DEFAULT_EVENT_FILTERS, price: 'free' }, now)), ['today', 'feb']);
  assert.deepEqual(ids(filterEvents(events, { ...DEFAULT_EVENT_FILTERS, price: 'paid' }, now)), ['jan']);
  assert.deepEqual(ids(filterEvents(events, { ...DEFAULT_EVENT_FILTERS, category: 'Business', query: 'expo' }, now)), ['jan']);
});

test('events: month key uses Kigali time and bad dates are ignored', () => {
  assert.equal(eventMonthKey({ startsAt: '2027-01-31T23:30:00Z' }), '2027-02');
  assert.equal(eventMonthKey({ startsAt: null }), null);
  assert.equal(parseEventDate('not a date'), null);
});

test('places: category and accent-insensitive search on Kinyarwanda names', () => {
  const places = [
    { name: 'Nyungwe Forest', category: 'Nature', district: 'Nyamagabe' },
    { name: "King's Palace Museum", nameRw: 'Ingoro y’Umwami', category: 'Culture', district: 'Nyanza' },
  ];
  assert.equal(filterPlaces(places, { query: 'nyanza', category: 'All' }).length, 1);
  assert.equal(filterPlaces(places, { query: 'umwami', category: 'Culture' }).length, 1);
  assert.equal(filterPlaces(places, { query: '', category: 'Lakes' }).length, 0);
});
