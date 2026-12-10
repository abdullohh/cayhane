# Cayhane — website, digital menu and admin

An independent rebuild of [cayhane.uz](https://www.cayhane.uz): same brand colours, content and user journeys, with a new art direction, a mobile-first digital menu, its own PostgreSQL database, booking backend and admin dashboard.

| Doc | What's in it |
|---|---|
| [docs/REVERSE_ENGINEERING_REPORT.md](docs/REVERSE_ENGINEERING_REPORT.md) | What the original site does, its data sources, unknowns and assumptions |
| [docs/REFERENCE_DESIGN_ANALYSIS.md](docs/REFERENCE_DESIGN_ANALYSIS.md) | The eight Instagram reels, what was taken from each (reels 3 and 8: caption only) |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Colours extracted from cayhane.uz, type, the arch, motion tokens, components |

## Stack

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS 4 · Motion (`motion/react`) · Prisma 7 + PostgreSQL (`@prisma/adapter-pg`) · Zod · Playwright.
No other runtime dependencies. Locally, PostgreSQL runs in-process through **PGlite** (WASM Postgres with a wire-protocol server), so there is nothing to install — the schema and migrations are real PostgreSQL in every environment.

```
src/
  app/
    (site)/            public pages: / · /menu · /booking · /contacts · /privacy (+ loading, error, 404)
    admin/             /admin/login and /admin/(panel)/* — overview, reservations, products, categories,
                       branches, tables, feedback, settings; actions.ts = all admin server actions
    api/               reservations (POST) · availability (GET) · feedback (POST) · media/[name] (GET uploads)
    actions.ts         language / branch preference (cookies)
  components/          site/ (header, dock, footer) · menu/ · home/ · booking/ · contacts/ · admin/
  lib/                 db, auth + session, i18n (RU/UZ/EN dictionaries), hours (slots, open-now),
                       reservations (conflict rules), validation (zod), menu, settings, notify (Telegram)
  proxy.ts             first gate for /admin (every admin page and action re-checks the session)
prisma/                schema.prisma · migrations/ · seed.ts · data/menu.json (imported menu)
public/                brand/ (logo, texture, hero poster) · images/menu/ (88 dish photos) · video/ (hero, desktop + 540px mobile)
reference/             original/ (public API captures) · instagram/ (frame sheets + capture script)
scripts/               import-original.mjs (one-off menu import) · sync-descriptions.ts
tests/                 unit/ (opening hours) · e2e/ (Playwright: 5 phone sizes, tablet, desktop)
```

## Database

Entities: `Branch`, `OpeningHours`, `Category`, `Product`, `RestaurantTable`, `Reservation`, `Feedback`, `User`, `Language`, `SiteSetting`.
Localized text is stored per column (`nameRu / nameUz / nameEn`, same for descriptions and addresses). Prices are whole sum (`Int`).
Reservations store the restaurant-local `date` (YYYY-MM-DD) and `time` (HH:mm); a time before opening belongs to the previous night (e.g. Almazar is open until 02:00).
Rules: a table can't hold two pending/confirmed bookings within ±2 h (checked in a serializable transaction); slots are every 30 min until 1 h before closing; deleting a category with dishes is refused; deleting a table keeps its bookings as "any table".

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `SESSION_SECRET` | yes | 32+ random chars, signs the admin session cookie |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | for the first seed | first admin user (created only when no user exists; password 10+ chars) |
| `UPLOAD_DIR` | no (`./.data/uploads`) | where admin-uploaded photos are stored; must be persistent in production |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | no | if both are set, new bookings and feedback are posted to that chat. If not, nothing is sent and nothing pretends it was |
| `SITE_URL` | no | absolute URL for metadata / Open Graph |

`.env.example` documents them; `.env` (git-ignored) was generated locally with a random secret and admin password.

## Local development

```powershell
npm install
```
```powershell
npm run db:local      # terminal 1: PostgreSQL (PGlite) on 127.0.0.1:54329, data in .data/pg
```
```powershell
npm run db:migrate; npm run db:seed; npm run dev   # terminal 2
```
Site: http://localhost:3000 · Admin: http://localhost:3000/admin (credentials from your `.env`).

Tests:
```powershell
npm run test:unit
```
```powershell
npm run build; npx next start -p 3100   # then, in another terminal:
```
```powershell
$env:BASE_URL="http://localhost:3100"; npx playwright test
```
The e2e suite uses the installed Google Chrome (no browser download) and creates a few test bookings/feedback entries in the database.

## Deployment

Any Node 20+ host with a persistent disk works (Railway, Render, Fly.io, a VPS). Vercel works too if `UPLOAD_DIR` is replaced by object storage (see below).
1. Create a PostgreSQL database (Neon, Supabase, RDS…) and set `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `UPLOAD_DIR`, `SITE_URL`.
2. `npm ci && npx prisma migrate deploy && npm run db:seed && npm run build`
3. `npm start` behind HTTPS. The proxy in front must set `X-Forwarded-For` (the rate limiter keys on it).
4. Remove `ADMIN_PASSWORD` from the environment after the first seed and change the password policy as you see fit.

Production notes:
- **Uploads**: stored on local disk and served by `/api/media/*`. On serverless hosts, swap `saveImage()` in `src/app/admin/actions.ts` for S3 / Supabase Storage.
- **Rate limiting** is in-memory per process (bookings and feedback 5/min/IP, login 8/10 min/IP). Use Redis/Upstash if you run several instances.
- Security headers are set in `next.config.ts`; admin pages are `noindex`.

## External credentials you need to provide

- A PostgreSQL database (any provider).
- Optional: a Telegram bot token + the staff chat id for booking/feedback notifications.
- Nothing else: the map is Yandex's public embed (as on the original), fonts are self-hosted by `next/font`.

## What is verified and what isn't

From the original public site (verified): categories, dish names (RU, mostly UZ), prices, photos, the three dessert descriptions, branch names, addresses, hours, coordinates, phone, Telegram bot, Instagram, the Almazar table layout.

Written for this rebuild (**review before launch**):
- All **English dish and category names**, the missing **Uzbek** names of 4 dishes, and EN/UZ versions of the three dessert descriptions — products are flagged `unverified` in the admin.
- The **"ritual" copy** on the home page and UI copy in all three languages.
- **Privacy policy** text (placeholder — needs a lawyer).
- **Table seats** (unknown on the original; default 4) and the 24/7 branch having no table plan.
- Booking rules (30-min slots, last seating 1 h before close, ±2 h table hold) and statuses (pending → confirmed / cancelled / completed).
- The original's "Заказать" buttons lead nowhere (no online ordering exists); here, ordering points to the Telegram delivery bot.

Other notes:
- The original public menu API also exposes per-dish cost and profit; that data was deliberately not imported, and the owner should probably close it.
- Instagram reels 3 and 8 have embedding disabled; only their captions could be read.
- Dish photos, the logo, texture and hero video were copied from cayhane.uz for use by the brand's own site.
