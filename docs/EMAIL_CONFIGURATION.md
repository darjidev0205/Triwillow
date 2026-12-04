# Triwiilow — Email Configuration

- **Primary Provider**: Gmail SMTP (`smtp.gmail.com:587` STARTTLS) via Nodemailer (`src/emails/send-email.ts`).
- **Optional Fallbacks**: Resend HTTP API & Brevo SMTP (disabled when `EMAIL_PROVIDER=gmail`).
- **Sender**: `Triwiilow Internship Team` (`GMAIL_SMTP_USER`), signatory `Dev / Head — Triwiilow`.
- **Logging & Queue**: `onboarding_email_events`, `email_events`, `notification_queue` (`max_attempts = 3`, bounded retries).
