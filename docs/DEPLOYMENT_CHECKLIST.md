# Triwiilow — Production Deployment Checklist

## 1. Environment Variables
- [ ] `NEXT_PUBLIC_APP_URL` set to the canonical production HTTPS domain (never `http://localhost:3000` in production; `resolveVerificationBaseUrl()` blocks localhost certificate issuance in production).
- [ ] `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` configured in hosting secrets.
- [ ] `EMAIL_PROVIDER=gmail`, `GMAIL_SMTP_HOST=smtp.gmail.com`, `GMAIL_SMTP_PORT=587`, `GMAIL_SMTP_USER`, `GMAIL_SMTP_PASSWORD`, `EMAIL_FROM` configured.

## 2. Database & Storage
- [ ] Migrations `0001` through `0011` applied cleanly.
- [ ] Private storage buckets `submissions` and `certificates` verified (`public = false`).
- [ ] Default 17-domain completion rules, 17-domain assessments, and certificate templates seeded.

## 3. Certificate Governance
- [ ] Upload approved signatory signature & company seal in `/admin/settings` (if `require_signature_asset` is enabled on templates).
- [ ] Review `/admin/certificates/templates` and switch `issuance_mode` to `automatic` only when ready for automated issuance.
- [ ] Run `npm run typecheck`, `npm test`, `npm run lint`, `npm run build` before deployment.
