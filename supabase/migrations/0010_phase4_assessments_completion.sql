-- ============================================================================
-- Triwiilow Platform — Migration 0010: Phase 4 Final Assessments & Completion
-- Non-destructive, idempotent PostgreSQL / Supabase Migration
-- ============================================================================

-- 1. Extend enrollments with Phase 4 completion lifecycle & milestone dates
ALTER TABLE public.enrollments
  ADD COLUMN IF NOT EXISTS completion_status TEXT NOT NULL DEFAULT 'in_progress',
  ADD COLUMN IF NOT EXISTS completion_approval_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS certificate_issue_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS grace_period_until TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_evaluated_at TIMESTAMPTZ;

ALTER TABLE public.enrollments
  DROP CONSTRAINT IF EXISTS enrollments_completion_status_check;

ALTER TABLE public.enrollments
  ADD CONSTRAINT enrollments_completion_status_check
  CHECK (completion_status IN (
    'in_progress',
    'project_requirements_completed',
    'assessment_pending',
    'assessment_failed',
    'awaiting_final_approval',
    'eligible_for_completion',
    'completed',
    'certificate_eligible',
    'certificate_issued',
    'completion_under_review',
    'completion_revoked'
  ));

-- 2. Extend certificate_eligibility with Phase 4 criteria & human-readable output
ALTER TABLE public.certificate_eligibility
  ADD COLUMN IF NOT EXISTS assessment_met BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS avg_score_met BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS final_approval_met BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS completion_status TEXT NOT NULL DEFAULT 'in_progress',
  ADD COLUMN IF NOT EXISTS remaining_requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS ineligibility_reasons JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 3. Program Completion Rules (configurable per domain / program)
CREATE TABLE IF NOT EXISTS public.program_completion_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_id UUID NOT NULL REFERENCES public.domains(id) ON DELETE CASCADE,
  program_id UUID REFERENCES public.programs(id) ON DELETE CASCADE,
  rule_name TEXT NOT NULL DEFAULT 'Default Completion Rule',
  total_available_projects INTEGER NOT NULL DEFAULT 10 CHECK (total_available_projects >= 1),
  required_approved_projects INTEGER NOT NULL DEFAULT 4 CHECK (required_approved_projects >= 1),
  mandatory_project_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  min_project_passing_score INTEGER NOT NULL DEFAULT 70 CHECK (min_project_passing_score BETWEEN 0 AND 100),
  min_overall_evaluation_score INTEGER NOT NULL DEFAULT 0 CHECK (min_overall_evaluation_score BETWEEN 0 AND 100),
  min_duration_days INTEGER NOT NULL DEFAULT 14 CHECK (min_duration_days >= 0),
  final_assessment_required BOOLEAN NOT NULL DEFAULT FALSE,
  final_assessment_passing_score INTEGER NOT NULL DEFAULT 70 CHECK (final_assessment_passing_score BETWEEN 0 AND 100),
  max_assessment_attempts INTEGER NOT NULL DEFAULT 3 CHECK (max_assessment_attempts BETWEEN 1 AND 20),
  retake_cooldown_hours INTEGER NOT NULL DEFAULT 12 CHECK (retake_cooldown_hours >= 0),
  allow_early_assessment BOOLEAN NOT NULL DEFAULT FALSE,
  final_admin_approval_required BOOLEAN NOT NULL DEFAULT TRUE,
  auto_completion_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  grace_period_days INTEGER NOT NULL DEFAULT 7 CHECK (grace_period_days >= 0),
  credential_type TEXT NOT NULL DEFAULT 'supervised_internship'
    CHECK (credential_type IN ('supervised_internship', 'project_training')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_program_completion_rules_domain_default
  ON public.program_completion_rules(domain_id)
  WHERE program_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_program_completion_rules_program
  ON public.program_completion_rules(program_id)
  WHERE program_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_program_completion_rules_updated_at ON public.program_completion_rules;
CREATE TRIGGER trg_program_completion_rules_updated_at
  BEFORE UPDATE ON public.program_completion_rules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Enrollment-Specific Completion Requirement Snapshots
CREATE TABLE IF NOT EXISTS public.enrollment_completion_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL UNIQUE REFERENCES public.enrollments(id) ON DELETE CASCADE,
  source_rule_id UUID REFERENCES public.program_completion_rules(id) ON DELETE SET NULL,
  total_available_projects INTEGER NOT NULL DEFAULT 10,
  required_approved_projects INTEGER NOT NULL DEFAULT 4,
  mandatory_project_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  min_project_passing_score INTEGER NOT NULL DEFAULT 70,
  min_overall_evaluation_score INTEGER NOT NULL DEFAULT 0,
  min_duration_days INTEGER NOT NULL DEFAULT 14,
  final_assessment_required BOOLEAN NOT NULL DEFAULT FALSE,
  final_assessment_passing_score INTEGER NOT NULL DEFAULT 70,
  max_assessment_attempts INTEGER NOT NULL DEFAULT 3,
  retake_cooldown_hours INTEGER NOT NULL DEFAULT 12,
  allow_early_assessment BOOLEAN NOT NULL DEFAULT FALSE,
  final_admin_approval_required BOOLEAN NOT NULL DEFAULT TRUE,
  auto_completion_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  grace_period_days INTEGER NOT NULL DEFAULT 7,
  credential_type TEXT NOT NULL DEFAULT 'supervised_internship'
    CHECK (credential_type IN ('supervised_internship', 'project_training')),
  snapshotted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_enrollment_completion_req_updated_at ON public.enrollment_completion_requirements;
CREATE TRIGGER trg_enrollment_completion_req_updated_at
  BEFORE UPDATE ON public.enrollment_completion_requirements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. Assessments & Versioning
CREATE TABLE IF NOT EXISTS public.assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_id UUID NOT NULL REFERENCES public.domains(id) ON DELETE CASCADE,
  program_id UUID REFERENCES public.programs(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  instructions TEXT NOT NULL DEFAULT 'Read each question carefully. Your answers are auto-saved as you progress.',
  assessment_mode TEXT NOT NULL DEFAULT 'objective_and_practical'
    CHECK (assessment_mode IN ('objective', 'practical', 'objective_and_practical')),
  passing_percentage INTEGER NOT NULL DEFAULT 70 CHECK (passing_percentage BETWEEN 0 AND 100),
  time_limit_minutes INTEGER NOT NULL DEFAULT 45 CHECK (time_limit_minutes BETWEEN 5 AND 300),
  question_count INTEGER NOT NULL DEFAULT 10 CHECK (question_count >= 1),
  randomize_questions BOOLEAN NOT NULL DEFAULT TRUE,
  randomize_options BOOLEAN NOT NULL DEFAULT TRUE,
  max_attempts INTEGER NOT NULL DEFAULT 3 CHECK (max_attempts BETWEEN 1 AND 20),
  retake_cooldown_hours INTEGER NOT NULL DEFAULT 12 CHECK (retake_cooldown_hours >= 0),
  require_retake_approval BOOLEAN NOT NULL DEFAULT FALSE,
  use_alternative_question_set BOOLEAN NOT NULL DEFAULT FALSE,
  scoring_policy TEXT NOT NULL DEFAULT 'highest' CHECK (scoring_policy IN ('highest', 'latest')),
  release_answers_after_submit BOOLEAN NOT NULL DEFAULT TRUE,
  available_from TIMESTAMPTZ,
  available_until TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  active_version_id UUID,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_assessments_updated_at ON public.assessments;
CREATE TRIGGER trg_assessments_updated_at
  BEFORE UPDATE ON public.assessments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.assessment_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  instructions TEXT NOT NULL DEFAULT '',
  passing_percentage INTEGER NOT NULL DEFAULT 70,
  time_limit_minutes INTEGER NOT NULL DEFAULT 45,
  total_marks INTEGER NOT NULL DEFAULT 100,
  snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(assessment_id, version_number)
);

CREATE TABLE IF NOT EXISTS public.assessment_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  question_type TEXT NOT NULL
    CHECK (question_type IN ('mcq', 'multi_select', 'true_false', 'short_answer', 'practical')),
  prompt TEXT NOT NULL,
  marks INTEGER NOT NULL DEFAULT 10 CHECK (marks BETWEEN 1 AND 100),
  display_order INTEGER NOT NULL DEFAULT 1,
  question_set TEXT NOT NULL DEFAULT 'primary' CHECK (question_set IN ('primary', 'alternative', 'both')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assessment_questions_assessment
  ON public.assessment_questions(assessment_id, display_order);

CREATE TABLE IF NOT EXISTS public.assessment_answer_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.assessment_questions(id) ON DELETE CASCADE,
  option_key TEXT NOT NULL,
  option_text TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 1,
  UNIQUE(question_id, option_key)
);

-- Strictly separated private answer keys (never readable by students)
CREATE TABLE IF NOT EXISTS public.assessment_answer_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL UNIQUE REFERENCES public.assessment_questions(id) ON DELETE CASCADE,
  correct_option_keys JSONB NOT NULL DEFAULT '[]'::jsonb,
  expected_keywords JSONB NOT NULL DEFAULT '[]'::jsonb,
  explanation TEXT NOT NULL DEFAULT '',
  grading_rubric TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Assessment Attempts, Responses, Results & Subjective Reviews
CREATE TABLE IF NOT EXISTS public.assessment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  assessment_version_id UUID REFERENCES public.assessment_versions(id) ON DELETE SET NULL,
  enrollment_id UUID NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  question_order JSONB NOT NULL DEFAULT '[]'::jsonb,
  option_orders JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'submitted', 'graded', 'pending_review', 'expired')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(assessment_id, enrollment_id, attempt_number)
);

CREATE INDEX IF NOT EXISTS idx_assessment_attempts_enrollment
  ON public.assessment_attempts(enrollment_id, student_id, status);

CREATE TABLE IF NOT EXISTS public.assessment_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.assessment_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.assessment_questions(id) ON DELETE CASCADE,
  selected_option_keys JSONB NOT NULL DEFAULT '[]'::jsonb,
  text_response TEXT,
  marked_for_review BOOLEAN NOT NULL DEFAULT FALSE,
  is_correct BOOLEAN,
  awarded_marks NUMERIC(6,2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(attempt_id, question_id)
);

CREATE TABLE IF NOT EXISTS public.assessment_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL UNIQUE REFERENCES public.assessment_attempts(id) ON DELETE CASCADE,
  assessment_id UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  enrollment_id UUID NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  total_marks NUMERIC(6,2) NOT NULL DEFAULT 0,
  obtained_marks NUMERIC(6,2) NOT NULL DEFAULT 0,
  percentage NUMERIC(5,2) NOT NULL DEFAULT 0,
  passing_percentage INTEGER NOT NULL DEFAULT 70,
  passed BOOLEAN NOT NULL DEFAULT FALSE,
  grading_status TEXT NOT NULL DEFAULT 'graded'
    CHECK (grading_status IN ('graded', 'pending_manual_review')),
  feedback TEXT,
  graded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  graded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.assessment_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.assessment_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.assessment_questions(id) ON DELETE CASCADE,
  reviewer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  awarded_marks NUMERIC(6,2) NOT NULL DEFAULT 0,
  max_marks NUMERIC(6,2) NOT NULL DEFAULT 10,
  reviewer_notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'graded')),
  reviewed_at TIMESTAMPTZ,
  UNIQUE(attempt_id, question_id)
);

-- 7. Completion Evaluations, Official Completions, Approvals, History & Extensions
CREATE TABLE IF NOT EXISTS public.completion_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  completion_status TEXT NOT NULL,
  verified_progress_pct INTEGER NOT NULL DEFAULT 0,
  approved_projects_count INTEGER NOT NULL DEFAULT 0,
  required_projects_count INTEGER NOT NULL DEFAULT 4,
  average_project_score NUMERIC(5,2),
  assessment_percentage NUMERIC(5,2),
  checks JSONB NOT NULL DEFAULT '{}'::jsonb,
  remaining_requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
  ineligibility_reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
  eligible_for_completion BOOLEAN NOT NULL DEFAULT FALSE,
  evaluated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_completion_evaluations_enrollment
  ON public.completion_evaluations(enrollment_id, evaluated_at DESC);

CREATE TABLE IF NOT EXISTS public.program_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL UNIQUE REFERENCES public.enrollments(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  authorized_intern_id UUID REFERENCES public.authorized_interns(id) ON DELETE SET NULL,
  domain_id UUID NOT NULL REFERENCES public.domains(id) ON DELETE RESTRICT,
  completion_mode TEXT NOT NULL CHECK (completion_mode IN ('automatic', 'manual_approved', 'admin_override')),
  completion_status TEXT NOT NULL DEFAULT 'certificate_eligible'
    CHECK (completion_status IN ('completed', 'certificate_eligible', 'completion_under_review', 'completion_revoked')),
  verified_progress_pct INTEGER NOT NULL DEFAULT 100,
  approved_projects_count INTEGER NOT NULL DEFAULT 0,
  average_project_score NUMERIC(5,2),
  final_assessment_score NUMERIC(5,2),
  credential_type TEXT NOT NULL DEFAULT 'supervised_internship',
  actual_completion_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  override_reason TEXT,
  revoked_at TIMESTAMPTZ,
  revocation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_program_completions_updated_at ON public.program_completions;
CREATE TRIGGER trg_program_completions_updated_at
  BEFORE UPDATE ON public.program_completions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.completion_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
  completion_id UUID REFERENCES public.program_completions(id) ON DELETE CASCADE,
  actor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  decision TEXT NOT NULL CHECK (decision IN ('approved', 'clarification_requested', 'on_hold', 'override_approved', 'revoked')),
  notes TEXT NOT NULL DEFAULT '',
  override_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.completion_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_completion_status_history_enrollment
  ON public.completion_status_history(enrollment_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.enrollment_extensions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL CHECK (action_type IN ('extension', 'grace_period', 'pause', 'reactivation')),
  previous_end_date TIMESTAMPTZ NOT NULL,
  new_end_date TIMESTAMPTZ NOT NULL,
  added_days INTEGER NOT NULL DEFAULT 0,
  reason TEXT NOT NULL,
  approved_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Row Level Security for all Phase 4 tables
ALTER TABLE public.program_completion_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollment_completion_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_answer_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_answer_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.completion_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.program_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.completion_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.completion_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollment_extensions ENABLE ROW LEVEL SECURITY;

-- Rules & Snapshots
DROP POLICY IF EXISTS pcr_read ON public.program_completion_rules;
CREATE POLICY pcr_read ON public.program_completion_rules
  FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS pcr_admin_write ON public.program_completion_rules;
CREATE POLICY pcr_admin_write ON public.program_completion_rules
  FOR ALL USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS ecr_read ON public.enrollment_completion_requirements;
CREATE POLICY ecr_read ON public.enrollment_completion_requirements
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.enrollments e WHERE e.id = enrollment_id AND e.student_id = auth.uid())
    OR public.is_admin_user(auth.uid())
  );

-- Assessments (published readable by authenticated users; answer keys NEVER readable by interns)
DROP POLICY IF EXISTS assessments_read ON public.assessments;
CREATE POLICY assessments_read ON public.assessments
  FOR SELECT USING (status = 'published' OR public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS assessments_admin_write ON public.assessments;
CREATE POLICY assessments_admin_write ON public.assessments
  FOR ALL USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS assessment_versions_read ON public.assessment_versions;
CREATE POLICY assessment_versions_read ON public.assessment_versions
  FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS assessment_questions_read ON public.assessment_questions;
CREATE POLICY assessment_questions_read ON public.assessment_questions
  FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS assessment_options_read ON public.assessment_answer_options;
CREATE POLICY assessment_options_read ON public.assessment_answer_options
  FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS assessment_answer_keys_admin_only ON public.assessment_answer_keys;
CREATE POLICY assessment_answer_keys_admin_only ON public.assessment_answer_keys
  FOR ALL USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));

-- Attempts, Responses, Results, Reviews
DROP POLICY IF EXISTS attempts_owner_read ON public.assessment_attempts;
CREATE POLICY attempts_owner_read ON public.assessment_attempts
  FOR SELECT USING (student_id = auth.uid() OR public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS attempts_owner_insert ON public.assessment_attempts;
CREATE POLICY attempts_owner_insert ON public.assessment_attempts
  FOR INSERT WITH CHECK (student_id = auth.uid() OR public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS responses_owner ON public.assessment_responses;
CREATE POLICY responses_owner ON public.assessment_responses
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.assessment_attempts a WHERE a.id = attempt_id AND a.student_id = auth.uid())
    OR public.is_admin_user(auth.uid())
  );

DROP POLICY IF EXISTS results_owner_read ON public.assessment_results;
CREATE POLICY results_owner_read ON public.assessment_results
  FOR SELECT USING (student_id = auth.uid() OR public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS assessment_reviews_admin ON public.assessment_reviews;
CREATE POLICY assessment_reviews_admin ON public.assessment_reviews
  FOR ALL USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));

-- Completions, Evaluations, Approvals, History, Extensions
DROP POLICY IF EXISTS completion_eval_read ON public.completion_evaluations;
CREATE POLICY completion_eval_read ON public.completion_evaluations
  FOR SELECT USING (student_id = auth.uid() OR public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS program_completions_read ON public.program_completions;
CREATE POLICY program_completions_read ON public.program_completions
  FOR SELECT USING (student_id = auth.uid() OR public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS completion_approvals_read ON public.completion_approvals;
CREATE POLICY completion_approvals_read ON public.completion_approvals
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.enrollments e WHERE e.id = enrollment_id AND e.student_id = auth.uid())
    OR public.is_admin_user(auth.uid())
  );

DROP POLICY IF EXISTS completion_history_read ON public.completion_status_history;
CREATE POLICY completion_history_read ON public.completion_status_history
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.enrollments e WHERE e.id = enrollment_id AND e.student_id = auth.uid())
    OR public.is_admin_user(auth.uid())
  );

DROP POLICY IF EXISTS enrollment_extensions_read ON public.enrollment_extensions;
CREATE POLICY enrollment_extensions_read ON public.enrollment_extensions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.enrollments e WHERE e.id = enrollment_id AND e.student_id = auth.uid())
    OR public.is_admin_user(auth.uid())
  );

-- 9. Seed Default Completion Rules for all 17 Domains (idempotent)
INSERT INTO public.program_completion_rules (
  domain_id,
  rule_name,
  total_available_projects,
  required_approved_projects,
  min_project_passing_score,
  min_overall_evaluation_score,
  min_duration_days,
  final_assessment_required,
  final_assessment_passing_score,
  max_assessment_attempts,
  retake_cooldown_hours,
  allow_early_assessment,
  final_admin_approval_required,
  auto_completion_enabled,
  grace_period_days,
  credential_type
)
SELECT
  d.id,
  d.name || ' Standard Completion Rule',
  CASE
    WHEN d.slug LIKE '%full-stack%' THEN 15
    WHEN d.slug LIKE '%cybersecurity%' THEN 10
    ELSE 12
  END,
  COALESCE(d.required_projects_count, CASE WHEN d.slug LIKE '%full-stack%' THEN 5 ELSE 4 END),
  70,
  70,
  COALESCE(d.default_duration_days, 14),
  FALSE,
  70,
  3,
  12,
  FALSE,
  TRUE,
  FALSE,
  7,
  'supervised_internship'
FROM public.domains d
WHERE NOT EXISTS (
  SELECT 1 FROM public.program_completion_rules r
  WHERE r.domain_id = d.id AND r.program_id IS NULL
);
