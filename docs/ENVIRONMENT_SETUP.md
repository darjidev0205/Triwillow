# Triwiilow — Environment Setup

Copy `.env.example` to `.env.local` and configure:

- **Required Core**: `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- **Required Email (Gmail SMTP)**: `EMAIL_PROVIDER=gmail`, `GMAIL_SMTP_HOST=smtp.gmail.com`, `GMAIL_SMTP_PORT=587`, `GMAIL_SMTP_USER`, `GMAIL_SMTP_PASSWORD`, `EMAIL_FROM`
- **Optional Google Sheets**: `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY` (JSON private key from Google Cloud Console)
- **Optional Razorpay**: `PAYMENTS_ENABLED`, `PAYMENT_PROVIDER=razorpay`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- **Optional Cron / Security**: `CRON_SECRET`, `APP_ENCRYPTION_SECRET`, `ALLOWED_ORIGINS`
