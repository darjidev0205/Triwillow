-- ============================================================================
-- Triwiilow Platform — Migration 0007: Automated Offer Letters & Onboarding
-- Non-destructive, idempotent PostgreSQL / Supabase Migration
-- ============================================================================

-- 1. Company & Document Settings
CREATE TABLE IF NOT EXISTS public.company_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton_key TEXT NOT NULL UNIQUE DEFAULT 'default',
  company_name TEXT NOT NULL DEFAULT 'Triwiilow',
  tagline TEXT NOT NULL DEFAULT 'Build. Learn. Create. Grow.',
  website TEXT NOT NULL DEFAULT 'https://triwillo.in',
  contact_email TEXT NOT NULL DEFAULT 'hello@triwillo.in',
  support_email TEXT NOT NULL DEFAULT 'support@triwillo.in',
  sender_display_name TEXT NOT NULL DEFAULT 'Triwiilow — Internship Team',
  sender_email TEXT NOT NULL DEFAULT 'internships@triwillo.in',
  signatory_name TEXT NOT NULL DEFAULT 'Dev',
  signatory_designation TEXT NOT NULL DEFAULT 'Head — Triwiilow',
  signature_storage_path TEXT,
  seal_storage_path TEXT,
  signature_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  seal_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  default_program_mode TEXT NOT NULL DEFAULT 'Remote / Online',
  email_provider TEXT NOT NULL DEFAULT 'resend',
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_company_settings_updated_at ON public.company_settings;
CREATE TRIGGER trg_company_settings_updated_at
  BEFORE UPDATE ON public.company_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.company_settings (singleton_key)
VALUES ('default')
ON CONFLICT (singleton_key) DO NOTHING;

-- 2. Versioned Offer Letter Templates
CREATE TABLE IF NOT EXISTS public.offer_letter_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  program_type TEXT NOT NULL DEFAULT 'supervised_internship'
    CHECK (program_type IN ('supervised_internship', 'project_training')),
  heading TEXT NOT NULL,
  body_intro TEXT NOT NULL,
  terms_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  closing_text TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_approved BOOLEAN NOT NULL DEFAULT TRUE,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_offer_letter_templates_updated_at ON public.offer_letter_templates;
CREATE TRIGGER trg_offer_letter_templates_updated_at
  BEFORE UPDATE ON public.offer_letter_templates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.offer_letter_templates (slug, name, version, program_type, heading, body_intro, terms_items, closing_text, is_active, is_approved)
VALUES
(
  'default-internship-offer-v1',
  'Standard Internship Offer Letter',
  1,
  'supervised_internship',
  'INTERNSHIP OFFER LETTER',
  'We are pleased to offer you a position in the {{domain_name}} program at Triwiilow. This program is designed to develop practical knowledge and professional skills through structured projects, learning activities, and appropriate evaluation. Your program details are provided below.',
  '[
    "Participants must complete the assigned program requirements within the prescribed duration.",
    "All project submissions must be original and satisfy the applicable evaluation requirements.",
    "Participants must maintain professional conduct, confidentiality, and responsible use of company resources.",
    "Portal credentials are confidential and must not be shared with another person.",
    "Completion credentials will be issued only after successful fulfillment of the applicable program and evaluation requirements.",
    "Payment or enrollment alone does not guarantee a completion certificate.",
    "Participation does not guarantee employment, permanent placement, or future hiring.",
    "Any applicable program fees, cancellation conditions and refund terms must match the terms disclosed to the candidate before enrollment."
  ]'::jsonb,
  'We look forward to supporting your professional growth and practical learning journey.',
  TRUE,
  TRUE
),
(
  'default-training-enrollment-v1',
  'Project-Based Training Enrollment Letter',
  1,
  'project_training',
  'PROJECT-BASED TRAINING ENROLLMENT LETTER',
  'We are pleased to confirm your enrollment in the {{domain_name}} project-based training program at Triwiilow. This program is designed to develop practical knowledge and professional skills through structured projects, learning activities, and appropriate evaluation. Your program details are provided below.',
  '[
    "Participants must complete the assigned program requirements within the prescribed duration.",
    "All project submissions must be original and satisfy the applicable evaluation requirements.",
    "Participants must maintain professional conduct, confidentiality, and responsible use of company resources.",
    "Portal credentials are confidential and must not be shared with another person.",
    "Completion credentials will be issued only after successful fulfillment of the applicable program and evaluation requirements.",
    "Payment or enrollment alone does not guarantee a completion certificate.",
    "Participation does not guarantee employment, permanent placement, or future hiring.",
    "Any applicable program fees, cancellation conditions and refund terms must match the terms disclosed to the candidate before enrollment."
  ]'::jsonb,
  'We look forward to supporting your professional growth and practical learning journey.',
  TRUE,
  TRUE
)
ON CONFLICT (slug) DO NOTHING;

-- 3. Collision-Safe Offer Letter Reference Sequence: TRW/OL/YYYY/XXXXXX
CREATE SEQUENCE IF NOT EXISTS public.offer_letter_ref_seq START 1;

CREATE OR REPLACE FUNCTION public.generate_offer_letter_reference()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  seq_val BIGINT;
  yr TEXT;
BEGIN
  seq_val := nextval('public.offer_letter_ref_seq');
  yr := EXTRACT(YEAR FROM NOW())::TEXT;
  RETURN 'TRW/OL/' || yr || '/' || LPAD(seq_val::TEXT, 6, '0');
END;
$$;

-- 4. Offer Letters & Version History
CREATE TABLE IF NOT EXISTS public.offer_letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number TEXT NOT NULL UNIQUE,
  authorized_intern_id UUID NOT NULL REFERENCES public.authorized_interns(id) ON DELETE CASCADE,
  enrollment_id UUID REFERENCES public.enrollments(id) ON DELETE SET NULL,
  intern_id TEXT NOT NULL,
  template_id UUID REFERENCES public.offer_letter_templates(id) ON DELETE SET NULL,
  template_version INTEGER NOT NULL DEFAULT 1,
  version_number INTEGER NOT NULL DEFAULT 1,
  parent_letter_id UUID REFERENCES public.offer_letters(id) ON DELETE SET NULL,
  document_status TEXT NOT NULL DEFAULT 'generated'
    CHECK (document_status IN ('draft', 'generated', 'issued', 'voided', 'superseded')),
  candidate_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  terms_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
  pdf_storage_path TEXT,
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  issued_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  void_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_offer_letters_intern
  ON public.offer_letters(authorized_intern_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_offer_letters_status
  ON public.offer_letters(document_status, issue_date DESC);

DROP TRIGGER IF EXISTS trg_offer_letters_updated_at ON public.offer_letters;
CREATE TRIGGER trg_offer_letters_updated_at
  BEFORE UPDATE ON public.offer_letters
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.offer_letter_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_letter_id UUID NOT NULL REFERENCES public.offer_letters(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL DEFAULT 1,
  reference_number TEXT NOT NULL,
  candidate_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  terms_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
  pdf_storage_path TEXT,
  reason TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(offer_letter_id, version_number)
);

CREATE TABLE IF NOT EXISTS public.offer_letter_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_letter_id UUID NOT NULL REFERENCES public.offer_letters(id) ON DELETE CASCADE,
  authorized_intern_id UUID NOT NULL REFERENCES public.authorized_interns(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_offer_letter_events_letter
  ON public.offer_letter_events(offer_letter_id, created_at DESC);

-- 5. Onboarding Email Delivery Events (separate from account activation status)
CREATE TABLE IF NOT EXISTS public.onboarding_email_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  authorized_intern_id UUID NOT NULL REFERENCES public.authorized_interns(id) ON DELETE CASCADE,
  offer_letter_id UUID REFERENCES public.offer_letters(id) ON DELETE SET NULL,
  recipient_email TEXT NOT NULL,
  provider_name TEXT NOT NULL DEFAULT 'none',
  provider_message_id TEXT,
  delivery_status TEXT NOT NULL DEFAULT 'not_sent'
    CHECK (delivery_status IN (
      'not_sent',
      'queued',
      'accepted_by_provider',
      'delivered',
      'deferred',
      'bounced',
      'failed'
    )),
  attempt_count INTEGER NOT NULL DEFAULT 1,
  failure_reason TEXT,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_onboarding_email_events_intern
  ON public.onboarding_email_events(authorized_intern_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_onboarding_email_events_msg_id
  ON public.onboarding_email_events(provider_message_id)
  WHERE provider_message_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_onboarding_email_events_updated_at ON public.onboarding_email_events;
CREATE TRIGGER trg_onboarding_email_events_updated_at
  BEFORE UPDATE ON public.onboarding_email_events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. Private Storage Buckets
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('offer-letters', 'offer-letters', FALSE),
  ('company-assets', 'company-assets', FALSE)
ON CONFLICT (id) DO NOTHING;

-- 7. Row Level Security
ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_letter_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_letter_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_letter_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.onboarding_email_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS company_settings_admin_all ON public.company_settings;
CREATE POLICY company_settings_admin_all ON public.company_settings
  FOR ALL USING (public.has_permission('settings.manage', auth.uid()) OR public.is_super_admin(auth.uid()))
  WITH CHECK (public.has_permission('settings.manage', auth.uid()) OR public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS offer_letter_templates_admin_all ON public.offer_letter_templates;
CREATE POLICY offer_letter_templates_admin_all ON public.offer_letter_templates
  FOR ALL USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.has_permission('settings.manage', auth.uid()) OR public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS offer_letters_self_or_admin_read ON public.offer_letters;
CREATE POLICY offer_letters_self_or_admin_read ON public.offer_letters
  FOR SELECT USING (
    public.is_admin_user(auth.uid())
    OR (
      document_status IN ('generated', 'issued')
      AND EXISTS (
        SELECT 1 FROM public.authorized_interns ai
        WHERE ai.id = offer_letters.authorized_intern_id
          AND ai.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS offer_letters_admin_write ON public.offer_letters;
CREATE POLICY offer_letters_admin_write ON public.offer_letters
  FOR ALL USING (public.has_permission('students.manage', auth.uid()) OR public.is_super_admin(auth.uid()))
  WITH CHECK (public.has_permission('students.manage', auth.uid()) OR public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS offer_letter_versions_admin_all ON public.offer_letter_versions;
CREATE POLICY offer_letter_versions_admin_all ON public.offer_letter_versions
  FOR ALL USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.has_permission('students.manage', auth.uid()) OR public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS offer_letter_events_admin_all ON public.offer_letter_events;
CREATE POLICY offer_letter_events_admin_all ON public.offer_letter_events
  FOR ALL USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS onboarding_email_events_admin_all ON public.onboarding_email_events;
CREATE POLICY onboarding_email_events_admin_all ON public.onboarding_email_events
  FOR ALL USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));
