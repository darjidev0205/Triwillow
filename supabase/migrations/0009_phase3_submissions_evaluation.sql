-- ============================================================================
-- Triwiilow Platform — Migration 0009: Phase 3 Submissions, Reviews & Progress
-- Non-destructive, idempotent PostgreSQL / Supabase Migration
-- ============================================================================

-- 1. Extend submissions for drafts, resubmissions, withdrawals & domain deliverables
ALTER TABLE public.submissions
  ALTER COLUMN project_version_id DROP NOT NULL;

ALTER TABLE public.submissions
  ADD COLUMN IF NOT EXISTS project_title TEXT,
  ADD COLUMN IF NOT EXISTS technologies_used JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS learning_outcomes TEXT,
  ADD COLUMN IF NOT EXISTS challenges_faced TEXT,
  ADD COLUMN IF NOT EXISTS figma_url TEXT,
  ADD COLUMN IF NOT EXISTS declaration_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE public.submissions
  DROP CONSTRAINT IF EXISTS submissions_status_check;

ALTER TABLE public.submissions
  ADD CONSTRAINT submissions_status_check
  CHECK (status IN (
    'draft',
    'submitted',
    'under_review',
    'revision_required',
    'resubmitted',
    'approved',
    'rejected',
    'withdrawn'
  ));

DROP TRIGGER IF EXISTS trg_submissions_updated_at ON public.submissions;
CREATE TRIGGER trg_submissions_updated_at
  BEFORE UPDATE ON public.submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Extend enrollment_projects status for resubmitted & withdrawn
ALTER TABLE public.enrollment_projects
  DROP CONSTRAINT IF EXISTS enrollment_projects_status_check;

ALTER TABLE public.enrollment_projects
  ADD CONSTRAINT enrollment_projects_status_check
  CHECK (status IN (
    'available',
    'not_started',
    'selected',
    'in_progress',
    'stopped',
    'submitted',
    'under_review',
    'revision_required',
    'resubmitted',
    'approved',
    'rejected',
    'withdrawn'
  ));

-- 3. Extend submission_attachments file_kind & ensure private submissions bucket exists
ALTER TABLE public.submission_attachments
  DROP CONSTRAINT IF EXISTS submission_attachments_file_kind_check;

ALTER TABLE public.submission_attachments
  ADD CONSTRAINT submission_attachments_file_kind_check
  CHECK (file_kind IN ('screenshot', 'pdf_report', 'zip_archive', 'notebook', 'document', 'other'));

INSERT INTO storage.buckets (id, name, public)
VALUES ('submissions', 'submissions', FALSE)
ON CONFLICT (id) DO NOTHING;

-- 4. Project-specific & Domain-specific Submission Requirements
CREATE TABLE IF NOT EXISTS public.project_submission_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID UNIQUE REFERENCES public.projects(id) ON DELETE CASCADE,
  domain_id UUID REFERENCES public.domains(id) ON DELETE CASCADE,
  require_github BOOLEAN NOT NULL DEFAULT FALSE,
  require_live_url BOOLEAN NOT NULL DEFAULT FALSE,
  require_demo_video BOOLEAN NOT NULL DEFAULT FALSE,
  require_drive_or_figma BOOLEAN NOT NULL DEFAULT FALSE,
  allow_file_uploads BOOLEAN NOT NULL DEFAULT TRUE,
  max_file_size_mb INTEGER NOT NULL DEFAULT 15 CHECK (max_file_size_mb BETWEEN 1 AND 50),
  allowed_extensions JSONB NOT NULL DEFAULT '["pdf","png","jpg","jpeg","webp","zip","ipynb","md"]'::jsonb,
  deliverable_checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  passing_score INTEGER NOT NULL DEFAULT 70 CHECK (passing_score BETWEEN 0 AND 100),
  reviewer_instructions TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_project_sub_req_updated_at ON public.project_submission_requirements;
CREATE TRIGGER trg_project_sub_req_updated_at
  BEFORE UPDATE ON public.project_submission_requirements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. Reviewer Assignments
CREATE TABLE IF NOT EXISTS public.reviewer_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(submission_id, reviewer_id)
);

CREATE INDEX IF NOT EXISTS idx_reviewer_assignments_reviewer
  ON public.reviewer_assignments(reviewer_id, is_active);

-- 6. Certificate Eligibility Architecture (Phase 3 preparation; no issuance yet)
CREATE TABLE IF NOT EXISTS public.certificate_eligibility (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL UNIQUE REFERENCES public.enrollments(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  authorized_intern_id UUID REFERENCES public.authorized_interns(id) ON DELETE SET NULL,
  required_projects_met BOOLEAN NOT NULL DEFAULT FALSE,
  mandatory_projects_met BOOLEAN NOT NULL DEFAULT TRUE,
  min_duration_met BOOLEAN NOT NULL DEFAULT FALSE,
  final_evaluation_met BOOLEAN NOT NULL DEFAULT TRUE,
  account_active BOOLEAN NOT NULL DEFAULT TRUE,
  no_admin_restriction BOOLEAN NOT NULL DEFAULT TRUE,
  eligible_for_completion BOOLEAN NOT NULL DEFAULT FALSE,
  status_message TEXT NOT NULL DEFAULT 'In progress',
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_certificate_eligibility_updated_at ON public.certificate_eligibility;
CREATE TRIGGER trg_certificate_eligibility_updated_at
  BEFORE UPDATE ON public.certificate_eligibility
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. Seed Default 100-Point Evaluation Rubric if empty
INSERT INTO public.review_rubrics (domain_id, project_id, criterion_key, criterion_label, description, max_points, display_order, is_active)
SELECT NULL, NULL, v.criterion_key, v.criterion_label, v.description, v.max_points, v.display_order, TRUE
FROM (
  VALUES
    ('functionality_execution', 'Functionality & Execution', 'All required features work accurately without critical errors.', 35, 1),
    ('technical_quality', 'Technical Quality', 'Clean architecture, validation, security hygiene, and maintainable code/config.', 20, 2),
    ('design_presentation', 'Design & Presentation', 'Visual clarity, responsiveness, usability, and deliverable polish.', 15, 3),
    ('understanding_originality', 'Understanding & Originality', 'Original work, problem solving, and clear explanation of trade-offs.', 20, 4),
    ('documentation', 'Documentation', 'Clear README, setup instructions, and reproducible artifacts.', 10, 5)
) AS v(criterion_key, criterion_label, description, max_points, display_order)
WHERE NOT EXISTS (
  SELECT 1 FROM public.review_rubrics r WHERE r.domain_id IS NULL AND r.project_id IS NULL
);

-- 8. Row Level Security for new tables
ALTER TABLE public.project_submission_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviewer_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificate_eligibility ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS project_sub_req_read ON public.project_submission_requirements;
CREATE POLICY project_sub_req_read ON public.project_submission_requirements
  FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS project_sub_req_admin_write ON public.project_submission_requirements;
CREATE POLICY project_sub_req_admin_write ON public.project_submission_requirements
  FOR ALL USING (public.has_permission('projects.manage', auth.uid()) OR public.is_super_admin(auth.uid()))
  WITH CHECK (public.has_permission('projects.manage', auth.uid()) OR public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS reviewer_assignments_admin ON public.reviewer_assignments;
CREATE POLICY reviewer_assignments_admin ON public.reviewer_assignments
  FOR ALL USING (
    reviewer_id = auth.uid()
    OR public.has_permission('reviews.perform', auth.uid())
    OR public.is_super_admin(auth.uid())
  )
  WITH CHECK (public.has_permission('reviews.perform', auth.uid()) OR public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS cert_eligibility_read ON public.certificate_eligibility;
CREATE POLICY cert_eligibility_read ON public.certificate_eligibility
  FOR SELECT USING (student_id = auth.uid() OR public.is_admin_user(auth.uid()));

-- Prevent interns from self-setting review/approval statuses on submissions at DB level
CREATE OR REPLACE FUNCTION public.guard_submission_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IN ('under_review', 'revision_required', 'approved', 'rejected') THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_admin_user(auth.uid()) THEN
      RAISE EXCEPTION 'Only authorized reviewers or administrators may set evaluation statuses.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_submission_status ON public.submissions;
CREATE TRIGGER trg_guard_submission_status
  BEFORE INSERT OR UPDATE ON public.submissions
  FOR EACH ROW EXECUTE FUNCTION public.guard_submission_status();
