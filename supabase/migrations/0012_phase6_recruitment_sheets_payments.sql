-- ============================================================================
-- Triwiilow Platform — Migration 0012: Phase 6 Recruitment, Sheets, Payments & Onboarding
-- Non-destructive, idempotent PostgreSQL / Supabase Migration
-- ============================================================================

-- 1. Extend recruitment_campaigns
ALTER TABLE public.recruitment_campaigns
  ADD COLUMN IF NOT EXISTS program_title TEXT,
  ADD COLUMN IF NOT EXISTS program_type TEXT NOT NULL DEFAULT 'supervised_internship'
    CHECK (program_type IN ('supervised_internship', 'project_training')),
  ADD COLUMN IF NOT EXISTS available_domain_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS google_form_url TEXT,
  ADD COLUMN IF NOT EXISTS google_sheet_id TEXT,
  ADD COLUMN IF NOT EXISTS application_open_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS application_close_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS available_seats INTEGER,
  ADD COLUMN IF NOT EXISTS duration_days INTEGER NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS batch_name TEXT,
  ADD COLUMN IF NOT EXISTS official_start_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS fee_paise INTEGER NOT NULL DEFAULT 0 CHECK (fee_paise >= 0),
  ADD COLUMN IF NOT EXISTS discount_paise INTEGER NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  ADD COLUMN IF NOT EXISTS payment_required BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS payment_deadline_days INTEGER NOT NULL DEFAULT 7,
  ADD COLUMN IF NOT EXISTS refund_policy TEXT DEFAULT 'Standard Triwiilow refund policy applies before account activation.',
  ADD COLUMN IF NOT EXISTS auto_provision_after_payment BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'draft';

ALTER TABLE public.recruitment_campaigns
  DROP CONSTRAINT IF EXISTS recruitment_campaigns_status_check;

ALTER TABLE public.recruitment_campaigns
  ADD CONSTRAINT recruitment_campaigns_status_check
  CHECK (status IN ('draft', 'active', 'paused', 'closed', 'archived'));

-- 2. Extend applications for external Google Forms / CSV recruitment
ALTER TABLE public.applications
  ALTER COLUMN student_id DROP NOT NULL,
  ALTER COLUMN program_id DROP NOT NULL,
  ALTER COLUMN domain_id DROP NOT NULL;

ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.recruitment_campaigns(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reference_id TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS applicant_name TEXT,
  ADD COLUMN IF NOT EXISTS applicant_email TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS college TEXT,
  ADD COLUMN IF NOT EXISTS course TEXT,
  ADD COLUMN IF NOT EXISTS semester TEXT,
  ADD COLUMN IF NOT EXISTS graduation_year TEXT,
  ADD COLUMN IF NOT EXISTS preferred_domain TEXT,
  ADD COLUMN IF NOT EXISTS alternative_domain TEXT,
  ADD COLUMN IF NOT EXISTS technical_skills TEXT,
  ADD COLUMN IF NOT EXISTS linkedin_url TEXT,
  ADD COLUMN IF NOT EXISTS github_url TEXT,
  ADD COLUMN IF NOT EXISTS resume_url TEXT,
  ADD COLUMN IF NOT EXISTS duration_preference TEXT,
  ADD COLUMN IF NOT EXISTS privacy_consent BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS terms_acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'not_required',
  ADD COLUMN IF NOT EXISTS assigned_batch TEXT,
  ADD COLUMN IF NOT EXISTS assigned_duration_days INTEGER,
  ADD COLUMN IF NOT EXISTS source_type TEXT NOT NULL DEFAULT 'manual'
    CHECK (source_type IN ('google_sheets', 'csv_import', 'manual', 'portal')),
  ADD COLUMN IF NOT EXISTS source_response_hash TEXT,
  ADD COLUMN IF NOT EXISTS raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.applications
  DROP CONSTRAINT IF EXISTS applications_status_check;

ALTER TABLE public.applications
  ADD CONSTRAINT applications_status_check
  CHECK (status IN (
    'draft',
    'new_application',
    'submitted',
    'under_review',
    'shortlisted',
    'approved',
    'rejected',
    'waitlisted',
    'payment_pending',
    'payment_verified',
    'provisioning_pending',
    'intern_account_created',
    'withdrawn'
  ));

CREATE INDEX IF NOT EXISTS idx_applications_email_lower
  ON public.applications (LOWER(applicant_email));
CREATE INDEX IF NOT EXISTS idx_applications_campaign
  ON public.applications (campaign_id, status);

-- 3. Google Sheets Integrations & Field Mappings
CREATE TABLE IF NOT EXISTS public.google_sheet_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES public.recruitment_campaigns(id) ON DELETE SET NULL,
  spreadsheet_id TEXT NOT NULL,
  worksheet_name TEXT NOT NULL DEFAULT 'Form Responses 1',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sync_interval_minutes INTEGER NOT NULL DEFAULT 60,
  connection_status TEXT NOT NULL DEFAULT 'configured'
    CHECK (connection_status IN ('configured', 'connected', 'error', 'disconnected')),
  last_synced_at TIMESTAMPTZ,
  last_failed_at TIMESTAMPTZ,
  last_error TEXT,
  total_imported_count INTEGER NOT NULL DEFAULT 0,
  total_skipped_count INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_google_sheet_integrations_updated_at ON public.google_sheet_integrations;
CREATE TRIGGER trg_google_sheet_integrations_updated_at
  BEFORE UPDATE ON public.google_sheet_integrations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.spreadsheet_field_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id UUID REFERENCES public.google_sheet_integrations(id) ON DELETE CASCADE,
  campaign_id UUID REFERENCES public.recruitment_campaigns(id) ON DELETE CASCADE,
  source_column TEXT NOT NULL,
  target_field TEXT NOT NULL,
  is_required BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.application_import_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id UUID REFERENCES public.google_sheet_integrations(id) ON DELETE SET NULL,
  campaign_id UUID REFERENCES public.recruitment_campaigns(id) ON DELETE SET NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('google_sheets', 'csv_import')),
  trigger_mode TEXT NOT NULL DEFAULT 'manual' CHECK (trigger_mode IN ('manual', 'scheduled', 'dry_run')),
  total_rows INTEGER NOT NULL DEFAULT 0,
  imported_count INTEGER NOT NULL DEFAULT 0,
  skipped_duplicate_count INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('running', 'completed', 'failed', 'preview')),
  error_summary TEXT,
  triggered_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.application_import_errors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES public.application_import_jobs(id) ON DELETE CASCADE,
  row_number INTEGER NOT NULL,
  candidate_email TEXT,
  error_reason TEXT NOT NULL,
  raw_row JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.external_form_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES public.recruitment_campaigns(id) ON DELETE CASCADE,
  application_id UUID REFERENCES public.applications(id) ON DELETE SET NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('google_sheets', 'csv_import')),
  source_response_id TEXT,
  source_response_hash TEXT NOT NULL,
  raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(campaign_id, source_response_hash)
);

-- 4. Application Screening, Notes & History
CREATE TABLE IF NOT EXISTS public.application_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.candidate_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Payments, Manual UPI, Reconciliation & Fee Waivers
ALTER TABLE public.payment_invitations
  ADD COLUMN IF NOT EXISTS payment_mode TEXT NOT NULL DEFAULT 'razorpay'
    CHECK (payment_mode IN ('free', 'manual_upi', 'manual_bank', 'razorpay', 'fee_waiver')),
  ADD COLUMN IF NOT EXISTS payment_link_id TEXT,
  ADD COLUMN IF NOT EXISTS payment_link_url TEXT,
  ADD COLUMN IF NOT EXISTS deadline_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS refund_terms TEXT;

ALTER TABLE public.payment_transactions
  ADD COLUMN IF NOT EXISTS utr_reference TEXT,
  ADD COLUMN IF NOT EXISTS receipt_url TEXT,
  ADD COLUMN IF NOT EXISTS verification_note TEXT,
  ADD COLUMN IF NOT EXISTS verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS provider_fee_paise INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS net_amount_paise INTEGER;

CREATE TABLE IF NOT EXISTS public.payment_reconciliation_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID REFERENCES public.payment_transactions(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  provider_reference TEXT,
  expected_paise INTEGER NOT NULL,
  settled_paise INTEGER NOT NULL,
  reconciliation_status TEXT NOT NULL DEFAULT 'matched'
    CHECK (reconciliation_status IN ('matched', 'mismatch', 'pending')),
  notes TEXT,
  reconciled_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reconciled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.fee_waivers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL UNIQUE REFERENCES public.applications(id) ON DELETE CASCADE,
  waived_amount_paise INTEGER NOT NULL DEFAULT 0,
  reason TEXT NOT NULL,
  approved_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Provisioning Jobs, Notification Templates & Persistent Queue
CREATE TABLE IF NOT EXISTS public.provisioning_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  authorized_intern_id UUID REFERENCES public.authorized_interns(id) ON DELETE SET NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'succeeded', 'failed')),
  error_message TEXT,
  triggered_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notification_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  body_html TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notification_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key TEXT NOT NULL,
  recipient_email TEXT NOT NULL,
  recipient_name TEXT,
  application_id UUID REFERENCES public.applications(id) ON DELETE SET NULL,
  enrollment_id UUID REFERENCES public.enrollments(id) ON DELETE SET NULL,
  subject TEXT NOT NULL,
  body_html TEXT NOT NULL,
  idempotency_key TEXT UNIQUE,
  scheduled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  attempt_count INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'accepted_by_provider', 'failed', 'permanently_failed', 'cancelled')),
  provider_reference TEXT,
  last_error TEXT,
  next_retry_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notification_queue_status
  ON public.notification_queue(status, scheduled_at);

-- 7. Row Level Security for Phase 6 tables
ALTER TABLE public.google_sheet_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spreadsheet_field_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_import_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_import_errors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.external_form_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_reconciliation_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_waivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provisioning_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_queue ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p6_admin_gsi ON public.google_sheet_integrations;
CREATE POLICY p6_admin_gsi ON public.google_sheet_integrations
  FOR ALL USING (public.is_admin_user(auth.uid())) WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS p6_admin_sfm ON public.spreadsheet_field_mappings;
CREATE POLICY p6_admin_sfm ON public.spreadsheet_field_mappings
  FOR ALL USING (public.is_admin_user(auth.uid())) WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS p6_admin_aij ON public.application_import_jobs;
CREATE POLICY p6_admin_aij ON public.application_import_jobs
  FOR ALL USING (public.is_admin_user(auth.uid())) WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS p6_admin_aie ON public.application_import_errors;
CREATE POLICY p6_admin_aie ON public.application_import_errors
  FOR ALL USING (public.is_admin_user(auth.uid())) WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS p6_admin_efr ON public.external_form_responses;
CREATE POLICY p6_admin_efr ON public.external_form_responses
  FOR ALL USING (public.is_admin_user(auth.uid())) WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS p6_admin_ash ON public.application_status_history;
CREATE POLICY p6_admin_ash ON public.application_status_history
  FOR ALL USING (public.is_admin_user(auth.uid())) WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS p6_admin_cn ON public.candidate_notes;
CREATE POLICY p6_admin_cn ON public.candidate_notes
  FOR ALL USING (public.is_admin_user(auth.uid())) WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS p6_admin_prr ON public.payment_reconciliation_records;
CREATE POLICY p6_admin_prr ON public.payment_reconciliation_records
  FOR ALL USING (public.is_admin_user(auth.uid())) WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS p6_admin_fw ON public.fee_waivers;
CREATE POLICY p6_admin_fw ON public.fee_waivers
  FOR ALL USING (public.is_admin_user(auth.uid())) WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS p6_admin_pj ON public.provisioning_jobs;
CREATE POLICY p6_admin_pj ON public.provisioning_jobs
  FOR ALL USING (public.is_admin_user(auth.uid())) WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS p6_admin_nt ON public.notification_templates;
CREATE POLICY p6_admin_nt ON public.notification_templates
  FOR ALL USING (public.is_admin_user(auth.uid())) WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS p6_admin_nq ON public.notification_queue;
CREATE POLICY p6_admin_nq ON public.notification_queue
  FOR ALL USING (public.is_admin_user(auth.uid())) WITH CHECK (public.is_admin_user(auth.uid()));

-- 8. Seed Default Notification Templates (idempotent)
INSERT INTO public.notification_templates (template_key, title, subject, body_html, is_enabled)
SELECT v.template_key, v.title, v.subject, v.body_html, TRUE
FROM (
  VALUES
    ('application_received', 'Application Received', 'Triwiilow — Application Received ({reference_id})', '<p>Hi {candidate_name},</p><p>We received your application ({reference_id}) for {domain_name}.</p>', TRUE),
    ('candidate_shortlisted', 'Candidate Shortlisted', 'Triwiilow — You Have Been Shortlisted', '<p>Hi {candidate_name},</p><p>Your application for {domain_name} has been shortlisted for review.</p>', TRUE),
    ('application_approved', 'Application Approved', 'Triwiilow — Application Approved', '<p>Hi {candidate_name},</p><p>Congratulations! Your application for {domain_name} has been approved.</p>', TRUE),
    ('candidate_waitlisted', 'Candidate Waitlisted', 'Triwiilow — Application Waitlisted', '<p>Hi {candidate_name},</p><p>Your application has been placed on our waitlist.</p>', TRUE),
    ('application_rejected', 'Application Status Update', 'Triwiilow — Application Update', '<p>Hi {candidate_name},</p><p>Thank you for applying to Triwiilow. We are unable to proceed at this time.</p>', TRUE),
    ('payment_invitation', 'Payment Invitation', 'Triwiilow — Complete Enrollment Fee ({reference_id})', '<p>Hi {candidate_name},</p><p>Please complete your program fee of {amount_display} by {deadline} via: {payment_url}</p>', TRUE),
    ('payment_reminder', 'Payment Reminder', 'Triwiilow — Payment Reminder ({reference_id})', '<p>Hi {candidate_name},</p><p>Reminder to complete your enrollment fee before {deadline}.</p>', TRUE),
    ('payment_verified', 'Payment Verified', 'Triwiilow — Payment Verified', '<p>Hi {candidate_name},</p><p>Your payment has been verified. Your intern account is being provisioned.</p>', TRUE),
    ('offer_letter_activation', 'Offer Letter & Activation', 'Welcome to Triwiilow — Offer Letter & Portal Activation', '<p>Hi {candidate_name},</p><p>Your Intern ID is {intern_id}. Activate your account at {activation_url}.</p>', TRUE),
    ('activation_reminder', 'Activation Reminder', 'Triwiilow — Activate Your Intern Portal Account', '<p>Hi {candidate_name},</p><p>Please activate your Triwiilow Intern Portal account ({intern_id}).</p>', TRUE),
    ('program_starting', 'Program Starting Reminder', 'Triwiilow — Your Program Starts Soon', '<p>Hi {candidate_name},</p><p>Your {domain_name} program starts on {start_date}.</p>', TRUE),
    ('project_deadline', 'Project Deadline Reminder', 'Triwiilow — Upcoming Project Deadline', '<p>Hi {candidate_name},</p><p>Please submit your remaining projects before {end_date}.</p>', TRUE),
    ('project_evaluation', 'Project Evaluation Notification', 'Triwiilow — Project Review Update', '<p>Hi {candidate_name},</p><p>Your project submission has been evaluated.</p>', TRUE),
    ('program_completed', 'Program Completion', 'Congratulations! Your Triwiilow Program Is Completed', '<p>Hi {candidate_name},</p><p>Your program completion has been verified.</p>', TRUE),
    ('certificate_issued', 'Certificate Issuance', 'Congratulations! Your Triwiilow Certificate Is Ready', '<p>Hi {candidate_name},</p><p>Your certificate ({certificate_reference}) is ready in your portal.</p>', TRUE)
) AS v(template_key, title, subject, body_html, is_enabled)
ON CONFLICT (template_key) DO NOTHING;
