/**
 * Checks the researched content files the seed uses (and the app bundles).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const load = (rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
const APP_COPY = new URL('../../../src/data/content/', import.meta.url);

// Rwanda's bounding box, with a small margin.
const inRwanda = (lat, lng) => lat > -2.9 && lat < -1.0 && lng > 28.8 && lng < 31.0;
const isUrl = (u) => typeof u === 'string' && /^https:\/\//.test(u);
const DISTRICTS = new Set(('Gasabo Kicukiro Nyarugenge Bugesera Gatsibo Kayonza Kirehe Ngoma Nyagatare Rwamagana ' +
  'Burera Gakenke Gicumbi Musanze Rulindo Gisagara Huye Kamonyi Muhanga Nyamagabe Nyanza Nyaruguru Ruhango ' +
  'Karongi Ngororero Nyabihu Nyamasheke Rubavu Rusizi Rutsiro').split(' '));
const OPEN_LICENSES = /^(CC0|CC BY(-SA)? \d\.\d|Public domain)/i;

function checkImage(item) {
  if (!item.image) return;
  assert.ok(isUrl(item.image.imageUrl), `${item.id}: image URL`);
  assert.ok(item.image.author, `${item.id}: image author`);
  assert.match(item.image.license, OPEN_LICENSES, `${item.id}: licence`);
  assert.ok(isUrl(item.image.commonsPage ?? item.image.sourceUrl), `${item.id}: licence source page`);
}

describe('content data: places', () => {
  const places = load('../prisma/data/places.json');

  it('matches the copy bundled in the app', { skip: !existsSync(APP_COPY) }, () => {
    assert.deepEqual(load(new URL('places.json', APP_COPY)), places);
  });

  it('has unique ids, valid categories and coordinates inside Rwanda', () => {
    assert.equal(new Set(places.map((p) => p.id)).size, places.length);
    for (const p of places) {
      assert.ok(['Nature', 'Lakes', 'Culture', 'City'].includes(p.category), `${p.id}: category`);
      assert.ok(inRwanda(p.latitude, p.longitude), `${p.id}: coordinates`);
      assert.ok(DISTRICTS.has(p.district), `${p.id}: district "${p.district}"`);
      assert.ok(p.summary && p.description, `${p.id}: text`);
    }
  });

  it('cites sources and credits every photo', () => {
    for (const p of places) {
      assert.ok(p.factSources.length > 0 && p.factSources.every(isUrl), `${p.id}: sources`);
      checkImage(p);
    }
  });
});

describe('content data: events', () => {
  const events = load('../prisma/data/events.json');
  const CATEGORIES = ['Festival', 'Coffee', 'Culture', 'Holiday', 'Business', 'Sport', 'Commemoration'];

  it('matches the copy bundled in the app', { skip: !existsSync(APP_COPY) }, () => {
    assert.deepEqual(load(new URL('events.json', APP_COPY)), events);
  });

  it('has unique ids, known categories and consistent dates', () => {
    assert.equal(new Set(events.map((e) => e.id)).size, events.length);
    for (const e of events) {
      assert.ok(CATEGORIES.includes(e.category), `${e.id}: category`);
      assert.ok(['confirmed', 'recurring', 'tba'].includes(e.dateStatus), `${e.id}: dateStatus`);
      if (e.dateStatus === 'tba') assert.equal(e.startDate, null, `${e.id}: tba has no date`);
      if (e.dateStatus === 'confirmed') assert.ok(e.startDate, `${e.id}: confirmed has a date`);
      if (e.startDate && e.endDate) assert.ok(new Date(e.endDate) >= new Date(e.startDate.slice(0, 10)), `${e.id}: end after start`);
      if (e.startDate) {
        const y = Number(e.startDate.slice(0, 4));
        assert.ok(y === 2026 || y === 2027, `${e.id}: within Dec 2026 – Dec 2027`);
      }
      if (e.latitude != null) assert.ok(inRwanda(e.latitude, e.longitude), `${e.id}: coordinates`);
      if (e.district != null) assert.ok(DISTRICTS.has(e.district), `${e.id}: district "${e.district}"`);
    }
  });

  it('cites sources and credits every photo', () => {
    for (const e of events) {
      assert.ok(e.sources.length > 0 && e.sources.every(isUrl), `${e.id}: sources`);
      checkImage(e);
    }
  });

  it('presents commemorations without business opportunities', () => {
    for (const e of events.filter((x) => x.category === 'Commemoration')) {
      assert.equal(e.opportunities, null, `${e.id}: no commercial angle`);
    }
  });
});

describe('event date helpers', async () => {
  const { makeDateLabel, parseEventInput, eventDateOut } = await import('../src/utils/eventDates.js');

  it('keeps all-day events on their Kigali day', () => {
    const { date, dateOnly } = parseEventInput('2027-07-01');
    assert.equal(dateOnly, true);
    assert.equal(date.toISOString(), '2027-06-30T22:00:00.000Z');
    assert.equal(eventDateOut(date, true), '2027-07-01');
  });

  it('builds readable labels', () => {
    const range = { startsAt: parseEventInput('2027-02-19').date, endsAt: parseEventInput('2027-02-28').date, allDay: true };
    assert.equal(makeDateLabel(range), '19 Feb – 28 Feb 2027');
    assert.equal(makeDateLabel({ startsAt: parseEventInput('2026-12-20T18:00:00+02:00').date, allDay: false }), '20 Dec 2026, 18:00');
    assert.equal(makeDateLabel({ startsAt: null, typicalMonth: 'September' }), 'Date to be announced (usually September)');
  });

  it('rejects invalid dates', () => {
    assert.throws(() => parseEventInput('2027-13-45'));
  });
});

describe('content data: stories', () => {
  const stories = load('../prisma/data/stories.json');

  it('matches the copy bundled in the app', { skip: !existsSync(APP_COPY) }, () => {
    assert.deepEqual(load(new URL('stories.json', APP_COPY)), stories);
  });

  it('has text, sources and a credited photo for every story', () => {
    assert.equal(new Set(stories.map((s) => s.id)).size, stories.length);
    for (const s of stories) {
      assert.ok(s.title && s.summary && s.body.length > 0, `${s.id}: text`);
      assert.ok(s.sources.length > 0 && s.sources.every((x) => x.title && isUrl(x.url)), `${s.id}: sources`);
      checkImage(s);
    }
  });
});

describe('content data: business toolkit', () => {
  const DOCS = new URL('../../../docs/content-sources/business.json', import.meta.url);
  const app = existsSync(APP_COPY) ? load(new URL('business.json', APP_COPY)) : null;

  it('matches the researched source file', { skip: !app || !existsSync(DOCS) }, () => {
    const docs = load(DOCS);
    for (const key of ['checklist', 'taxFacts', 'financing', 'culture']) assert.deepEqual(app[key], docs[key], key);
  });

  it('every item has a unique id and https sources', { skip: !app }, () => {
    for (const key of ['checklist', 'taxFacts', 'financing', 'culture']) {
      const items = app[key];
      assert.ok(items.length > 0, `${key} is empty`);
      assert.equal(new Set(items.map((i) => i.id)).size, items.length, `${key}: duplicate id`);
      for (const i of items) {
        assert.ok(i.sources.length > 0 && i.sources.every(isUrl), `${i.id}: sources`);
        if (i.url) assert.ok(isUrl(i.url), `${i.id}: url`);
      }
    }
  });
});
