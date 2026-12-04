# Triwiilow — Email Automation & Queue Architecture

- **Primary Transport**: Gmail SMTP (`smtp.gmail.com:587` STARTTLS) via Nodemailer (`src/emails/send-email.ts`).
- **Notification Templates**: 15 configurable templates stored in `notification_templates` and toggleable in `/admin/settings/integrations`.
- **Persistent Queue**: `notification_queue` tracks `pending`, `processing`, `accepted_by_provider`, `failed`, `permanently_failed`, and `cancelled` with bounded retries (`max_attempts = 3`) and `idempotency_key` deduplication.
- **Scheduled Processing**: `/api/cron/phase6-sync` (authenticated via `CRON_SECRET`) processes queued emails and active Google Sheet syncs.
