# QA report: production-ready Rwanda release

Branch: `feat/production-ready-rwanda`. Checked on 5 December 2026.

## Results

| Check | Command | Result |
|---|---|---|
| App typecheck | `npx tsc --noEmit` | Pass |
| App lint | `npx expo lint` | Pass, 0 problems |
| App unit tests | `npm test` | 25 of 25 pass (filters, sorting, event dates, pricing maths, plan export) |
| Backend tests | `cd umucocore-backend/backend && npm test` | 173 of 173 pass (orders and email, admin orders, AI, content data, auth and more) |
| Admin dashboard | `cd admin-dashboard && npx tsc -b && npm run build` | Pass |
| Expo doctor | `npx expo-doctor` | 20 of 20 checks pass |
| Android bundle | `npx expo export --platform android` | Builds; contains no Gemini URL or key |
| Web preview | Manual: Map, Events, Videos, Stories, Cart, Order confirmation, Business toolkit | Works; screenshots taken during development |

Not tested: a release build on a physical Android phone. Before uploading to Play, build versionCode 4 with the EAS key and test it on a phone against the live backend. Sending real email also needs the production SMTP settings (see the deploy checklist below).

## What changed, by task

1. **Filters and sorting:** shop, stories, events and places use shared, tested filter logic. You can search, filter by category, district, month and price, sort, and clear all filters at once.
2. **Places:**
   - 22 researched places with Kinyarwanda names, district, how to get there, when to visit and official links.
   - Photos are openly licensed Wikimedia Commons images, each credited (one place has no licensed photo and uses a bundled image).
   - Memorial sites carry a respectful visitor note.
3. **Events:**
   - 43 events from December 2026 to December 2027, grouped by month. Events whose exact date isn't announced are listed as "Date to be announced" with their usual month; none of these dates are guessed.
   - Event pages offer Add to calendar (reminders are set in the calendar app), Directions, Tickets, Share, sources, and a "For local businesses" note.
   - The Kwibuka listing is worded with care.
4. **Culture videos:** 14 videos, each confirmed to allow embedding and credited to its channel. They open on YouTube's own player. Related videos appear on event pages.
5. **Pre-orders by email:**
   - Checkout no longer asks for a phone number; it asks for name, email, district (one of the 30) and address.
   - The order is saved as `pending` first. Then the admin and the customer are emailed through Gmail SMTP, with retries and an idempotency key.
   - Order requests are rate limited. Admins can see the email status, resend emails and move orders through pending → confirmed → fulfilled or cancelled.
6. **Stories:** 8 researched stories with sources and credited images. The rewards logic is unchanged.
7. **Business Model Builder:**
   - AI now runs on the server (`/api/ai/*`, sign-in required, 30 requests per hour). The app no longer contains an AI key or a fake "demo plan".
   - The new Toolkit tab has:
     - an RWF price and break-even calculator
     - a 12-step RDB/RRA/RSSB/FDA/RSB checklist that saves your progress
     - tax facts, financing options (BDF has merged into BRD) and cultural practices (Ikimina, Umuganda, Made in Rwanda)
     - Share buttons for the plan and the model
8. **UX, languages and accessibility:**
   - All tappable controls now have a role and label, touch areas are at least 44 points, and text fields announce their label to screen readers. Counts and quantities are announced when they change.
   - The Language screen now says the app is in English for now (see Risks).
9. **Demo data removed:**
   - Sample business orders, sample lessons, the demo payment service and the "Demo account" and "demo order" wording are gone.
   - The 8 products remain, without fake ratings or "Sample" seller names.
   - `app.json` now names the owner `hope120s-team` and has a real iOS bundle id.
10. **QA:** this report, plus a security review and dependency check (below).

The sources for every event, place, video, story and toolkit fact are listed in [`docs/content-sources/README.md`](content-sources/README.md).

## Security review

- **Secrets:** no secrets are tracked in git, and none appear in the git history (searched for API-key, private-key and database-URL patterns). `.env`, `credentials.json`, `*.jks` and `credentials/` are ignored.
- **App bundle:** only `EXPO_PUBLIC_API_URL` and the three Google OAuth client IDs are compiled in. Those IDs are public by design. The Gemini key was removed from the app (`EXPO_PUBLIC_GEMINI_API_KEY` no longer exists).
- **Email:** emails are sent only by the server. SMTP credentials exist only in the server environment. Customer input is HTML-escaped in emails, and the customer address is used as reply-to, never as the sender.
- **Rate limits:**
  - Global: 600 requests per 15 minutes per IP.
  - Sign-in, register and Google sign-in: 20 per 15 minutes per IP (new; this also protects the admin login).
  - Pre-orders: 10 per 10 minutes per IP.
  - AI: 30 per hour per user.
- **Input checks:** all new endpoints validate input with zod. The server recalculates prices, so totals sent by the app are ignored. The idempotency key prevents duplicate orders when a request is retried.
- **AI prompts:** the prompts tell the model not to state laws, fees or tax rates and to refer users to RDB and RRA. The output is cleaned up before it is returned.

### Dependency audit (`npm audit --omit=dev`)

- **Backend:** 9 findings, and every remaining fix needs a major version upgrade, so I left them for a separate, tested change:
  - `nodemailer` (high; fixed in 10.x). This one matters most: we only send to the fixed admin address and to customer addresses already validated by zod, but the upgrade is still recommended.
  - `zod` (high; fixed in 4.x, which has API changes).
  - `bcrypt` → `tar` / `node-pre-gyp` (critical/high). These are install-time tools used to download bcrypt's binary and don't run while the server is serving requests.
  - `uuid` and `gaxios` (moderate), which come in through the Google libraries.
- **App:** 10 findings, all in Expo CLI and build tooling (`@expo/cli`, `cross-spawn`, `glob`, `terser`, `ws`, `node-forge`). None of this code ships in the app bundle. It will be fixed by future Expo SDK updates.

## Deploy checklist (backend on Render)

1. **Sync the database schema:** run `npx prisma db push` against production. It adds the new Order email columns, the Event, Destination and Story fields, and the new enums. Do this before or together with the deploy.
2. **Set these environment variables on Render** (names only):
   - Email: `SMTP_USER`, `SMTP_PASS` (a Gmail app password), plus optional `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM` and `ORDER_ADMIN_EMAIL`.
   - AI: `GEMINI_API_KEY`, plus optional `GEMINI_MODEL`.
3. **Re-run the seed** (`npm run seed`) to load the places, events and stories, unpublish the old placeholder places and events, and hide the sample lessons. To create or update the admin account, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` for that run only.
4. **Rotate the admin password** if the account was ever created with an old default.
5. **Live product rows** may still be marked `isDemo`. Check them in the admin dashboard.
6. **Release:** build versionCode 4 with the EAS key, test it on a phone, then upload it to internal testing.

## Risks and open items

- **Translations:** Kinyarwanda and French need a native-speaker translation and review. The app is honest that it is English-only for now.
- **Business facts change:** tax bands, the pension rate (rising from January 2027) and fees change over time. The toolkit links every fact to its official page and asks users to check before acting. Re-check `docs/content-sources/business.json` before each release. Items that could not be confirmed are listed in that file.
- **Event dates:** organisers can move dates. TBA events need updating as dates are announced (see `docs/ADDING_EVENTS.md`). The app says "check with the organisers before you travel".
- **"Locate me" on the map** was not added. It would need location permission and a Data safety form update.
- **Reminders** use the phone's calendar app instead of push notifications; push notifications would need `expo-notifications` and a new build.
- **AI availability:** if `GEMINI_API_KEY` is missing or the quota runs out, the plan and model tabs show "The AI assistant is not available right now". The toolkit and calculator keep working.
- **Video embedding:** YouTube channels can turn off embedding or delete videos. If a video won't open, the app shows an alert.
