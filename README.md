# @business-suite/web

MeetSuite **development** web login and API stub (Wave 1 / Phase 2 preview). Default **port 3000** (`MEETSUITE_WEB_PORT` / `PORT`) — align desktop `VITE_MEETSUITE_WEB_ORIGIN` with the same origin.

## Run together / separate

From **monorepo root** (preferred for both):

```bash
npm run dev          # web + desktop; attaches if /api/health already OK on configured origin
npm run dev:web      # this workspace only
npm run dev:desktop  # desktop only; start web first or use attach from root dev
```

From this folder: `npm run dev` uses `scripts/run-next-dev.mjs` (`MEETSUITE_WEB_PORT` or `PORT`, default 3000).

## Setup

```bash
# From monorepo root
npm run db:up

cd "MeetSuite Website"
cp .env.example .env.local
# Edit DEV_AUTH_SECRET (min 16 chars, match MeetSuite/.env)
# Set DEV_SEED_EMAIL / DEV_SEED_PASSWORD in .env.local only (never commit)

npm install
npm run db:push
npm run db:seed
```

Also set the same `DEV_AUTH_SECRET` and `MEETSUITE_WEB_ORIGIN=http://localhost:3000` in `MeetSuite/.env` (see `MeetSuite/.env.example`).

From monorepo root, `npm run dev` starts **web + desktop** with attach-if-healthy (see root `scripts/dev.mjs`). Running `dev:web` and `dev:desktop` in separate terminals avoids port fights on **3000** (desktop Vite uses **5173**).

## Local database

Postgres 16 runs via root `docker-compose.yml` as service **`business-suite-db`** on port **5432**.

| Item | Value (local Docker only) |
|------|---------------------------|
| Host | `localhost:5432` |
| Database | `meetsuite_dev` |
| User | `meetsuite` |
| Password | `meetsuite_dev` |

`DATABASE_URL` for the app (in `.env.local`):

```text
postgresql://meetsuite:meetsuite_dev@localhost:5432/meetsuite_dev
```

Root scripts: `npm run db:up`, `npm run db:down`, `npm run db:logs`.

If `db:up` fails with **port 5432 already allocated**, stop the other Postgres on that port or change the published port in `docker-compose.yml` and `DATABASE_URL` together.

**Seed:** `npm run db:seed` reads `DEV_SEED_EMAIL` and `DEV_SEED_PASSWORD` from `.env.local`. If those are unset, seed exits with a warning (no failure). Your real login password must live only in `.env.local` — never in git-tracked files.

## Dev login journey

1. Desktop: open login window → **Login** → browser opens `http://localhost:3000/login?desktop=true`.
2. Sign in with the user created by `db:seed` (credentials from `.env.local`).
3. Browser visits `/desktop-callback` → `POST /api/auth/generate-token` (HTTP-only session cookie).
4. Page redirects to `businesssuite://auth-callback?token=...&email=...`.
5. MeetSuite main process parses the deep link, stores a **dev-only** opaque token, and updates `AuthSession` (email from callback — no hardcoded fixture).

## API (dev)

| Route | Purpose |
|-------|---------|
| `GET /api/health` | Dev orchestrator readiness |
| `POST /api/auth/dev-login` | Email/password (DB + bcrypt) → HTTP-only session cookie |
| `POST /api/auth/generate-token` | Session cookie → opaque desktop dev token |
| `POST /api/deepgram/token` | Dev Bearer or session → short-lived Deepgram key (`DEEPGRAM_API_KEY` server-only) |
| `POST /api/ai/solve-stream` | Dev Bearer or session → Requesty SSE Glance/Speak (`REQUESTY_API_KEY` server-only) |

### API smoke (after login)

With a valid desktop dev token in `$TOKEN` (from generate-token / auth callback):

```powershell
curl -s -X POST http://localhost:3000/api/deepgram/token `
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "{}"
```

```powershell
curl -N -X POST http://localhost:3000/api/ai/solve-stream `
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" `
  -d '{"question":"What is our pilot timeline?","mode":"glance","context":"Pilot starts in two weeks."}'
```

Requires `DEEPGRAM_API_KEY` and `REQUESTY_API_KEY` in `.env.local`.

## Marketing site (auth, account, forms)

| Route | Purpose |
|-------|---------|
| `/` | Marketing home (Figma HTML port) |
| `/login`, `/signup`, `/forgot-password` | Email/password auth |
| `/account` | Dashboard (session required) |
| `/about`, `/blog`, `/legal` | Footer links — honest placeholders until content ships |
| `POST /api/auth/forgot` | Reset token in DB; dev logs `devResetLink` |
| `GET/POST /api/auth/reset-password` | Validate token / set new password |
| `POST /api/auth/oauth/[provider]` | Google/Microsoft — 501 until IdP env + redirect flow |
| `GET /api/account/usage` | Plan meters + recent `call_sessions` |
| `POST /api/account/sync-usage` | Desktop call-session sync (auth required) |
| `POST /api/ai/feedback` | Copilot response thumbs up/down persistence |
| `POST /api/billing/checkout` | Razorpay order/subscription — 503 without `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` |
| `POST /api/billing/verify` | Verify Checkout payment signature; upgrade `User.plan` |
| `POST /api/billing/webhook` | Razorpay webhooks (`payment.captured`, subscriptions) — requires `RAZORPAY_WEBHOOK_SECRET` |
| `POST /api/contact`, `POST /api/waitlist` | Persisted + rate limited |

### Tests

```bash
npm run typecheck
npm run test              # vitest (lib unit/API contract helpers)
npm run test:e2e:install  # once — Chromium for Playwright
npm run test:e2e          # smoke: /, login→account, /about, /legal
```

E2E login uses `DEV_SEED_EMAIL` / `DEV_SEED_PASSWORD` from `.env.local` (skipped if unset).

### Vercel production (manual)

```text
cd "MeetSuite Website"
npm run db:migrate          # after pulling prisma migrations (requires DATABASE_URL)
npm run build
npx vercel --prod           # set NEXT_PUBLIC_SITE_URL / MEETSUITE_PROD_WEB_ORIGIN in Vercel project env
```

`robots.txt` and `sitemap.xml` are generated at build time. Vercel Analytics loads from root layout only (no page markup changes).

### Env vars (no secrets in git)

| Variable | Required | Purpose |
|----------|----------|---------|
| `DATABASE_URL` | Yes | Postgres for users, sessions, forms |
| `DEV_AUTH_SECRET` | Yes (≥16 chars) | Signed web session cookie |
| `DEV_SEED_EMAIL` / `DEV_SEED_PASSWORD` | For seed + E2E | Local dev user |
| `MEETSUITE_WEB_ORIGIN` | Optional | Forgot-password dev reset link base |
| `MEETSUITE_PROD_WEB_ORIGIN` / `NEXT_PUBLIC_SITE_URL` | Production | Canonical origin for desktop + SEO metadata |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | OAuth prod | Google sign-in |
| `MICROSOFT_CLIENT_ID` / `MICROSOFT_CLIENT_SECRET` | OAuth prod | Microsoft sign-in |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Billing prod | Checkout + server API |
| `RAZORPAY_WEBHOOK_SECRET` | Billing prod | `POST /api/billing/webhook` signature verification |
| `RAZORPAY_CURRENCY` | Optional (default `INR`) | Checkout currency |
| `RAZORPAY_*_AMOUNT` | Optional | Override Pro/Team month/year amounts (smallest unit) |
| `RAZORPAY_PLAN_*_ID` | Optional | Use Razorpay Subscription plans instead of one-shot orders |
| `DEEPGRAM_API_KEY`, `REQUESTY_*` | Desktop APIs | Unchanged from dev API section |

Session cookies: `httpOnly`, `sameSite=lax`, `secure` in production.

### Razorpay billing (manual)

1. Copy Razorpay keys into `.env.local`; run `npm run db:push` after pulling schema changes (`razorpay_customer_id`, `last_payment_at`).
2. Set `RAZORPAY_CURRENCY` and `RAZORPAY_*_AMOUNT` to match your Razorpay account (test mode: use dashboard test keys).
3. Sign in → **Account** → **Billing** → **Upgrade to Pro** — Checkout opens when keys are valid.
4. After payment, `/api/billing/verify` upgrades the plan; refresh shows **Pro** on Overview/Billing.
5. In production, configure Razorpay Dashboard → Webhooks → `https://<your-host>/api/billing/webhook` with `RAZORPAY_WEBHOOK_SECRET`. Events: `payment.captured`, `subscription.activated`, `subscription.charged`.

## vs OfferLetter

| OfferLetter | Business Suite (dev) |
|-------------|----------------------|
| Supabase session | Local Postgres + Prisma |
| PASETO v3.local | HMAC-signed opaque dev blob |
| `offerletter://` | `businesssuite://` |
| Production billing/subscription in token | Deferred to Phase 2 |

**Phase 2 prod:** PKCE authorization code flow, real IdP, OS keychain token storage, no token-in-URL in production builds where avoidable.

## Deploying
See [VERCEL_DEPLOY.md](VERCEL_DEPLOY.md).
