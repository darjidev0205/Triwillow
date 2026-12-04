# Triwiilow — Phase 6 Development Checklist

Status Legend: `Not Started` | `In Progress` | `Implemented` | `Tested` | `Blocked`

## 1. Database & Configuration
- [x] `0012_phase6_recruitment_sheets_payments.sql` applied cleanly (`Tested`)
- [x] Razorpay Test API credentials & Google Service Account email configured in `.env.local` (`Tested`)
- [x] 15 `notification_templates` seeded (`Tested`)

## 2. Google Sheets, CSV & Recruitment Management
- [x] `phase6-sheets-csv-service.ts` Google Sheets API v4 RS256 JWT client & UTF-8 CSV parser (`Tested`)
- [x] Dry-run preview, column mapping inference, duplicate candidate prevention, CSV formula injection neutralization (`Tested`)
- [x] `/admin/recruitment`, `/admin/recruitment/campaigns`, `/admin/recruitment/imports`, `/admin/recruitment/applications` (`Implemented`)

## 3. Payment Invitations, Webhooks & Provisioning
- [x] `razorpay.ts` Payment Links API + payment fetch + webhook HMAC verification (`Tested`)
- [x] `/api/webhooks/razorpay` `payment_link.paid`, `payment.captured`, `payment.failed` with deduplication & amount validation (`Implemented`)
- [x] `phase6-recruitment-service.ts` manual UPI verification, fee waivers, automated provisioning + offer letter + activation link (`Implemented`)
- [x] `/admin/settings/integrations` & `/api/cron/phase6-sync` (`Implemented`)
