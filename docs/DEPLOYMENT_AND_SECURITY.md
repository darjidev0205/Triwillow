# Deployment, Operations & Security Guide

## 1. Creating & Configuring Supabase
1. Create a new Supabase project.
2. Copy **Project URL**, **anon public key**, and **service_role secret key** (never prefix service role with `NEXT_PUBLIC_`).
3. Apply SQL migrations in the Supabase SQL Editor in order:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_and_functions.sql`
   - `supabase/migrations/0003_otp_verifications.sql`
   - `supabase/migrations/0004_private_internship_system.sql`
   - `supabase/seed/0001_roles_permissions.sql`
4. Verify all 5 storage buckets exist (`submissions`, `certificates`, `enquiry-attachments`, `resumes` as private; `public-assets` as public).

## 1B. Subdomain & Razorpay Setup
- Configure Cloudflare DNS CNAMEs pointing `apply.triwiilow.in`, `intern.triwiilow.in`, and `admin.triwiilow.in` to your Vercel deployment, and set `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_APPLY_URL`, `NEXT_PUBLIC_INTERN_URL`, and `NEXT_PUBLIC_ADMIN_URL` in Vercel.
- Add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`, and configure the Razorpay webhook endpoint to `https://triwiilow.in/api/webhooks/razorpay` for `payment.captured` and `payment.failed`.

## 2. Authentication & Google OAuth Setup
1. In Supabase **Authentication → URL Configuration**:
   - Set **Site URL** to `https://triwillo.in` (or your deployment URL).
   - Add Redirect URL: `https://triwillo.in/auth/callback` (and `http://localhost:3000/auth/callback` for local dev).
2. Enable **Confirm email** under Auth providers.
3. Optional Google OAuth:
   - Create OAuth credentials in Google Cloud Console with callback `https://<project-ref>.supabase.co/auth/v1/callback`.
   - Enable Google provider in Supabase and set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED="true"`.
4. Enable MFA (TOTP) in Supabase Auth settings for administrator accounts.

## 3. Initializing the First Super Admin Securely
Never hardcode administrator passwords in code or SQL.
1. Set `BOOTSTRAP_SUPER_ADMIN_EMAIL` and `BOOTSTRAP_SUPER_ADMIN_NAME` temporarily in `.env.local`.
2. Run `npm run db:seed`.
3. Remove `BOOTSTRAP_SUPER_ADMIN_*` from `.env.local`.
4. Visit `/forgot-password` on your deployed app to set your permanent Super Admin password via verified email recovery.

## 4. Configuring Resend Transactional Emails
1. Verify your sending domain (e.g., `triwillo.in`) in Resend by adding SPF/DKIM DNS records.
2. Set `RESEND_API_KEY` and `EMAIL_FROM="Triwiilow <noreply@triwillo.in>"`.
3. When `RESEND_API_KEY` is omitted, the platform safely records `skipped_unconfigured` in `email_events` without failing requests.

## 5. Deploying to Vercel & Cloudflare DNS
1. Import the repository into Vercel.
2. Configure all environment variables from `.env.example` in Vercel Project Settings (mark `SUPABASE_SERVICE_ROLE_KEY` and `APP_ENCRYPTION_SECRET` as Encrypted).
3. Add your custom domain (`triwillo.in` and `www.triwillo.in`) in Vercel.
4. In Cloudflare DNS:
   - Point apex `A` record (`@`) to `76.76.21.21` (or CNAME flattening to `cname.vercel-dns.com`).
   - Point `www` `CNAME` to `cname.vercel-dns.com`.
   - Set SSL/TLS mode to **Full (strict)** and enable Always Use HTTPS.

## 6. Backup & Recovery
- Enable Supabase Point-in-Time Recovery (PITR) or scheduled daily `pg_dump` backups for production databases.
- Periodically test backup restoration into a staging Supabase project before schema changes.

## 7. Security Checklist
- [x] `SUPABASE_SERVICE_ROLE_KEY` used strictly in server-only modules (`src/lib/supabase/admin.ts`)
- [x] Row Level Security enabled on all 40+ public tables
- [x] Auth signup trigger hardcodes `account_type = 'student'`
- [x] Server-side RBAC checks (`assertApiPermission`) on every admin API route
- [x] Rate limiting & honeypot validation on `/api/enquiries` and `/api/verify/[verificationId]`
- [x] Private storage buckets with magic-byte upload checks and short-lived signed URLs
- [x] CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy headers in `next.config.ts`
- [x] `X-Robots-Tag: noindex, nofollow` on `/dashboard/*` and `/admin/*`
- [x] Immutable `audit_logs` table protected by database trigger
