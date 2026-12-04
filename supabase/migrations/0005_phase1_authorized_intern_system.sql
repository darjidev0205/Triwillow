-- ============================================================================
-- Triwiilow Platform — Migration 0005: Phase 1 Authorized Intern & Super Admin
-- Idempotent PostgreSQL / Supabase Migration
-- ============================================================================

-- 1. Domains extension: explicit active status flag alongside is_published
ALTER TABLE public.domains
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

UPDATE public.domains
SET is_active = COALESCE(is_active, TRUE)
WHERE deleted_at IS NULL;

-- 2. Core Private Authorized Intern Registry (Admin-driven invite/approval model)
CREATE TABLE IF NOT EXISTS public.authorized_interns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  intern_id TEXT UNIQUE,
  user_id UUID UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  college_university TEXT,
  course_degree TEXT,
  semester_year TEXT,
  assigned_domain_id UUID REFERENCES public.domains(id) ON DELETE RESTRICT,
  program_duration_days INTEGER NOT NULL DEFAULT 30 CHECK (program_duration_days > 0),
  official_start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  scheduled_end_date DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '30 days')::date,
  google_form_reference_id TEXT,
  batch_name TEXT,
  admin_notes TEXT,
  authorization_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (authorization_status IN (
      'draft',
      'pending_payment',
      'approved',
      'invited',
      'active',
      'suspended',
      'revoked',
      'archived'
    )),
  payment_required BOOLEAN NOT NULL DEFAULT TRUE,
  payment_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('not_required', 'pending', 'verified', 'refunded', 'waived')),
  payment_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (payment_amount >= 0),
  payment_currency TEXT NOT NULL DEFAULT 'INR',
  payment_method TEXT,
  payment_reference_id TEXT,
  payment_date TIMESTAMPTZ,
  payment_verified_at TIMESTAMPTZ,
  payment_verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  invitation_status TEXT NOT NULL DEFAULT 'not_sent'
    CHECK (invitation_status IN (
      'not_sent',
      'queued',
      'sent',
      'failed',
      'skipped_unconfigured',
      'accepted',
      'expired'
    )),
  invitation_sent_at TIMESTAMPTZ,
  activated_at TIMESTAMPTZ,
  first_login_at TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ,
  suspended_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  status_reason TEXT,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enforce normalized lowercase email uniqueness
CREATE UNIQUE INDEX IF NOT EXISTS idx_authorized_interns_email_lower
  ON public.authorized_interns (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_authorized_interns_intern_id
  ON public.authorized_interns (intern_id) WHERE intern_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_authorized_interns_status
  ON public.authorized_interns (authorization_status);
CREATE INDEX IF NOT EXISTS idx_authorized_interns_domain
  ON public.authorized_interns (assigned_domain_id);
CREATE INDEX IF NOT EXISTS idx_authorized_interns_batch
  ON public.authorized_interns (batch_name) WHERE batch_name IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_authorized_interns_created
  ON public.authorized_interns (created_at DESC);

DROP TRIGGER IF EXISTS trg_authorized_interns_updated_at ON public.authorized_interns;
CREATE TRIGGER trg_authorized_interns_updated_at
  BEFORE UPDATE ON public.authorized_interns
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Payment verification history records linked to authorized_interns
CREATE TABLE IF NOT EXISTS public.payment_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  authorized_intern_id UUID NOT NULL REFERENCES public.authorized_interns(id) ON DELETE CASCADE,
  payment_required BOOLEAN NOT NULL DEFAULT TRUE,
  payment_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('not_required', 'pending', 'verified', 'refunded', 'waived')),
  amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  payment_method TEXT,
  payment_reference_id TEXT,
  payment_date TIMESTAMPTZ,
  verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_records_intern
  ON public.payment_records(authorized_intern_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_payment_records_updated_at ON public.payment_records;
CREATE TRIGGER trg_payment_records_updated_at
  BEFORE UPDATE ON public.payment_records
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Extend intern_profiles to link directly to authorized_interns and domain
ALTER TABLE public.intern_profiles
  ADD COLUMN IF NOT EXISTS authorized_intern_id UUID UNIQUE REFERENCES public.authorized_interns(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS assigned_domain_id UUID REFERENCES public.domains(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending_activation',
  ADD COLUMN IF NOT EXISTS first_login_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;

ALTER TABLE public.intern_profiles
  DROP CONSTRAINT IF EXISTS intern_profiles_status_check;

ALTER TABLE public.intern_profiles
  ADD CONSTRAINT intern_profiles_status_check
  CHECK (status IN (
    'invited',
    'pending_activation',
    'active',
    'paused',
    'completed',
    'suspended',
    'revoked',
    'terminated',
    'archived'
  ));

-- 5. Extend account_invitations so single-use expiring activation tokens track authorized_intern_id
ALTER TABLE public.account_invitations
  ALTER COLUMN user_id DROP NOT NULL;

ALTER TABLE public.account_invitations
  ADD COLUMN IF NOT EXISTS authorized_intern_id UUID REFERENCES public.authorized_interns(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS recipient_email TEXT,
  ADD COLUMN IF NOT EXISTS purpose TEXT NOT NULL DEFAULT 'intern_activation';

CREATE INDEX IF NOT EXISTS idx_account_invitations_auth_intern
  ON public.account_invitations(authorized_intern_id, created_at DESC);

-- 6. Extend enrollments so Phase 1 authorized interns can hold enrollments without Phase 2 program versions
ALTER TABLE public.enrollments
  ALTER COLUMN program_id DROP NOT NULL,
  ALTER COLUMN program_version_id DROP NOT NULL;

ALTER TABLE public.enrollments
  ADD COLUMN IF NOT EXISTS authorized_intern_id UUID REFERENCES public.authorized_interns(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS batch_name TEXT,
  ADD COLUMN IF NOT EXISTS program_duration_days INTEGER NOT NULL DEFAULT 30 CHECK (program_duration_days > 0);

ALTER TABLE public.enrollments
  DROP CONSTRAINT IF EXISTS enrollments_status_check;

ALTER TABLE public.enrollments
  ADD CONSTRAINT enrollments_status_check
  CHECK (status IN (
    'not_started',
    'pending_activation',
    'active',
    'paused',
    'completed',
    'expired',
    'withdrawn',
    'suspended',
    'terminated'
  ));

ALTER TABLE public.enrollments
  DROP CONSTRAINT IF EXISTS enrollments_required_projects_count_check;

ALTER TABLE public.enrollments
  ADD CONSTRAINT enrollments_required_projects_count_check
  CHECK (required_projects_count >= 0);

CREATE INDEX IF NOT EXISTS idx_enrollments_authorized_intern
  ON public.enrollments(authorized_intern_id);

-- 7. Domain assignment change history
CREATE TABLE IF NOT EXISTS public.domain_change_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  authorized_intern_id UUID NOT NULL REFERENCES public.authorized_interns(id) ON DELETE CASCADE,
  enrollment_id UUID REFERENCES public.enrollments(id) ON DELETE SET NULL,
  previous_domain_id UUID REFERENCES public.domains(id) ON DELETE SET NULL,
  new_domain_id UUID NOT NULL REFERENCES public.domains(id) ON DELETE RESTRICT,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_domain_change_history_intern
  ON public.domain_change_history(authorized_intern_id, created_at DESC);

-- 8. Server-authored chronological intern activity timeline
CREATE TABLE IF NOT EXISTS public.intern_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  authorized_intern_id UUID NOT NULL REFERENCES public.authorized_interns(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  intern_id TEXT,
  event_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_type TEXT NOT NULL DEFAULT 'system' CHECK (actor_type IN ('admin', 'system', 'intern')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_intern_activity_logs_auth_intern
  ON public.intern_activity_logs(authorized_intern_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_intern_activity_logs_event_type
  ON public.intern_activity_logs(event_type, created_at DESC);

-- 9. Phase 1 Foundation for Certificate Download Tracking (requested vs served/failed)
CREATE TABLE IF NOT EXISTS public.certificate_download_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_id UUID NOT NULL REFERENCES public.certificates(id) ON DELETE CASCADE,
  authorized_intern_id UUID REFERENCES public.authorized_interns(id) ON DELETE SET NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  intern_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('requested', 'served', 'failed')),
  failure_reason TEXT,
  ip_hash TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_cert_download_events_cert
  ON public.certificate_download_events(certificate_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cert_download_events_user
  ON public.certificate_download_events(user_id, created_at DESC);

-- 10. Row Level Security Policies (strict server-side enforcement)
ALTER TABLE public.authorized_interns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.domain_change_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.intern_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificate_download_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS authorized_interns_self_or_admin_read ON public.authorized_interns;
CREATE POLICY authorized_interns_self_or_admin_read ON public.authorized_interns
  FOR SELECT USING (
    (user_id = auth.uid() AND authorization_status NOT IN ('revoked', 'archived'))
    OR public.has_permission('students.view', auth.uid())
    OR public.is_super_admin(auth.uid())
  );

DROP POLICY IF EXISTS authorized_interns_admin_write ON public.authorized_interns;
CREATE POLICY authorized_interns_admin_write ON public.authorized_interns
  FOR ALL USING (
    public.has_permission('students.manage', auth.uid())
    OR public.is_super_admin(auth.uid())
  )
  WITH CHECK (
    public.has_permission('students.manage', auth.uid())
    OR public.is_super_admin(auth.uid())
  );

DROP POLICY IF EXISTS payment_records_admin_all ON public.payment_records;
CREATE POLICY payment_records_admin_all ON public.payment_records
  FOR ALL USING (
    public.has_permission('students.manage', auth.uid())
    OR public.has_permission('enquiries.manage', auth.uid())
    OR public.is_super_admin(auth.uid())
  )
  WITH CHECK (
    public.has_permission('students.manage', auth.uid())
    OR public.has_permission('enquiries.manage', auth.uid())
    OR public.is_super_admin(auth.uid())
  );

DROP POLICY IF EXISTS domain_change_history_read ON public.domain_change_history;
CREATE POLICY domain_change_history_read ON public.domain_change_history
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.authorized_interns ai
      WHERE ai.id = domain_change_history.authorized_intern_id
        AND ai.user_id = auth.uid()
    )
    OR public.has_permission('students.view', auth.uid())
    OR public.is_super_admin(auth.uid())
  );

DROP POLICY IF EXISTS domain_change_history_admin_insert ON public.domain_change_history;
CREATE POLICY domain_change_history_admin_insert ON public.domain_change_history
  FOR INSERT WITH CHECK (
    public.has_permission('students.manage', auth.uid())
    OR public.is_super_admin(auth.uid())
  );

DROP POLICY IF EXISTS intern_activity_logs_self_or_admin_read ON public.intern_activity_logs;
CREATE POLICY intern_activity_logs_self_or_admin_read ON public.intern_activity_logs
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.has_permission('students.view', auth.uid())
    OR public.has_permission('audit.view', auth.uid())
    OR public.is_super_admin(auth.uid())
  );

DROP POLICY IF EXISTS cert_download_events_self_or_admin_read ON public.certificate_download_events;
CREATE POLICY cert_download_events_self_or_admin_read ON public.certificate_download_events
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.has_permission('certificates.view', auth.uid())
    OR public.is_super_admin(auth.uid())
  );
