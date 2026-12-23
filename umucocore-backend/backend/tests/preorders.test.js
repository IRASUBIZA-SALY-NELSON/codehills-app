import './helpers/env.js';
import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import { mockPrisma, resetMocks } from './helpers/mockPrisma.js';
import { setMailTransportForTests } from '../src/config/mailer.js';

const { default: app } = await import('./helpers/app.js');

const PRODUCT = {
  id: 'prod-1',
  name: 'Agaseke Basket',
  priceRwf: 15000,
  imageKey: null,
  imageUrl: null,
  rewardStoryId: null,
  isActive: true,
};

const BODY = {
  customer: { fullName: 'Aline Uwase', email: 'Aline@Example.com' },
  lines: [{ productId: 'prod-1', quantity: 2 }],
  delivery: { district: 'Gasabo', address: 'KG 11 Ave, Kimironko' },
  note: 'Please call before delivery',
  idempotencyKey: 'key-123456789',
};

/** Makes order.create echo what the service wrote, like Prisma would. */
function echoCreate() {
  mockPrisma.order.create.mock.mockImplementation(async ({ data }) => ({
    ...data,
    createdAt: new Date('2026-12-05T08:30:00Z'),
    currency: 'RWF',
    paymentStatus: 'unpaid',
    adminEmailStatus: 'pending',
    customerEmailStatus: 'pending',
    emailAttempts: 0,
    lines: data.lines.create,
  }));
}

function arrange() {
  mockPrisma.product.findMany.mock.mockImplementation(async () => [PRODUCT]);
  mockPrisma.$transaction.mock.mockImplementation(async (fn) => fn(mockPrisma));
  echoCreate();
}

let sent;

describe('POST /api/orders (pre-order requests)', () => {
  beforeEach(() => {
    resetMocks();
    sent = [];
    setMailTransportForTests({ sendMail: async (m) => { sent.push(m); return { messageId: 'x' }; } });
  });
  afterEach(() => setMailTransportForTests(null));

  it('saves the order as pending, emails the admin and the customer', async () => {
    arrange();
    const res = await request(app).post('/api/orders').send(BODY);

    assert.equal(res.status, 201);
    const order = res.body.data;
    assert.match(order.id, /^ORD-/);
    assert.equal(order.status, 'pending');
    assert.equal(order.customer.email, 'aline@example.com');
    assert.equal(order.delivery.district, 'Gasabo');
    assert.equal(order.totalRwf, 32000);
    assert.deepEqual(order.emailStatus, { admin: 'sent', customer: 'sent' });
    assert.equal('phone' in order.delivery, false);

    // Saved before emailing
    const createArgs = mockPrisma.order.create.mock.calls[0].arguments[0].data;
    assert.equal(createArgs.deliveryPhone, null);
    assert.equal(createArgs.idempotencyKey, 'key-123456789');

    assert.equal(sent.length, 2);
    const [admin, customer] = sent;
    assert.equal(admin.to, 'team@example.com');
    assert.equal(admin.subject, `New Pre-Order Request #${order.id}`);
    assert.equal(admin.replyTo, 'aline@example.com');
    assert.match(admin.text, /Agaseke Basket × 2/);
    assert.match(admin.text, /Total: RWF 32,000/);
    assert.match(admin.text, /Please call before delivery/);
    assert.match(admin.text, /Kigali time/);
    assert.equal(customer.to, 'aline@example.com');
    assert.match(customer.subject, /We received your pre-order/);
  });

  it('keeps the order and reports a failed send after retrying', async () => {
    arrange();
    let attempts = 0;
    setMailTransportForTests({ sendMail: async () => { attempts += 1; throw new Error('SMTP down'); } });

    const res = await request(app).post('/api/orders').send(BODY);

    assert.equal(res.status, 201);
    assert.deepEqual(res.body.data.emailStatus, { admin: 'failed', customer: 'failed' });
    assert.equal(attempts, 6); // 3 tries for each of the two emails
    const update = mockPrisma.order.update.mock.calls.at(-1).arguments[0].data;
    assert.equal(update.adminEmailStatus, 'failed');
    assert.match(update.emailLastError, /SMTP down/);
    assert.equal(update.emailAttempts, 1);
  });

  it('skips the team email when no recipient is configured, still confirms to the customer', async () => {
    arrange();
    const { env } = await import('../src/config/env.js');
    const saved = env.orderAdminEmail;
    env.orderAdminEmail = null;
    try {
      const res = await request(app).post('/api/orders').send(BODY);
      assert.equal(res.status, 201);
      assert.deepEqual(res.body.data.emailStatus, { admin: 'skipped', customer: 'sent' });
      assert.equal(sent.length, 1);
      assert.equal(sent[0].to, 'aline@example.com');
    } finally {
      env.orderAdminEmail = saved;
    }
  });

  it('a repeated submit with the same key returns the first order and sends nothing', async () => {
    const existing = {
      id: 'ORD-EXISTING',
      createdAt: new Date(),
      lines: [],
      subtotalRwf: 30000,
      shippingRwf: 2000,
      totalRwf: 32000,
      currency: 'RWF',
      deliveryFullName: 'Aline Uwase',
      deliveryAddress: 'KG 11 Ave',
      deliveryCity: 'Gasabo',
      customerEmail: 'aline@example.com',
      status: 'pending',
      adminEmailStatus: 'sent',
      customerEmailStatus: 'sent',
    };
    mockPrisma.order.findUnique.mock.mockImplementation(async () => existing);

    const res = await request(app).post('/api/orders').send(BODY);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.id, 'ORD-EXISTING');
    assert.equal(mockPrisma.order.create.mock.callCount(), 0);
    assert.equal(sent.length, 0);
  });

  it('rejects an invalid email address', async () => {
    const res = await request(app).post('/api/orders').send({ ...BODY, customer: { fullName: 'Aline', email: 'not-an-email' } });
    assert.equal(res.status, 422);
  });

  it('rejects a missing district', async () => {
    const res = await request(app).post('/api/orders').send({ ...BODY, delivery: { address: 'KG 11 Ave' } });
    assert.equal(res.status, 422);
  });

  it('rejects a malformed idempotency key', async () => {
    const res = await request(app).post('/api/orders').send({ ...BODY, idempotencyKey: 'bad key!' });
    assert.equal(res.status, 422);
  });

  it('strips line breaks from names and escapes HTML in the email', async () => {
    arrange();
    const res = await request(app)
      .post('/api/orders')
      .send({ ...BODY, customer: { fullName: 'Eve\r\nBcc: victim@example.com', email: 'eve@example.com' }, note: '<script>x</script>' });

    assert.equal(res.status, 201);
    const createArgs = mockPrisma.order.create.mock.calls[0].arguments[0].data;
    assert.equal(createArgs.deliveryFullName.includes('\n'), false);
    assert.equal(sent[0].html.includes('<script>'), false);
    assert.match(sent[0].html, /&lt;script&gt;/);
  });

  it('still accepts orders from older app versions (phone, no email)', async () => {
    arrange();
    const res = await request(app)
      .post('/api/orders')
      .send({
        lines: [{ productId: 'prod-1', quantity: 1 }],
        delivery: { fullName: 'Jean Bosco', phone: '+250788000001', address: 'KN 3 Rd', city: 'Kigali' },
      });

    assert.equal(res.status, 201);
    assert.equal(sent.length, 1); // admin only: no customer email to confirm to
    assert.equal(sent[0].replyTo, undefined);
  });

  it('marks emails as skipped when SMTP is not configured', async () => {
    arrange();
    setMailTransportForTests(null); // test env has no SMTP_USER / SMTP_PASS

    const res = await request(app).post('/api/orders').send(BODY);

    assert.equal(res.status, 201);
    assert.deepEqual(res.body.data.emailStatus, { admin: 'skipped', customer: 'skipped' });
  });
});
