# Triwiilow — Phase 7 Security & Dependency Audit

## 1. Secrets & Repository Hygiene
- `.env*` (except `.env.example`) excluded in `.gitignore`; `.env.example` contains placeholders only.
- Outbound production emails reject `localhost` / `127.0.0.1` URLs via `assertNoLocalhostInProductionEmail`.
- Request `Host`/`Origin` headers are never trusted for authentication, activation, reset, or payment links (`src/lib/app-url.ts`).

## 2. Dependency Audit (`npm audit`)
- Observed: `2` vulnerabilities (`1 moderate`, `1 high` — `postcss` nested inside `next@15.5.29`, `0 critical`).
- Assessment: `postcss` runs at build time on trusted local CSS/Tailwind sources, not on untrusted runtime user input. Upgrading requires a breaking major Next.js 16 bump (`npm audit fix --force`), which was intentionally avoided to preserve Next.js 15 stability.

## 3. Database, Storage & API Security
- RLS enabled across all Phase 1–7 tables; `assessment_answer_keys` and private buckets (`submissions`, `certificates`, `offer-letters`) are inaccessible to unauthenticated/anon clients.
- Razorpay webhooks verify raw-body HMAC-SHA256 signatures and deduplicate `event_id`.
- Note on rate limiting: `src/lib/rate-limit.ts` uses in-memory sliding windows per serverless instance; for high-scale commercial traffic, pair with Upstash Redis / Vercel WAF rate limiting.
