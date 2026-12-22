# UmucoCore Backend

Express + Prisma + Supabase PostgreSQL. ES Modules.

Express + Prisma API for the CodeHills mobile app and admin dashboard. It includes JWT authentication, content and marketplace routes, legal pages, and protected admin endpoints.

## Setup
1. `npm install`
2. `cp .env.example .env` and fill in the required database and JWT values
3. `npm run dev` then open `GET /api/health`

## Migrations
- Development: `npx prisma migrate dev --name init`
- Production: `npm run prisma:deploy`
- Seed: `npm run seed`
- `DATABASE_URL` = pooled (port 6543), `DIRECT_URL` = direct (port 5432, used for migrations)

## Pre-order email

Set `SMTP_USER`, `SMTP_PASS` (a Gmail App Password), optionally `MAIL_FROM`, and `ORDER_ADMIN_EMAIL` only in the hosted backend environment. `POST /api/orders` stores the request before sending email. Failures are kept on the order, shown in the admin dashboard and can be resent from there.

Set `CORS_ORIGINS` to the comma-separated browser origins allowed to call the API (for example the hosted admin dashboard). Native app requests are not affected. Apply migrations with `npm run prisma:deploy` only after reviewing the production target.
