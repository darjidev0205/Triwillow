# Triwiilow — Performance & Database Optimization Report

## 1. Public Media & Bundle Optimization
- Public background videos (`background1.mp4`: `0.52 MB`, `background2.mp4`: `0.80 MB`) and poster images (`background1-poster.jpg`, `background2-poster.jpg`) are compressed and lightweight.
- Shared First Load JS: `103 kB` (`next build`); homepage `/` First Load JS: `207 kB`.
- Note: Core Web Vitals (`LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1`) are optimization targets; live Lighthouse/CrUX measurements were not executed in this session.

## 2. Database Indexes Added (Migration `0013`)
- `idx_authorized_interns_email_lower` (`LOWER(email)`)
- `idx_authorized_interns_intern_id` (`intern_id`)
- `idx_enrollments_completion_domain` (`completion_status, domain_id`)
- `idx_submissions_enrollment_status` (`enrollment_id, status`)
- `idx_certificates_verification_id` (`verification_id`)
- `idx_system_error_logs_status` (`recovery_status, severity, created_at DESC`)
