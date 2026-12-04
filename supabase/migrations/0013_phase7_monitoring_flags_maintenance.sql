-- ============================================================================
-- Triwiilow Platform — Migration 0013: Phase 7 Monitoring, Flags, Maintenance & Indexes
-- Non-destructive, idempotent PostgreSQL / Supabase Migration
-- ============================================================================

-- 1. Structured Error Logs (sanitized; never stores secrets, passwords, or tokens)
CREATE TABLE IF NOT EXISTS public.system_error_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  error_ref TEXT NOT NULL UNIQUE,
  service TEXT NOT NULL,
  correlation_id TEXT,
  environment TEXT NOT NULL DEFAULT 'production',
  severity TEXT NOT NULL DEFAULT 'error' CHECK (severity IN ('info', 'warning', 'error', 'critical')),
  message TEXT NOT NULL,
  recovery_status TEXT NOT NULL DEFAULT 'open' CHECK (recovery_status IN ('open', 'acknowledged', 'resolved')),
  acknowledged_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_system_error_logs_status
  ON public.system_error_logs(recovery_status, severity, created_at DESC);

-- 2. Diagnostic Runs
CREATE TABLE IF NOT EXISTS public.system_diagnostic_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  overall_status TEXT NOT NULL CHECK (overall_status IN ('operational', 'degraded', 'failed')),
  results JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Server-Side Feature Flags
CREATE TABLE IF NOT EXISTS public.platform_feature_flags (
  flag_key TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.platform_feature_flags (flag_key, label, description, is_enabled)
VALUES
  ('google_sheets_integration', 'Google Sheets Integration', 'Allow Google Sheets API synchronization.', TRUE),
  ('auto_sheet_sync', 'Daily Scheduled Sync', 'Run daily cron synchronization when CRON_SECRET is configured.', TRUE),
  ('razorpay_payments', 'Razorpay Online Payments', 'Allow automated Razorpay payment links when configured.', TRUE),
  ('auto_provisioning', 'Automatic Intern Provisioning', 'Provision accounts automatically after verified payment.', TRUE),
  ('auto_onboarding_emails', 'Automated Onboarding Emails', 'Send offer letter and activation emails via Gmail SMTP.', TRUE),
  ('final_assessments', 'Final Assessments', 'Enable domain-wise final assessments where required.', TRUE),
  ('auto_certificate_issuance', 'Automatic Certificate Issuance', 'Issue certificates automatically upon completion when template allows.', FALSE),
  ('bulk_admin_actions', 'Bulk Administrator Operations', 'Allow bulk shortlist, approval, and provisioning actions.', TRUE),
  ('scheduled_daily_cron', 'Scheduled Daily Background Jobs', 'Process pending notification queue items daily.', TRUE)
ON CONFLICT (flag_key) DO NOTHING;

-- 4. Maintenance Mode Configuration
CREATE TABLE IF NOT EXISTS public.platform_maintenance_config (
  singleton_key TEXT PRIMARY KEY DEFAULT 'default',
  maintenance_banner TEXT,
  pause_new_applications BOOLEAN NOT NULL DEFAULT FALSE,
  pause_new_payments BOOLEAN NOT NULL DEFAULT FALSE,
  pause_new_enrollments BOOLEAN NOT NULL DEFAULT FALSE,
  pause_nonessential_automation BOOLEAN NOT NULL DEFAULT FALSE,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.platform_maintenance_config (singleton_key)
VALUES ('default')
ON CONFLICT (singleton_key) DO NOTHING;

-- 5. Performance Indexes for High-Frequency Search & Dashboard Queries
CREATE INDEX IF NOT EXISTS idx_authorized_interns_email_lower
  ON public.authorized_interns (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_authorized_interns_intern_id
  ON public.authorized_interns (intern_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_completion_domain
  ON public.enrollments (completion_status, domain_id);
CREATE INDEX IF NOT EXISTS idx_submissions_enrollment_status
  ON public.submissions (enrollment_id, status);
CREATE INDEX IF NOT EXISTS idx_certificates_verification_id
  ON public.certificates (verification_id);

-- 6. Row Level Security for Phase 7 Operational Tables
ALTER TABLE public.system_error_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_diagnostic_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_maintenance_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p7_admin_sel ON public.system_error_logs;
CREATE POLICY p7_admin_sel ON public.system_error_logs
  FOR ALL USING (public.is_admin_user(auth.uid())) WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS p7_admin_sdr ON public.system_diagnostic_runs;
CREATE POLICY p7_admin_sdr ON public.system_diagnostic_runs
  FOR ALL USING (public.is_admin_user(auth.uid())) WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS p7_admin_pff ON public.platform_feature_flags;
CREATE POLICY p7_admin_pff ON public.platform_feature_flags
  FOR ALL USING (public.is_admin_user(auth.uid())) WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS p7_admin_pmc ON public.platform_maintenance_config;
CREATE POLICY p7_admin_pmc ON public.platform_maintenance_config
  FOR ALL USING (public.is_admin_user(auth.uid())) WITH CHECK (public.is_admin_user(auth.uid()));
