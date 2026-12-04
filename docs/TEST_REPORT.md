# Triwiilow — Consolidated Test Report (Phases 1–6)

- `npm run typecheck` (`tsc --noEmit`): **PASS** (0 errors)
- `npm test` (`vitest run`): **PASS** (10/10 files, 34/34 tests passed)
- `npm run test:integration` (`tests/integration/phase3-4-5-e2e.test.ts`): **PASS** (live Supabase schema, 17 domains, 217+ projects, private storage buckets, atomic certificate refs, RLS isolation)
- `npm run lint` (`eslint`): **PASS** (0 errors, 1 pre-existing `<img>` warning in `src/components/student/certificates-client.tsx`)
- `npm run build` (`next build --turbopack`): **PASS** (146/146 static pages compiled)
- `npm run test:e2e` (Playwright browser suite), live Google Sheets API sync (awaiting `GOOGLE_PRIVATE_KEY`), and live Razorpay webhook delivery (awaiting public HTTPS URL & `RAZORPAY_WEBHOOK_SECRET`): **NOT RUN**
