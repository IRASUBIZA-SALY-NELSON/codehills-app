import './helpers/env.js';
import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import { resetMocks } from './helpers/mockPrisma.js';
import { bearerToken } from './helpers/tokens.js';
import { env } from '../src/config/env.js';

const { default: app } = await import('./helpers/app.js');

const USER = bearerToken('user-1', 'user');
const BODY = { name: 'Ikawa Nziza', category: 'Food & Drinks', description: 'Roasted coffee from Huye', materials: ['Coffee'] };

const realFetch = globalThis.fetch;
let calls;
function geminiReturns(text, status = 200) {
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return new Response(JSON.stringify(status === 200 ? { candidates: [{ content: { parts: [{ text }] } }] } : { error: { message: 'quota' } }), { status });
  };
}

describe('AI business builder endpoints', () => {
  beforeEach(() => {
    resetMocks();
    calls = [];
    env.GEMINI_API_KEY = 'test-key';
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
    env.GEMINI_API_KEY = undefined;
  });

  it('requires sign-in', async () => {
    const res = await request(app).post('/api/ai/business-plan').send(BODY);
    assert.equal(res.status, 401);
  });

  it('returns a cleaned business plan and keeps the key out of the URL', async () => {
    geminiReturns(JSON.stringify({ summary: 'Coffee for Kigali offices', productIdeas: [{ name: 'Beans', description: 'x', priceRwf: '8000.4' }], risks: ['Price swings', 42] }));
    const res = await request(app).post('/api/ai/business-plan').set('Authorization', USER).send(BODY);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.summary, 'Coffee for Kigali offices');
    assert.equal(res.body.data.productIdeas[0].priceRwf, 8000);
    assert.deepEqual(res.body.data.risks, ['Price swings', '42']);
    assert.deepEqual(res.body.data.marketing, []);
    assert.ok(!calls[0].url.includes('test-key'), 'key never in URL');
    assert.equal(calls[0].init.headers['x-goog-api-key'], 'test-key');
    assert.match(JSON.parse(calls[0].init.body).contents[0].parts[0].text, /RDB|RRA/);
  });

  it('returns the nine canvas blocks', async () => {
    geminiReturns('```json\n{"keyPartners":["Huye cooperatives"],"channels":["Kimironko market"]}\n```');
    const res = await request(app).post('/api/ai/business-model').set('Authorization', USER).send(BODY);
    assert.equal(res.status, 200);
    assert.deepEqual(Object.keys(res.body.data).length, 9);
    assert.deepEqual(res.body.data.keyPartners, ['Huye cooperatives']);
  });

  it('returns a description', async () => {
    geminiReturns('A warm description.');
    const res = await request(app).post('/api/ai/business-description').set('Authorization', USER).send(BODY);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.description, 'A warm description.');
  });

  it('reports 503 when no key is configured (never a fake plan)', async () => {
    env.GEMINI_API_KEY = undefined;
    const res = await request(app).post('/api/ai/business-plan').set('Authorization', USER).send(BODY);
    assert.equal(res.status, 503);
    assert.equal(res.body.error, 'AI_NOT_CONFIGURED');
  });

  it('reports 502 on an upstream error or unreadable answer', async () => {
    geminiReturns('', 429);
    assert.equal((await request(app).post('/api/ai/business-plan').set('Authorization', USER).send(BODY)).status, 502);
    geminiReturns('not json');
    assert.equal((await request(app).post('/api/ai/business-plan').set('Authorization', USER).send(BODY)).status, 502);
  });

  it('validates input', async () => {
    const res = await request(app).post('/api/ai/business-plan').set('Authorization', USER).send({ ...BODY, category: '', materials: Array(30).fill('x') });
    assert.equal(res.status, 422);
  });
});
