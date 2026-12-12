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

Set `ORDER_ADMIN_EMAIL`, `ORDER_EMAIL_FROM` (a verified sender), and `RESEND_API_KEY` only in the hosted backend environment. `POST /api/orders` stores the request before email delivery. Failures are retained on the order and retried with exponential backoff; the admin dashboard exposes the delivery state. Apply migrations with `npm run prisma:deploy` only after reviewing the production target.
