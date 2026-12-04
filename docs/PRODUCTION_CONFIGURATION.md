# Triwiilow — Production Configuration Guide

## Required Environment Variables (Vercel / Production)
- `NEXT_PUBLIC_APP_URL`: Canonical HTTPS production URL (never `localhost`).
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`: Supabase credentials.
- `EMAIL_PROVIDER`, `GMAIL_SMTP_HOST`, `GMAIL_SMTP_PORT`, `GMAIL_SMTP_USER`, `GMAIL_SMTP_PASSWORD`, `EMAIL_FROM`: Gmail SMTP onboarding & certificate emails.
- `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`: Google Sheets API v4 read-only service account.
- `PAYMENTS_ENABLED`, `PAYMENT_PROVIDER`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`: Razorpay payment links & webhook verification.
- `CRON_SECRET`: Bearer token for `/api/cron/phase6-sync`.
