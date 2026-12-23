import { prisma } from '../../config/database.js';
import { env } from '../../config/env.js';
import { escapeHtml, isMailConfigured, sendMail } from '../../config/mailer.js';

/**
 * Pre-order emails: one to the admin (reply-to = customer) and a confirmation
 * to the customer. The order is always saved first; email failures are
 * recorded on the order, retried with backoff, and shown in the admin
 * dashboard.
 */

const MAX_ATTEMPTS = 6;
const RETRY_DELAYS_MS = env.NODE_ENV === 'test' ? [0, 0, 0] : [0, 1000, 3000];

const kigaliTime = (d) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Kigali',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(d));

const rwf = (n) => `RWF ${Number(n).toLocaleString('en-US')}`;

export function buildAdminEmail(order) {
  const lines = order.lines ?? [];
  const rows = lines.map((l) => `- ${l.productName} × ${l.quantity} @ ${rwf(l.priceRwf)} = ${rwf(l.priceRwf * l.quantity)}`);
  const text = [
    `New pre-order request #${order.id}`,
    `Received: ${kigaliTime(order.createdAt)} (Kigali time)`,
    '',
    `Customer: ${order.deliveryFullName}`,
    `Email: ${order.customerEmail}`,
    '',
    'Items:',
    ...rows,
    '',
    `Subtotal: ${rwf(order.subtotalRwf)}`,
    `Delivery: ${rwf(order.shippingRwf)}`,
    `Total: ${rwf(order.totalRwf)}`,
    '',
    `Deliver to: ${order.deliveryAddress}, ${order.deliveryCity}`,
    `Note: ${order.customerNote || '(none)'}`,
    '',
    'Reply to this email to contact the customer directly.',
  ].join('\n');

  const e = escapeHtml;
  const html = `
<h2 style="margin:0 0 8px">New pre-order request #${e(order.id)}</h2>
<p style="margin:0 0 16px;color:#555">Received ${e(kigaliTime(order.createdAt))} (Kigali time)</p>
<p><strong>Customer:</strong> ${e(order.deliveryFullName)}<br><strong>Email:</strong> ${e(order.customerEmail)}</p>
<table cellpadding="6" style="border-collapse:collapse;border:1px solid #ddd">
<tr style="background:#f6efe5"><th align="left">Item</th><th>Qty</th><th align="right">Price</th><th align="right">Line total</th></tr>
${lines
  .map(
    (l) =>
      `<tr><td>${e(l.productName)}</td><td align="center">${l.quantity}</td><td align="right">${rwf(l.priceRwf)}</td><td align="right">${rwf(l.priceRwf * l.quantity)}</td></tr>`,
  )
  .join('\n')}
</table>
<p>Subtotal: ${rwf(order.subtotalRwf)}<br>Delivery: ${rwf(order.shippingRwf)}<br><strong>Total: ${rwf(order.totalRwf)}</strong></p>
<p><strong>Deliver to:</strong> ${e(order.deliveryAddress)}, ${e(order.deliveryCity)}<br><strong>Note:</strong> ${e(order.customerNote || '(none)')}</p>
<p style="color:#555">Reply to this email to contact the customer directly.</p>`;

  return {
    to: env.orderAdminEmail,
    subject: `New Pre-Order Request #${order.id}`,
    replyTo: order.customerEmail,
    text,
    html,
  };
}

export function buildCustomerEmail(order) {
  const lines = order.lines ?? [];
  const text = [
    `Hello ${order.deliveryFullName},`,
    '',
    `We received your pre-order request #${order.id}. Thank you!`,
    "We'll contact you shortly by email to confirm availability, payment and delivery.",
    '',
    ...lines.map((l) => `- ${l.productName} × ${l.quantity}`),
    `Estimated total: ${rwf(order.totalRwf)} (including ${rwf(order.shippingRwf)} delivery)`,
    '',
    'Murakoze,',
    'The CodeHills team',
  ].join('\n');
  const e = escapeHtml;
  const html = `
<p>Hello ${e(order.deliveryFullName)},</p>
<p>We received your pre-order request <strong>#${e(order.id)}</strong>. Thank you!<br>
We'll contact you shortly by email to confirm availability, payment and delivery.</p>
<ul>${lines.map((l) => `<li>${e(l.productName)} × ${l.quantity}</li>`).join('')}</ul>
<p>Estimated total: <strong>${rwf(order.totalRwf)}</strong> (including ${rwf(order.shippingRwf)} delivery)</p>
<p>Murakoze,<br>The CodeHills team</p>`;
  return { to: order.customerEmail, subject: `We received your pre-order #${order.id}`, text, html };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function sendWithRetry(message) {
  let lastError;
  for (const delay of RETRY_DELAYS_MS) {
    if (delay) await sleep(delay);
    try {
      await sendMail(message);
      return { ok: true };
    } catch (err) {
      lastError = err;
    }
  }
  return { ok: false, error: lastError };
}

/**
 * Sends whichever of the two emails is not sent yet and records the result.
 * Never throws: the order is already saved.
 */
export async function deliverOrderEmails(order) {
  if (!isMailConfigured()) {
    const data = { adminEmailStatus: 'skipped', customerEmailStatus: 'skipped' };
    await prisma.order.update({ where: { id: order.id }, data }).catch(() => {});
    return { ...order, ...data };
  }

  const data = { emailAttempts: (order.emailAttempts ?? 0) + 1, emailLastAttemptAt: new Date() };
  const errors = [];

  // Admin and customer emails go out in parallel.
  const [adminResult, customerResult] = await Promise.all([
    order.adminEmailStatus !== 'sent' && env.orderAdminEmail ? sendWithRetry(buildAdminEmail(order)) : null,
    order.customerEmailStatus !== 'sent' && order.customerEmail ? sendWithRetry(buildCustomerEmail(order)) : null,
  ]);
  if (!env.orderAdminEmail && order.adminEmailStatus !== 'sent') data.adminEmailStatus = 'skipped';
  if (adminResult) {
    data.adminEmailStatus = adminResult.ok ? 'sent' : 'failed';
    if (!adminResult.ok) errors.push(`admin: ${adminResult.error?.message ?? 'unknown error'}`);
  }
  if (customerResult) {
    data.customerEmailStatus = customerResult.ok ? 'sent' : 'failed';
    if (!customerResult.ok) errors.push(`customer: ${customerResult.error?.message ?? 'unknown error'}`);
  }
  data.emailLastError = errors.length ? errors.join('; ').slice(0, 500) : null;

  await prisma.order.update({ where: { id: order.id }, data }).catch((err) => {
    console.warn(`Could not record email status for ${order.id}:`, err.message);
  });
  return { ...order, ...data };
}

/** Retries orders whose emails failed (called on a timer by server.js). */
export async function retryFailedOrderEmails() {
  if (!isMailConfigured()) return 0;
  const since = new Date(Date.now() - 3 * 24 * 3600 * 1000);
  const failed = await prisma.order.findMany({
    where: {
      createdAt: { gte: since },
      emailAttempts: { lt: MAX_ATTEMPTS },
      OR: [{ adminEmailStatus: 'failed' }, { customerEmailStatus: 'failed' }],
    },
    include: { lines: true },
    take: 20,
  });
  for (const order of failed) await deliverOrderEmails(order);
  return failed.length;
}
