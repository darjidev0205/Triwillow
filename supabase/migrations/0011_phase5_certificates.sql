-- ============================================================================
-- Triwiilow Platform — Migration 0011: Phase 5 Certificate Automation & Verification
-- Non-destructive, idempotent PostgreSQL / Supabase Migration
-- ============================================================================

-- 1. Private Certificates Storage Bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('certificates', 'certificates', FALSE)
ON CONFLICT (id) DO NOTHING;

-- 2. Extend certificate_templates & add certificate_template_versions
ALTER TABLE public.certificate_templates
  ADD COLUMN IF NOT EXISTS template_name TEXT NOT NULL DEFAULT 'Triwiilow Standard Certificate',
  ADD COLUMN IF NOT EXISTS heading_text TEXT,
  ADD COLUMN IF NOT EXISTS body_wording TEXT,
  ADD COLUMN IF NOT EXISTS footer_text TEXT NOT NULL DEFAULT 'Triwiilow · Build. Learn. Create. Grow.',
  ADD COLUMN IF NOT EXISTS issuance_mode TEXT NOT NULL DEFAULT 'manual'
    CHECK (issuance_mode IN ('manual', 'automatic')),
  ADD COLUMN IF NOT EXISTS require_signature_asset BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS seal_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS qr_placement TEXT NOT NULL DEFAULT 'bottom_right',
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'published', 'archived')),
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.certificate_template_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id UUID NOT NULL REFERENCES public.certificate_templates(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL DEFAULT 1,
  snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(template_id, version_number)
);

-- 3. Extend certificates & certificate_versions
ALTER TABLE public.certificates
  ADD COLUMN IF NOT EXISTS certificate_reference TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS intern_id TEXT,
  ADD COLUMN IF NOT EXISTS domain_name TEXT,
  ADD COLUMN IF NOT EXISTS duration_label TEXT,
  ADD COLUMN IF NOT EXISTS storage_path TEXT,
  ADD COLUMN IF NOT EXISTS file_size_bytes INTEGER,
  ADD COLUMN IF NOT EXISTS file_checksum TEXT,
  ADD COLUMN IF NOT EXISTS generated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS issuance_mode TEXT NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS version_number INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS superseded_by_certificate_id UUID REFERENCES public.certificates(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS flagged_for_review BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS flag_reason TEXT,
  ADD COLUMN IF NOT EXISTS email_sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS email_status TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS intern_download_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS first_intern_download_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_intern_download_at TIMESTAMPTZ;

ALTER TABLE public.certificates
  DROP CONSTRAINT IF EXISTS certificates_status_check;

ALTER TABLE public.certificates
  ADD CONSTRAINT certificates_status_check
  CHECK (status IN (
    'locked',
    'eligible',
    'awaiting_approval',
    'generation_pending',
    'generation_failed',
    'issued',
    'reissued',
    'under_review',
    'superseded',
    'revoked'
  ));

ALTER TABLE public.certificate_versions
  ADD COLUMN IF NOT EXISTS domain_name TEXT,
  ADD COLUMN IF NOT EXISTS duration_label TEXT,
  ADD COLUMN IF NOT EXISTS storage_path TEXT,
  ADD COLUMN IF NOT EXISTS file_size_bytes INTEGER,
  ADD COLUMN IF NOT EXISTS file_checksum TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'issued';

-- 4. Collision-safe Certificate Reference Generator (TRW-CERT-YYYY-XXXXXX)
CREATE TABLE IF NOT EXISTS public.certificate_reference_counters (
  issue_year INTEGER PRIMARY KEY,
  last_seq INTEGER NOT NULL DEFAULT 0
);

CREATE OR REPLACE FUNCTION public.next_certificate_reference(p_year INTEGER DEFAULT EXTRACT(YEAR FROM NOW())::INTEGER)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_seq INTEGER;
BEGIN
  INSERT INTO public.certificate_reference_counters (issue_year, last_seq)
  VALUES (p_year, 1)
  ON CONFLICT (issue_year)
  DO UPDATE SET last_seq = public.certificate_reference_counters.last_seq + 1
  RETURNING last_seq INTO v_seq;

  RETURN 'TRW-CERT-' || p_year::TEXT || '-' || LPAD(v_seq::TEXT, 6, '0');
END;
$$;

-- 5. Issuance Jobs, Status History, Revocations & Verification Events
CREATE TABLE IF NOT EXISTS public.certificate_issuance_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
  certificate_id UUID REFERENCES public.certificates(id) ON DELETE SET NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  trigger_mode TEXT NOT NULL CHECK (trigger_mode IN ('automatic', 'manual', 'reissue')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'succeeded', 'failed')),
  attempt_count INTEGER NOT NULL DEFAULT 1,
  error_message TEXT,
  triggered_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_cert_issuance_jobs_updated_at ON public.certificate_issuance_jobs;
CREATE TRIGGER trg_cert_issuance_jobs_updated_at
  BEFORE UPDATE ON public.certificate_issuance_jobs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.certificate_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_id UUID NOT NULL REFERENCES public.certificates(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.certificate_revocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_id UUID NOT NULL REFERENCES public.certificates(id) ON DELETE CASCADE,
  revoked_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  reason TEXT NOT NULL,
  revoked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.certificate_verification_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_id UUID REFERENCES public.certificates(id) ON DELETE SET NULL,
  verification_identifier TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('valid', 'revoked', 'superseded', 'not_found')),
  ip_hash TEXT,
  user_agent TEXT,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cert_verification_events_id
  ON public.certificate_verification_events(verification_identifier, verified_at DESC);

-- 6. Extend certificate_download_events to separate admin vs intern downloads
ALTER TABLE public.certificate_download_events
  ADD COLUMN IF NOT EXISTS actor_type TEXT NOT NULL DEFAULT 'intern'
    CHECK (actor_type IN ('intern', 'admin'));

-- 7. Row Level Security for Phase 5 tables
ALTER TABLE public.certificate_template_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificate_issuance_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificate_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificate_revocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificate_verification_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS cert_tpl_ver_admin ON public.certificate_template_versions;
CREATE POLICY cert_tpl_ver_admin ON public.certificate_template_versions
  FOR ALL USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS cert_jobs_admin ON public.certificate_issuance_jobs;
CREATE POLICY cert_jobs_admin ON public.certificate_issuance_jobs
  FOR ALL USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS cert_status_hist_read ON public.certificate_status_history;
CREATE POLICY cert_status_hist_read ON public.certificate_status_history
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.certificates c WHERE c.id = certificate_id AND c.student_id = auth.uid())
    OR public.is_admin_user(auth.uid())
  );

DROP POLICY IF EXISTS cert_revocations_admin ON public.certificate_revocations;
CREATE POLICY cert_revocations_admin ON public.certificate_revocations
  FOR ALL USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS cert_verify_events_admin ON public.certificate_verification_events;
CREATE POLICY cert_verify_events_admin ON public.certificate_verification_events
  FOR SELECT USING (public.is_admin_user(auth.uid()));

-- 8. Seed Default Certificate Templates if missing
INSERT INTO public.certificate_templates (
  template_name,
  credential_type,
  heading_text,
  body_wording,
  signatory_name,
  signatory_title,
  version,
  issuance_mode,
  status,
  is_active
)
SELECT
  v.template_name,
  v.credential_type,
  v.heading_text,
  v.body_wording,
  'Dev',
  'Head — Triwiilow',
  'v1.0',
  'manual',
  'published',
  TRUE
FROM (
  VALUES
    (
      'Supervised Internship Certificate (v1.0)',
      'supervised_internship',
      'CERTIFICATE OF INTERNSHIP COMPLETION',
      'has successfully completed the {program_name} in {domain_name} at Triwiilow, having fulfilled the applicable project, evaluation and program requirements.'
    ),
    (
      'Project-Based Training Certificate (v1.0)',
      'project_training',
      'CERTIFICATE OF PROJECT-BASED TRAINING COMPLETION',
      'has successfully completed the {program_name} in {domain_name} at Triwiilow, having fulfilled the applicable project, evaluation and program requirements.'
    )
) AS v(template_name, credential_type, heading_text, body_wording)
WHERE NOT EXISTS (
  SELECT 1 FROM public.certificate_templates ct WHERE ct.credential_type = v.credential_type AND ct.is_active = TRUE
);
