-- ============================================================================
-- Triwiilow Platform — Migration 0004: Private Internship, Campaigns,
-- Razorpay Payments, Intern ID Sequence & Activation Controls (Non-Destructive)
-- ============================================================================

-- ============================================================================
-- 1. RECRUITMENT CAMPAIGNS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.recruitment_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_name TEXT NOT NULL,
  campaign_token TEXT NOT NULL UNIQUE,
  program_id UUID NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
  available_domain_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  program_type TEXT NOT NULL DEFAULT 'project_training'
    CHECK (program_type IN ('project_training', 'supervised_internship')),
  description TEXT NOT NULL,
  eligibility_criteria TEXT NOT NULL,
  opens_at TIMESTAMPTZ NOT NULL,
  closes_at TIMESTAMPTZ NOT NULL,
  program_start_date TIMESTAMPTZ,
  start_mode TEXT NOT NULL DEFAULT 'individual_activation'
    CHECK (start_mode IN ('fixed_batch', 'individual_activation')),
  duration_days INTEGER NOT NULL DEFAULT 30 CHECK (duration_days > 0),
  max_seats INTEGER CHECK (max_seats IS NULL OR max_seats > 0),
  program_fee_paise INTEGER NOT NULL DEFAULT 0 CHECK (program_fee_paise >= 0),
  discount_type TEXT NOT NULL DEFAULT 'none' CHECK (discount_type IN ('none', 'flat', 'percent')),
  discount_value INTEGER NOT NULL DEFAULT 0 CHECK (discount_value >= 0),
  requires_approval BOOLEAN NOT NULL DEFAULT TRUE,
  payment_deadline_days INTEGER NOT NULL DEFAULT 5 CHECK (payment_deadline_days > 0),
  selection_process_text TEXT NOT NULL DEFAULT 'Application review -> Shortlist -> Payment / Fee Waiver -> Account Activation.',
  refund_policy_text TEXT NOT NULL DEFAULT 'Program fees are non-refundable once intern account activation and curriculum access are granted, except where required by law or duplicate charge.',
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'active', 'paused', 'closed', 'expired')),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_campaigns_token ON public.recruitment_campaigns(campaign_token);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON public.recruitment_campaigns(status);

DROP TRIGGER IF EXISTS trg_campaigns_updated_at ON public.recruitment_campaigns;
CREATE TRIGGER trg_campaigns_updated_at
  BEFORE UPDATE ON public.recruitment_campaigns
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 2. EXTEND APPLICATIONS FOR CAMPAIGN-BASED PRE-ACCOUNT INTAKE
-- ============================================================================

ALTER TABLE public.applications
  ALTER COLUMN student_id DROP NOT NULL;

ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS reference_id TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.recruitment_campaigns(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS applicant_name TEXT,
  ADD COLUMN IF NOT EXISTS applicant_email TEXT,
  ADD COLUMN IF NOT EXISTS applicant_phone TEXT,
  ADD COLUMN IF NOT EXISTS college TEXT,
  ADD COLUMN IF NOT EXISTS course TEXT,
  ADD COLUMN IF NOT EXISTS semester TEXT,
  ADD COLUMN IF NOT EXISTS graduation_year TEXT,
  ADD COLUMN IF NOT EXISTS technical_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS linkedin_url TEXT,
  ADD COLUMN IF NOT EXISTS github_url TEXT,
  ADD COLUMN IF NOT EXISTS resume_storage_path TEXT,
  ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS approved_fee_paise INTEGER,
  ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'not_requested'
    CHECK (payment_status IN ('not_requested', 'pending', 'processing', 'paid', 'failed', 'expired', 'refunded', 'disputed', 'waived'));

-- Replace status check constraint safely to include full recruitment workflow statuses
ALTER TABLE public.applications DROP CONSTRAINT IF EXISTS applications_status_check;
ALTER TABLE public.applications
  ADD CONSTRAINT applications_status_check CHECK (
    status IN (
      'draft',
      'submitted',
      'under_review',
      'shortlisted',
      'approved',
      'rejected',
      'waitlisted',
      'payment_pending',
      'payment_verified',
      'account_created',
      'withdrawn'
    )
  );

CREATE INDEX IF NOT EXISTS idx_applications_campaign ON public.applications(campaign_id);
CREATE INDEX IF NOT EXISTS idx_applications_applicant_email ON public.applications(applicant_email);

-- Prevent duplicate active applications per email & campaign
CREATE UNIQUE INDEX IF NOT EXISTS idx_applications_unique_campaign_email
  ON public.applications(campaign_id, lower(applicant_email))
  WHERE campaign_id IS NOT NULL AND applicant_email IS NOT NULL AND status NOT IN ('rejected', 'withdrawn');

CREATE TABLE IF NOT EXISTS public.application_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_app_history_app_id ON public.application_status_history(application_id);

-- ============================================================================
-- 3. PAYMENTS, INVITATIONS, WAIVERS, WEBHOOKS & REFUNDS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.payment_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  amount_paise INTEGER NOT NULL CHECK (amount_paise >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'expired', 'cancelled', 'waived')),
  expires_at TIMESTAMPTZ NOT NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_invitations_app ON public.payment_invitations(application_id);

DROP TRIGGER IF EXISTS trg_payment_invitations_updated_at ON public.payment_invitations;
CREATE TRIGGER trg_payment_invitations_updated_at
  BEFORE UPDATE ON public.payment_invitations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.payment_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE RESTRICT,
  invitation_id UUID REFERENCES public.payment_invitations(id) ON DELETE SET NULL,
  gateway TEXT NOT NULL DEFAULT 'razorpay' CHECK (gateway IN ('razorpay', 'fee_waiver', 'manual')),
  gateway_order_id TEXT UNIQUE,
  amount_paise INTEGER NOT NULL CHECK (amount_paise >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  receipt TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'created'
    CHECK (status IN ('created', 'attempted', 'paid', 'failed', 'expired')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_orders_app ON public.payment_orders(application_id);

DROP TRIGGER IF EXISTS trg_payment_orders_updated_at ON public.payment_orders;
CREATE TRIGGER trg_payment_orders_updated_at
  BEFORE UPDATE ON public.payment_orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.payment_orders(id) ON DELETE RESTRICT,
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE RESTRICT,
  gateway TEXT NOT NULL DEFAULT 'razorpay',
  gateway_payment_id TEXT UNIQUE,
  gateway_signature TEXT,
  amount_paise INTEGER NOT NULL CHECK (amount_paise >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  method TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'paid', 'failed', 'refunded', 'disputed')),
  failure_reason TEXT,
  verified_via TEXT CHECK (verified_via IN ('signature', 'webhook', 'manual_audit', 'fee_waiver')),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_tx_app ON public.payment_transactions(application_id);

CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gateway TEXT NOT NULL DEFAULT 'razorpay',
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.fee_waivers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL UNIQUE REFERENCES public.applications(id) ON DELETE RESTRICT,
  waiver_type TEXT NOT NULL DEFAULT 'admin_approved' CHECK (waiver_type IN ('zero_fee_campaign', 'admin_approved')),
  reason TEXT NOT NULL,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL REFERENCES public.payment_transactions(id) ON DELETE RESTRICT,
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE RESTRICT,
  gateway_refund_id TEXT UNIQUE,
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'initiated' CHECK (status IN ('initiated', 'processed', 'failed')),
  initiated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 4. INTERN ID SEQUENCE, INTERN PROFILES & ACCOUNT INVITATIONS
-- ============================================================================

CREATE SEQUENCE IF NOT EXISTS public.intern_id_seq START WITH 1 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION public.generate_intern_id(target_year INTEGER DEFAULT EXTRACT(YEAR FROM NOW())::INTEGER)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  seq_num BIGINT;
BEGIN
  seq_num := nextval('public.intern_id_seq');
  RETURN 'TRW-' || target_year::TEXT || '-' || lpad(seq_num::TEXT, 6, '0');
END;
$$;

CREATE TABLE IF NOT EXISTS public.intern_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  intern_id TEXT NOT NULL UNIQUE,
  campaign_id UUID REFERENCES public.recruitment_campaigns(id) ON DELETE SET NULL,
  application_id UUID UNIQUE REFERENCES public.applications(id) ON DELETE SET NULL,
  account_status TEXT NOT NULL DEFAULT 'pending_activation'
    CHECK (account_status IN ('pending_activation', 'active', 'suspended', 'completed', 'terminated')),
  activation_required BOOLEAN NOT NULL DEFAULT TRUE,
  must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
  temp_password_expires_at TIMESTAMPTZ,
  password_changed_at TIMESTAMPTZ,
  activated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_intern_profiles_intern_id ON public.intern_profiles(intern_id);

DROP TRIGGER IF EXISTS trg_intern_profiles_updated_at ON public.intern_profiles;
CREATE TRIGGER trg_intern_profiles_updated_at
  BEFORE UPDATE ON public.intern_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.account_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  intern_id TEXT NOT NULL,
  application_id UUID REFERENCES public.applications(id) ON DELETE SET NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Non-destructive enrollment date extensions
ALTER TABLE public.enrollments
  ADD COLUMN IF NOT EXISTS payment_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS enrollment_created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.recruitment_campaigns(id) ON DELETE SET NULL;

-- ============================================================================
-- 5. RLS & STORAGE FOR PRIVATE RESUMES & PAYMENTS
-- ============================================================================

ALTER TABLE public.recruitment_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_waivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.intern_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_invitations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage campaigns" ON public.recruitment_campaigns;
CREATE POLICY "Admins manage campaigns" ON public.recruitment_campaigns
  FOR ALL USING (public.has_permission('programs.manage'));

DROP POLICY IF EXISTS "Admins read app history" ON public.application_status_history;
CREATE POLICY "Admins read app history" ON public.application_status_history
  FOR ALL USING (public.has_permission('applications.view'));

DROP POLICY IF EXISTS "Admins manage payment invitations" ON public.payment_invitations;
CREATE POLICY "Admins manage payment invitations" ON public.payment_invitations
  FOR ALL USING (public.has_permission('enquiries.manage') OR public.has_permission('applications.manage'));

DROP POLICY IF EXISTS "Admins manage payment orders" ON public.payment_orders;
CREATE POLICY "Admins manage payment orders" ON public.payment_orders
  FOR ALL USING (public.has_permission('enquiries.manage') OR public.has_permission('applications.manage'));

DROP POLICY IF EXISTS "Admins manage payment transactions" ON public.payment_transactions;
CREATE POLICY "Admins manage payment transactions" ON public.payment_transactions
  FOR ALL USING (public.has_permission('enquiries.manage') OR public.has_permission('applications.manage'));

DROP POLICY IF EXISTS "Admins read webhook events" ON public.payment_webhook_events;
CREATE POLICY "Admins read webhook events" ON public.payment_webhook_events
  FOR SELECT USING (public.has_permission('audit.view') OR public.has_permission('settings.manage'));

DROP POLICY IF EXISTS "Admins manage fee waivers" ON public.fee_waivers;
CREATE POLICY "Admins manage fee waivers" ON public.fee_waivers
  FOR ALL USING (public.has_permission('applications.manage'));

DROP POLICY IF EXISTS "Admins manage refunds" ON public.refunds;
CREATE POLICY "Admins manage refunds" ON public.refunds
  FOR ALL USING (public.has_permission('enquiries.manage'));

DROP POLICY IF EXISTS "Interns read own intern profile" ON public.intern_profiles;
CREATE POLICY "Interns read own intern profile" ON public.intern_profiles
  FOR SELECT USING (user_id = auth.uid() OR public.has_permission('students.view'));

DROP POLICY IF EXISTS "Admins manage intern profiles" ON public.intern_profiles;
CREATE POLICY "Admins manage intern profiles" ON public.intern_profiles
  FOR ALL USING (public.has_permission('students.manage'));

-- Allow 'apply' OTP purpose cleanly
ALTER TABLE public.otp_verifications DROP CONSTRAINT IF EXISTS otp_verifications_purpose_check;
ALTER TABLE public.otp_verifications
  ADD CONSTRAINT otp_verifications_purpose_check CHECK (purpose IN ('register', 'login', 'reset', 'apply'));

-- Private resumes storage bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('resumes', 'resumes', FALSE, 5242880, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Admins read applicant resumes" ON storage.objects;
CREATE POLICY "Admins read applicant resumes" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'resumes'
    AND public.has_permission('applications.view')
  );
