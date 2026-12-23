import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().optional(),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().default(7),
  REFRESH_TOKEN_TTL_DAYS_REMEMBER: z.coerce.number().default(30),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash'),
  PAYMENT_WEBHOOK_SECRET: z.string().optional(),
  SUPPORT_EMAIL: z.string().email().optional(),
  // Comma-separated browser origins allowed to call the API (admin dashboard, Expo web).
  CORS_ORIGINS: z.string().optional(),
  // Outgoing email (pre-order notifications). Gmail: smtp.gmail.com, port 465, an App Password.
  SMTP_HOST: z.string().default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().default(465),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  // Who receives new pre-order requests. Falls back to SMTP_USER (the sending mailbox).
  ORDER_ADMIN_EMAIL: z.string().email().optional(),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
  console.error(`Invalid environment configuration:\n${issues}`);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  isProd: parsed.data.NODE_ENV === 'production',
  corsOrigins: (parsed.data.CORS_ORIGINS ?? 'http://localhost:5173,http://localhost:8081')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  /** Recipient of pre-order notifications, or null when none is configured. */
  orderAdminEmail:
    parsed.data.ORDER_ADMIN_EMAIL ??
    (z.string().email().safeParse(parsed.data.SMTP_USER).success ? parsed.data.SMTP_USER : null),
};
