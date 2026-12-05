import './helpers/env.js';
import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import { mockPrisma, resetMocks } from './helpers/mockPrisma.js';
import { bearerToken } from './helpers/tokens.js';
import { setMailTransportForTests } from '../src/config/mailer.js';

const { default: app } = await import('./helpers/app.js');

const ADMIN = bearerToken('admin-1', 'admin');

const ORDER = {
  id: 'ORD-1',
  createdAt: new Date('2026-12-05T08:30:00Z'),
  deliveryFullName: 'Aline Uwase',
  deliveryPhone: null,
  deliveryAddress: 'KG 11 Ave',
  deliveryCity: 'Gasabo',
  customerEmail: 'aline@example.com',
  customerNote: null,
  subtotalRwf: 15000,
  shippingRwf: 2000,
  totalRwf: 17000,
  currency: 'RWF',
  status: 'pending',
  paymentStatus: 'unpaid',
  paymentMethod: 'cash_on_delivery',
  adminEmailStatus: 'failed',
  customerEmailStatus: 'sent',
  emailAttempts: 1,
  emailLastError: 'admin: SMTP down',
  lines: [{ productName: 'Agaseke Basket', quantity: 1, priceRwf: 15000 }],
};

describe('Admin pre-order management', () => {
  let sent;
  beforeEach(() => {
    resetMocks();
    sent = [];
    setMailTransportForTests({ sendMail: async (m) => { sent.push(m); return {}; } });
  });
  afterEach(() => setMailTransportForTests(null));

  it('lists orders with customer email and email delivery status', async () => {
    mockPrisma.order.findMany.mock.mockImplementation(async () => [ORDER]);
    mockPrisma.order.count.mock.mockImplementation(async () => 1);

    const res = await request(app).get('/api/admin/orders?emailFailed=true&q=aline').set('Authorization', ADMIN);

    assert.equal(res.status, 200);
    const [o] = res.body.data.items;
    assert.equal(o.customerEmail, 'aline@example.com');
    assert.equal(o.email.admin, 'failed');
    assert.equal(o.email.lastError, 'admin: SMTP down');
    const where = mockPrisma.order.findMany.mock.calls[0].arguments[0].where;
    assert.ok(where.AND, 'emailFailed filter applied');
    assert.ok(where.OR.some((c) => c.customerEmail), 'search covers email');
  });

  it('moves an order through pending → confirmed → fulfilled', async () => {
    mockPrisma.order.findUnique.mock.mockImplementation(async () => ORDER);
    for (const status of ['confirmed', 'fulfilled']) {
      mockPrisma.order.update.mock.mockImplementation(async () => ({ ...ORDER, status }));
      const res = await request(app).patch('/api/admin/orders/ORD-1').set('Authorization', ADMIN).send({ status });
      assert.equal(res.status, 200);
      assert.equal(res.body.data.status, status);
    }
  });

  it('rejects an unknown status', async () => {
    const res = await request(app).patch('/api/admin/orders/ORD-1').set('Authorization', ADMIN).send({ status: 'lost' });
    assert.equal(res.status, 400);
  });

  it('resends only the email that failed', async () => {
    mockPrisma.order.findUnique.mock.mockImplementation(async () => ORDER);

    const res = await request(app).post('/api/admin/orders/ORD-1/resend-email').set('Authorization', ADMIN);

    assert.equal(res.status, 200);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].subject, 'New Pre-Order Request #ORD-1');
    assert.equal(res.body.data.email.admin, 'sent');
    assert.equal(res.body.data.email.lastError, null);
  });

  it('returns 404 when resending for a missing order', async () => {
    mockPrisma.order.findUnique.mock.mockImplementation(async () => null);
    const res = await request(app).post('/api/admin/orders/NOPE/resend-email').set('Authorization', ADMIN);
    assert.equal(res.status, 404);
  });

  it('refuses to resend when SMTP is not configured', async () => {
    setMailTransportForTests(null);
    const res = await request(app).post('/api/admin/orders/ORD-1/resend-email').set('Authorization', ADMIN);
    assert.equal(res.status, 400);
  });

  it('is admin-only', async () => {
    const res = await request(app).post('/api/admin/orders/ORD-1/resend-email').set('Authorization', bearerToken('u1', 'user'));
    assert.equal(res.status, 403);
  });
});
