import app from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/database.js';
import { retryFailedOrderEmails } from './modules/orders/orders.emails.js';

const server = app.listen(env.PORT, () => {
  console.log(`UmucoCore API listening on port ${env.PORT} (${env.NODE_ENV})`);
});

// Warm the database connection at boot so the first user request doesn't pay
// the DNS + TCP + TLS cold-start cost of reaching the hosted Postgres.
prisma.$queryRaw`SELECT 1`
  .then(() => console.log('Database connection ready'))
  .catch((err) => console.warn('Database warm-up failed:', err.message));

// Retry pre-order emails that failed (e.g. a temporary SMTP outage) every 10 minutes.
const emailRetry = setInterval(() => {
  retryFailedOrderEmails().catch((err) => console.warn('Order email retry failed:', err.message));
}, 10 * 60 * 1000);
emailRetry.unref();

async function shutdown() {
  clearInterval(emailRetry);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
