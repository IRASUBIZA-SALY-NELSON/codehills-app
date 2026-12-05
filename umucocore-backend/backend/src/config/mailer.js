import nodemailer from 'nodemailer';
import { env } from './env.js';

/**
 * Outgoing email over SMTP (Gmail by default). Credentials only ever come from
 * the server environment; the mobile app never sees them.
 *
 * Tests replace the transport with setMailTransportForTests().
 */
let transport = null;
let testTransport = null;

export function isMailConfigured() {
  return Boolean(testTransport || (env.SMTP_USER && env.SMTP_PASS));
}

function getTransport() {
  if (testTransport) return testTransport;
  if (!transport) {
    transport = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      // Fail fast so a slow mail server never holds up an order request.
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }
  return transport;
}

/** Removes line breaks so user input can never add extra mail headers. */
export function headerSafe(value) {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
}

/** Escapes text for safe use inside an HTML email body. */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sendMail({ to, subject, text, html, replyTo }) {
  return getTransport().sendMail({
    from: env.MAIL_FROM || env.SMTP_USER || 'CodeHills <no-reply@codehills.app>',
    to,
    subject: headerSafe(subject),
    text,
    html,
    ...(replyTo && { replyTo: headerSafe(replyTo) }),
  });
}

export function setMailTransportForTests(t) {
  testTransport = t;
}
