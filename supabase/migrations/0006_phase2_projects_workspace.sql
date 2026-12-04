-- ============================================================================
-- Triwiilow Platform — Migration 0006: Phase 2 Domain-Wise Projects & Workspace
-- Non-destructive, idempotent PostgreSQL / Supabase Migration
-- ============================================================================

-- 1. Extend projects with Phase 2 metadata
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS short_description TEXT,
  ADD COLUMN IF NOT EXISTS skills_developed JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_recommended BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS admin_modified BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_projects_domain_published
  ON public.projects(domain_id, is_published, is_archived, display_order)
  WHERE deleted_at IS NULL;

-- 2. Normalized Project Milestones (4-8 per project)
CREATE TABLE IF NOT EXISTS public.project_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  project_version_id UUID REFERENCES public.project_versions(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  phase_label TEXT NOT NULL DEFAULT 'Development',
  estimated_hours NUMERIC(5,1) NOT NULL DEFAULT 2,
  display_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_milestones_project
  ON public.project_milestones(project_id, display_order);

DROP TRIGGER IF EXISTS trg_project_milestones_updated_at ON public.project_milestones;
CREATE TRIGGER trg_project_milestones_updated_at
  BEFORE UPDATE ON public.project_milestones
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Normalized Project Requirements
CREATE TABLE IF NOT EXISTS public.project_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  project_version_id UUID REFERENCES public.project_versions(id) ON DELETE CASCADE,
  requirement_type TEXT NOT NULL DEFAULT 'mandatory'
    CHECK (requirement_type IN ('mandatory', 'optional', 'technical', 'design', 'security', 'accessibility')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_requirements_project
  ON public.project_requirements(project_id, requirement_type, display_order);

-- 4. Normalized Project Resources
CREATE TABLE IF NOT EXISTS public.project_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  project_version_id UUID REFERENCES public.project_versions(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'official_docs'
    CHECK (category IN ('official_docs', 'tutorial', 'tool', 'dataset', 'design_reference', 'template', 'guide', 'practice')),
  description TEXT NOT NULL DEFAULT '',
  is_free BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_resources_project
  ON public.project_resources(project_id, display_order);

-- 5. Normalized Project Deliverables
CREATE TABLE IF NOT EXISTS public.project_deliverables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  project_version_id UUID REFERENCES public.project_versions(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  deliverable_type TEXT NOT NULL DEFAULT 'repository',
  description TEXT NOT NULL DEFAULT '',
  is_required BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_deliverables_project
  ON public.project_deliverables(project_id, display_order);

-- 6. Normalized Project Evaluation Rubrics
CREATE TABLE IF NOT EXISTS public.project_rubrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  project_version_id UUID REFERENCES public.project_versions(id) ON DELETE CASCADE,
  criterion TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  max_points INTEGER NOT NULL DEFAULT 25 CHECK (max_points > 0),
  weight_percentage INTEGER NOT NULL DEFAULT 25 CHECK (weight_percentage BETWEEN 1 AND 100),
  display_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_rubrics_project
  ON public.project_rubrics(project_id, display_order);

-- 7. Enrollment Requirement Snapshots (preserves existing intern requirements when domain config changes)
CREATE TABLE IF NOT EXISTS public.enrollment_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL UNIQUE REFERENCES public.enrollments(id) ON DELETE CASCADE,
  required_projects_count INTEGER NOT NULL DEFAULT 4 CHECK (required_projects_count > 0),
  mandatory_project_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  passing_score INTEGER NOT NULL DEFAULT 60 CHECK (passing_score BETWEEN 0 AND 100),
  min_duration_days INTEGER NOT NULL DEFAULT 15 CHECK (min_duration_days >= 0),
  require_final_evaluation BOOLEAN NOT NULL DEFAULT FALSE,
  snapshot_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_enrollment_requirements_updated_at ON public.enrollment_requirements;
CREATE TRIGGER trg_enrollment_requirements_updated_at
  BEFORE UPDATE ON public.enrollment_requirements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. Extend enrollment_projects for Phase 2 selection, workspace & future Phase 3 compatibility
ALTER TABLE public.enrollment_projects
  ALTER COLUMN project_version_id DROP NOT NULL;

ALTER TABLE public.enrollment_projects
  ADD COLUMN IF NOT EXISTS personal_progress_percentage INTEGER NOT NULL DEFAULT 0
    CHECK (personal_progress_percentage BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS last_activity_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS stopped_at TIMESTAMPTZ;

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
    'approved',
    'rejected'
  ));

-- Prevent interns from self-approving or self-setting review statuses at DB level
CREATE OR REPLACE FUNCTION public.guard_enrollment_project_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IN ('approved', 'rejected', 'under_review', 'revision_required') THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_admin_user(auth.uid()) THEN
      RAISE EXCEPTION 'Only authorized administrators or reviewers may set verified review statuses.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_enrollment_project_status ON public.enrollment_projects;
CREATE TRIGGER trg_guard_enrollment_project_status
  BEFORE INSERT OR UPDATE ON public.enrollment_projects
  FOR EACH ROW EXECUTE FUNCTION public.guard_enrollment_project_status();

-- 9. Personal Milestone Progress (strictly separate from verified program progress)
CREATE TABLE IF NOT EXISTS public.intern_milestone_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_project_id UUID NOT NULL REFERENCES public.enrollment_projects(id) ON DELETE CASCADE,
  milestone_id UUID NOT NULL REFERENCES public.project_milestones(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(enrollment_project_id, milestone_id)
);

CREATE INDEX IF NOT EXISTS idx_intern_milestone_progress_ep
  ON public.intern_milestone_progress(enrollment_project_id);

DROP TRIGGER IF EXISTS trg_intern_milestone_progress_updated_at ON public.intern_milestone_progress;
CREATE TRIGGER trg_intern_milestone_progress_updated_at
  BEFORE UPDATE ON public.intern_milestone_progress
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. Personal Intern Project Notes
CREATE TABLE IF NOT EXISTS public.intern_project_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_project_id UUID NOT NULL REFERENCES public.enrollment_projects(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(enrollment_project_id, student_id)
);

DROP TRIGGER IF EXISTS trg_intern_project_notes_updated_at ON public.intern_project_notes;
CREATE TRIGGER trg_intern_project_notes_updated_at
  BEFORE UPDATE ON public.intern_project_notes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 11. Domain-Specific Learning Resources
CREATE TABLE IF NOT EXISTS public.learning_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_id UUID NOT NULL REFERENCES public.domains(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'official_docs'
    CHECK (category IN ('official_docs', 'tutorial', 'tool', 'dataset', 'design_reference', 'template', 'guide', 'practice')),
  description TEXT NOT NULL DEFAULT '',
  difficulty TEXT NOT NULL DEFAULT 'beginner'
    CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  is_free BOOLEAN NOT NULL DEFAULT TRUE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 1,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learning_resources_domain
  ON public.learning_resources(domain_id, is_published, display_order);

DROP TRIGGER IF EXISTS trg_learning_resources_updated_at ON public.learning_resources;
CREATE TRIGGER trg_learning_resources_updated_at
  BEFORE UPDATE ON public.learning_resources
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 12. Helper: check if current user has an active enrollment or authorization in a domain
CREATE OR REPLACE FUNCTION public.user_has_domain_access(target_domain_id UUID, uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.is_admin_user(uid)
    OR EXISTS (
      SELECT 1 FROM public.enrollments e
      WHERE e.student_id = uid
        AND e.domain_id = target_domain_id
        AND e.status IN ('not_started', 'pending_activation', 'active', 'paused', 'completed')
    )
    OR EXISTS (
      SELECT 1 FROM public.authorized_interns ai
      WHERE ai.user_id = uid
        AND ai.assigned_domain_id = target_domain_id
        AND ai.authorization_status IN ('approved', 'invited', 'active', 'completed')
    );
$$;

-- 13. Row Level Security Policies
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_rubrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollment_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.intern_milestone_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.intern_project_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_resources ENABLE ROW LEVEL SECURITY;

-- Project sub-tables: domain-gated read, admin write
DROP POLICY IF EXISTS project_milestones_read ON public.project_milestones;
CREATE POLICY project_milestones_read ON public.project_milestones
  FOR SELECT USING (
    public.is_admin_user(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_milestones.project_id
        AND p.is_published = TRUE AND p.is_archived = FALSE AND p.deleted_at IS NULL
        AND public.user_has_domain_access(p.domain_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS project_milestones_admin_write ON public.project_milestones;
CREATE POLICY project_milestones_admin_write ON public.project_milestones
  FOR ALL USING (public.has_permission('projects.manage', auth.uid()) OR public.is_super_admin(auth.uid()))
  WITH CHECK (public.has_permission('projects.manage', auth.uid()) OR public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS project_requirements_read ON public.project_requirements;
CREATE POLICY project_requirements_read ON public.project_requirements
  FOR SELECT USING (
    public.is_admin_user(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_requirements.project_id
        AND p.is_published = TRUE AND p.is_archived = FALSE AND p.deleted_at IS NULL
        AND public.user_has_domain_access(p.domain_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS project_requirements_admin_write ON public.project_requirements;
CREATE POLICY project_requirements_admin_write ON public.project_requirements
  FOR ALL USING (public.has_permission('projects.manage', auth.uid()) OR public.is_super_admin(auth.uid()))
  WITH CHECK (public.has_permission('projects.manage', auth.uid()) OR public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS project_resources_read ON public.project_resources;
CREATE POLICY project_resources_read ON public.project_resources
  FOR SELECT USING (
    public.is_admin_user(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_resources.project_id
        AND p.is_published = TRUE AND p.is_archived = FALSE AND p.deleted_at IS NULL
        AND public.user_has_domain_access(p.domain_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS project_resources_admin_write ON public.project_resources;
CREATE POLICY project_resources_admin_write ON public.project_resources
  FOR ALL USING (public.has_permission('projects.manage', auth.uid()) OR public.is_super_admin(auth.uid()))
  WITH CHECK (public.has_permission('projects.manage', auth.uid()) OR public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS project_deliverables_read ON public.project_deliverables;
CREATE POLICY project_deliverables_read ON public.project_deliverables
  FOR SELECT USING (
    public.is_admin_user(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_deliverables.project_id
        AND p.is_published = TRUE AND p.is_archived = FALSE AND p.deleted_at IS NULL
        AND public.user_has_domain_access(p.domain_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS project_deliverables_admin_write ON public.project_deliverables;
CREATE POLICY project_deliverables_admin_write ON public.project_deliverables
  FOR ALL USING (public.has_permission('projects.manage', auth.uid()) OR public.is_super_admin(auth.uid()))
  WITH CHECK (public.has_permission('projects.manage', auth.uid()) OR public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS project_rubrics_read ON public.project_rubrics;
CREATE POLICY project_rubrics_read ON public.project_rubrics
  FOR SELECT USING (
    public.is_admin_user(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_rubrics.project_id
        AND p.is_published = TRUE AND p.is_archived = FALSE AND p.deleted_at IS NULL
        AND public.user_has_domain_access(p.domain_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS project_rubrics_admin_write ON public.project_rubrics;
CREATE POLICY project_rubrics_admin_write ON public.project_rubrics
  FOR ALL USING (public.has_permission('projects.manage', auth.uid()) OR public.is_super_admin(auth.uid()))
  WITH CHECK (public.has_permission('projects.manage', auth.uid()) OR public.is_super_admin(auth.uid()));

-- Enrollment requirements: student reads own, admins manage
DROP POLICY IF EXISTS enrollment_requirements_read ON public.enrollment_requirements;
CREATE POLICY enrollment_requirements_read ON public.enrollment_requirements
  FOR SELECT USING (
    public.is_admin_user(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.enrollments e
      WHERE e.id = enrollment_requirements.enrollment_id AND e.student_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS enrollment_requirements_admin_write ON public.enrollment_requirements;
CREATE POLICY enrollment_requirements_admin_write ON public.enrollment_requirements
  FOR ALL USING (public.has_permission('enrollments.manage', auth.uid()) OR public.is_super_admin(auth.uid()))
  WITH CHECK (public.has_permission('enrollments.manage', auth.uid()) OR public.is_super_admin(auth.uid()));

-- Personal milestone progress: strictly own student_id
DROP POLICY IF EXISTS intern_milestone_progress_own ON public.intern_milestone_progress;
CREATE POLICY intern_milestone_progress_own ON public.intern_milestone_progress
  FOR ALL USING (student_id = auth.uid() OR public.is_admin_user(auth.uid()))
  WITH CHECK (student_id = auth.uid());

-- Personal project notes: strictly own student_id (even admins cannot overwrite; admins can read only if needed or keep private - keep strictly student-owned!)
DROP POLICY IF EXISTS intern_project_notes_own ON public.intern_project_notes;
CREATE POLICY intern_project_notes_own ON public.intern_project_notes
  FOR ALL USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

-- Learning resources: domain-gated read when published, admin write
DROP POLICY IF EXISTS learning_resources_read ON public.learning_resources;
CREATE POLICY learning_resources_read ON public.learning_resources
  FOR SELECT USING (
    public.is_admin_user(auth.uid())
    OR (is_published = TRUE AND public.user_has_domain_access(domain_id, auth.uid()))
  );

DROP POLICY IF EXISTS learning_resources_admin_write ON public.learning_resources;
CREATE POLICY learning_resources_admin_write ON public.learning_resources
  FOR ALL USING (public.has_permission('projects.manage', auth.uid()) OR public.is_super_admin(auth.uid()))
  WITH CHECK (public.has_permission('projects.manage', auth.uid()) OR public.is_super_admin(auth.uid()));
