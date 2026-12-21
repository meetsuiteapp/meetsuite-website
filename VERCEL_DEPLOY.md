# Deploying the MeetSuite website to Vercel

This repo is self-contained: the shared packages are vendored in `packages/` and `package-lock.json` is included. A clean clone installs, type-checks, passes its unit tests and builds (48 pages) with no other folder present.

## 1. Database (required before anything works)
Create a hosted PostgreSQL database (Vercel Postgres, Neon, Supabase, …) and use a **pooled** connection string with `sslmode=require` as `DATABASE_URL`. Then, from your machine, with that URL set:

```
npx prisma migrate deploy
```

This applies the four migrations in `prisma/migrations/` to the empty database. Do not use `db push` or `--accept-data-loss` on a real database.

## 2. Vercel project
- Import this GitHub repo. Framework: Next.js (detected). `vercel.json` already sets `npm install` / `npm run build`; the build runs `prisma generate` then `next build`.
- Node.js version: 22.x (Project Settings → General).
- Vercel Analytics / Speed Insights are already in the layout; enable them in the dashboard if you want data.

## 3. Environment variables (Production)
| Variable | Needed for | Notes |
|---|---|---|
| `DATABASE_URL` | everything | pooled Postgres URL |
| `AUTH_TOKEN_SECRET` | sessions | random string, 32+ characters |
| `NEXT_PUBLIC_SITE_URL` | canonical URLs, sitemap, CSRF origin check | your real domain, e.g. `https://your-domain.com`. If unset, the site uses Vercel's own host |
| `DEEPGRAM_API_KEY` | live transcription | server-side only |
| `REQUESTY_API_KEY`, `REQUESTY_BASE_URL` | AI answers, translation, post-call analysis | server-side only |
| `RESEND_API_KEY`, `EMAIL_FROM` | sign-up verification, password reset | **without these, sign-up and password reset refuse to run** (nobody can create an account). Verify your sender domain in Resend first |
| `GOOGLE_CLIENT_ID/SECRET`, `MICROSOFT_CLIENT_ID/SECRET` | social sign-in | optional; redirect URI `https://<domain>/api/auth/oauth/<provider>/callback` |
| `MEETSUITE_WINDOWS_DOWNLOAD_URL` | public `/download` page and account Download button | HTTPS URL of the installer (e.g. a GitHub Release asset). Until set, the page says the installer is not published yet |
| `MEETSUITE_DESKTOP_VERSION`, `MEETSUITE_WINDOWS_SHA256`, `MEETSUITE_INSTALLER_SIGNED` | download page details | optional; version label, checksum shown to users, and `1` only once the installer is code-signed (hides the SmartScreen note) |
| `NEXT_PUBLIC_SOCIAL_*`, `NEXT_PUBLIC_CAREERS_URL`, `NEXT_PUBLIC_HELP_URL` | footer links | optional; icons render without a destination until set |

Never set `DEV_LOGIN_ENABLED`, `DEV_AUTH_SECRET` or any `DEV_*` variable in production. Billing variables (`STRIPE_*`, `RAZORPAY_*`) stay unset until a payment provider is chosen.

## 4. After the first deploy
1. Open `/api/health` (should return `{"ok":true,…}`), `/`, `/login`, `/signup`, `/sitemap.xml`.
2. Create a test account (needs the email variables), confirm the verification email arrives.
3. Download and run the desktop installer built with `MEETSUITE_PROD_WEB_ORIGIN=https://<your domain>`; sign in from the app.
4. Add your domain in Vercel → Domains, then set `NEXT_PUBLIC_SITE_URL` to it and redeploy.

## Keeping the vendored packages in sync
The originals live in the Business Suite monorepo (`packages/`). After changing them there, run `npm run sync:website-packages` at the monorepo root, then commit this repo. `npm run check:website-packages` fails if they differ.
