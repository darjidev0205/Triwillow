# Triwiilow — Payment Integration Guide

## 1. Supported Payment Modes
- **Free / Fee-Waived Cohorts**: Automatically mark `payment_status` as `not_required` or `waived`.
- **Manual UPI / Bank Transfer**: Candidates submit UTR/reference; authorized administrators verify actual bank receipt in `/admin/recruitment/applications` (`verify_manual_payment`) with duplicate-UTR prevention and audit logging.
- **Razorpay (Test & Live)**: Controlled by `PAYMENTS_ENABLED=true`, `PAYMENT_PROVIDER=razorpay`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`.

## 2. Webhook Setup
- Configure Razorpay Webhook URL to `https://YOUR-DOMAIN/api/webhooks/razorpay` for events `payment_link.paid`, `payment.captured`, and `payment.failed`.
- Never authorize portal access from frontend callbacks; only verified server webhooks or admin manual verification unlock provisioning.
