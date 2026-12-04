# Triwiilow — Security Checklist

- [x] `.env*` (except `.env.example`) excluded in `.gitignore`
- [x] `.env.example` contains placeholders only (no real passwords, keys, or personal emails)
- [x] `SUPABASE_SERVICE_ROLE_KEY`, `GMAIL_SMTP_PASSWORD`, `RAZORPAY_KEY_SECRET`, `GOOGLE_PRIVATE_KEY` never prefixed with `NEXT_PUBLIC_`
- [x] Row Level Security enabled on all user, submission, assessment, certificate, and recruitment tables
- [x] Private storage buckets (`submissions`, `certificates`, `offer-letters`, `company-assets`) set to `public = false`
- [x] `assessment_answer_keys` inaccessible to intern/anon clients
- [x] Razorpay webhooks verified via raw-body HMAC-SHA256 signature
- [x] CSV exports neutralize formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`)
