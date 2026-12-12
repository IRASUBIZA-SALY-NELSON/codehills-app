import app from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/database.js';
import { retryPendingOrderEmails } from './modules/orders/order-email.service.js';

const server = app.listen(env.PORT, () => {
  console.log(`UmucoCore API listening on port ${env.PORT} (${env.NODE_ENV})`);
});

// Warm the database connection at boot so the first user request doesn't pay
// the DNS + TCP + TLS cold-start cost of reaching the hosted Postgres.
prisma.$queryRaw`SELECT 1`
  .then(() => console.log('Database connection ready'))
  .catch((err) => console.warn('Database warm-up failed:', err.message));

// Retry durable email failures. This is intentionally best-effort: each retry
// is persisted, so a host restart never loses an unsent pre-order.
const emailRetryTimer = setInterval(() => {
  retryPendingOrderEmails().catch((err) => console.warn('Pre-order email retry failed:', err.message));
}, 60_000);
emailRetryTimer.unref();

async function shutdown() {
  server.close(async () => {
    clearInterval(emailRetryTimer);
    await prisma.$disconnect();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
