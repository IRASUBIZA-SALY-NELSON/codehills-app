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
