# Triwiilow — System Monitoring & Operations

- **System Health Center**: `/admin/system-health` (`src/app/admin/system-health/page.tsx`) runs live checks for Canonical URL, Supabase DB latency, Private Storage buckets, Gmail SMTP config, Sample A4 PDF rendering, Google Sheets API, Razorpay mode, and Daily Cron (`0 2 * * *`).
- **Structured Error Logs**: `system_error_logs` records sanitized errors (`TRW-ERR-...`) without passwords, tokens, or secrets, with Acknowledge / Resolve workflows.
- **Feature Flags & Maintenance Mode**: `platform_feature_flags` and `platform_maintenance_config` allow Super Admins to pause new applications/payments or disable optional integrations server-side.
