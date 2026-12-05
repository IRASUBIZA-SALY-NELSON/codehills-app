import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modelToText, planToText } from '../businessExport.ts';

const plan = {
  summary: 'Baskets woven from local sisal.',
  targetCustomers: ['Visitors to Kigali', ''],
  valueProposition: 'Handmade in Gisagara.',
  rawMaterials: [{ name: 'Sisal', sourcing: 'Local cooperatives' }],
  productIdeas: [{ name: 'Agaseke', description: 'Lidded basket', priceRwf: 15000 }],
  startupCosts: [{ item: 'Dye', costRwf: 20000 }, { item: 'Tools', costRwf: 12500 }],
  marketing: [],
  operations: ['Weave three days a week'],
  risks: [],
  nextSteps: ['Register with RDB'],
};

test('planToText includes costs, total and skips empty sections', () => {
  const text = planToText('Uruhimbi Crafts', plan);
  assert.match(text, /^Uruhimbi Crafts — business plan/);
  assert.match(text, /Agaseke \(RWF 15,000\): Lidded basket/);
  assert.match(text, /Total: RWF 32,500/);
  assert.doesNotMatch(text, /MARKETING/);
  assert.doesNotMatch(text, /• \n/);
  assert.match(text, /RDB and RRA/);
});

test('modelToText lists filled blocks in canvas order', () => {
  const text = modelToText('Uruhimbi Crafts', { keyPartners: ['Cooperatives'], revenueStreams: ['Basket sales'], keyActivities: [] });
  assert.ok(text.indexOf('KEY PARTNERS') < text.indexOf('REVENUE STREAMS'));
  assert.doesNotMatch(text, /KEY ACTIVITIES/);
});
