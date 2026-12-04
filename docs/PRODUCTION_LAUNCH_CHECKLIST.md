# Triwiilow — Production Launch Checklist

- [x] Production `next build` passes with 0 errors
- [x] Live website opens (`https://triwillow.vercel.app` returns HTTP 200)
- [x] Production canonical URL utility & email localhost guard active
- [x] Hobby-compatible daily cron (`0 2 * * *`) configured in `vercel.json`
- [x] Supabase RLS & private buckets (`submissions`, `certificates`, `offer-letters`) verified
- [x] System Health Center (`/admin/system-health`), Feature Flags & Maintenance Mode deployed
- [x] GitHub Actions CI pipeline (`.github/workflows/ci.yml`) configured
- [ ] Set `NEXT_PUBLIC_APP_URL=https://triwillow.vercel.app`, `CRON_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in Vercel Environment Variables
- [ ] Add `https://triwillow.vercel.app/**` to Supabase Auth Redirect URLs
- [ ] Upload `GOOGLE_PRIVATE_KEY` if live Google Sheets API sync is desired (CSV import works immediately)
- [ ] Upgrade Vercel & Supabase plans when transitioning from Hobby testing to commercial launch
