# Triwiilow — Implementation Status

> **Brand Configuration:** Centralized in `src/config/brand.ts` (`Triwiilow`, tagline `Build. Learn. Create. Grow.`), supporting subdomain URLs (`triwiilow.in`, `apply.triwiilow.in`, `intern.triwiilow.in`, `admin.triwiilow.in`) and local path-based equivalents.

| Area | Module / Feature | Status | Notes |
|---|---|---|---|
| Public Site | Business-Only Navbar, Hero, Footer & Pages | Tested | Removed public internship/signup links; 4-color SVG brand mark; Hero updated (`Powering Digital Growth`) |
| Public Site | 14 Services, Detail Pages & Client Enquiries | Implemented | Rate-limited enquiry API, reference ID, private attachments, Brevo/Resend confirmation |
| Public Site | Direct Certificate Verification (`/verify`) | Tested | Privacy-safe public verification via direct link without advertising internship registration |
| Database | Core Schema & RLS (`0001`, `0002`, `0003`) | Implemented | Normalized tables, versioning, audit log immutability, OTP table |
| Database | Private Internship & Razorpay Migration (`0004`) | Implemented | Non-destructive: `recruitment_campaigns`, `payment_*`, `fee_waivers`, `refunds`, `intern_id_seq`, `intern_profiles`, `account_invitations`, private `resumes` bucket |
| Campaigns | Token-Gated Campaign Applications (`/apply/[token]`, `/c/[token]`) | Tested | Program/fee/refund disclosure, PDF resume upload, Email OTP verification, no pre-account creation |
| Payments | Razorpay Orders, Signature, Webhooks & Refunds | Tested | HMAC signature & webhook verification tested via Vitest; idempotent webhook deduplication; fee waivers |
| Provisioning | Automatic `TRW-YYYY-XXXXXX` Intern ID & Account Provisioning | Implemented | Idempotent provisioning after verified payment/waiver; fixed/individual start modes; branded Welcome Email |
| Private Login | Intern ID Login (`/intern/login`), Activation & Password Guard | Tested | No public registration link; brute-force rate limit; `must_change_password` enforced on layouts & APIs |
| Admin Portal | Campaigns, Applications, Payments, Interns, Email Logs & Funnel | Implemented | Resume signed URL viewer, shortlist/approve/waiver/payment invite, refunds, suspension, audit logs |
| Verification | Typecheck, ESLint, Vitest (16/16), Production Build, Playwright (16/16) | Tested | All automated checks passing after final code edits |
| External Config | Supabase API Keys, Session Pooler, Razorpay Keys, Brevo Login | Blocked | Requires live credentials in `.env.local` and running SQL migrations `0001`–`0004` + `npm run db:seed` |
