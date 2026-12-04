-- ============================================================================
-- Triwiilow / Tetravilo Platform — Migration 0002: Functions, Triggers, RLS & Storage
-- ============================================================================

-- ============================================================================
-- 1. AUTH USER SIGNUP TRIGGER (NEVER ALLOW SELF-ASSIGNED ADMIN ROLE)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    phone,
    college,
    course,
    academic_year,
    country,
    account_type,
    account_status,
    consent_terms,
    consent_privacy,
    email_verified_at
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(COALESCE(NEW.email, 'User'), '@', 1)),
    NEW.raw_user_meta_data ->> 'phone',
    NEW.raw_user_meta_data ->> 'college',
    NEW.raw_user_meta_data ->> 'course',
    NEW.raw_user_meta_data ->> 'academic_year',
    NEW.raw_user_meta_data ->> 'country',
    'student', -- Hardcoded: users can NEVER assign themselves 'admin' via signup metadata
    'active',
    COALESCE((NEW.raw_user_meta_data ->> 'consent_terms')::BOOLEAN, FALSE),
    COALESCE((NEW.raw_user_meta_data ->> 'consent_privacy')::BOOLEAN, FALSE),
    NEW.email_confirmed_at
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    email_verified_at = COALESCE(NEW.email_confirmed_at, public.profiles.email_verified_at);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 2. RBAC SECURITY-DEFINER HELPERS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_admin_user(uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = uid
      AND p.account_type = 'admin'
      AND p.account_status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin(uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.user_roles ur ON ur.user_id = p.id
    JOIN public.roles r ON r.id = ur.role_id
    WHERE p.id = uid
      AND p.account_type = 'admin'
      AND p.account_status = 'active'
      AND r.slug = 'super_admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.has_permission(perm_code TEXT, uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN public.is_super_admin(uid) THEN TRUE
    ELSE EXISTS (
      SELECT 1
      FROM public.profiles p
      JOIN public.user_roles ur ON ur.user_id = p.id
      JOIN public.role_permissions rp ON rp.role_id = ur.role_id
      JOIN public.permissions perm ON perm.id = rp.permission_id
      WHERE p.id = uid
        AND p.account_type = 'admin'
        AND p.account_status = 'active'
        AND perm.code = perm_code
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.is_assigned_mentor(target_enrollment_id UUID, uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.mentor_assignments ma
    WHERE ma.enrollment_id = target_enrollment_id
      AND ma.mentor_id = uid
      AND ma.is_active = TRUE
  );
$$;

-- Guard: prevent deleting or removing the last active Super Admin
CREATE OR REPLACE FUNCTION public.guard_last_super_admin()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  remaining_count INTEGER;
  super_role_id UUID;
BEGIN
  SELECT id INTO super_role_id FROM public.roles WHERE slug = 'super_admin';
  IF super_role_id IS NULL THEN
    RETURN COALESCE(OLD, NEW);
  END IF;

  IF TG_TABLE_NAME = 'user_roles' THEN
    IF OLD.role_id = super_role_id THEN
      SELECT COUNT(*) INTO remaining_count
      FROM public.user_roles ur
      JOIN public.profiles p ON p.id = ur.user_id
      WHERE ur.role_id = super_role_id
        AND ur.id <> OLD.id
        AND p.account_type = 'admin'
        AND p.account_status = 'active';
      IF remaining_count = 0 THEN
        RAISE EXCEPTION 'Cannot remove the last active Super Admin role assignment.';
      END IF;
    END IF;
    RETURN OLD;
  END IF;

  IF TG_TABLE_NAME = 'profiles' THEN
    IF OLD.account_type = 'admin' AND (NEW.account_status <> 'active' OR NEW.account_type <> 'admin') THEN
      SELECT COUNT(*) INTO remaining_count
      FROM public.user_roles ur
      JOIN public.profiles p ON p.id = ur.user_id
      WHERE ur.role_id = super_role_id
        AND p.id <> OLD.id
        AND p.account_type = 'admin'
        AND p.account_status = 'active';
      IF remaining_count = 0 AND EXISTS (
        SELECT 1 FROM public.user_roles ur WHERE ur.user_id = OLD.id AND ur.role_id = super_role_id
      ) THEN
        RAISE EXCEPTION 'Cannot suspend or demote the last active Super Admin.';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_last_super_admin_role ON public.user_roles;
CREATE TRIGGER trg_guard_last_super_admin_role
  BEFORE DELETE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.guard_last_super_admin();

DROP TRIGGER IF EXISTS trg_guard_last_super_admin_profile ON public.profiles;
CREATE TRIGGER trg_guard_last_super_admin_profile
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_last_super_admin();

-- ============================================================================
-- 3. PROGRESS & CERTIFICATE ELIGIBILITY RECALCULATION (SERVER-AUTHORITATIVE)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.recalculate_enrollment_progress(target_enrollment_id UUID)
RETURNS TABLE (
  approved_count INTEGER,
  required_count INTEGER,
  progress_pct INTEGER,
  is_eligible BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  enr RECORD;
  pv RECORD;
  v_approved INTEGER;
  v_mandatory_incomplete INTEGER;
  v_pct INTEGER;
  v_duration_ok BOOLEAN;
  v_final_ok BOOLEAN;
  v_eligible BOOLEAN;
BEGIN
  SELECT * INTO enr FROM public.enrollments WHERE id = target_enrollment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Enrollment % not found', target_enrollment_id;
  END IF;

  SELECT * INTO pv FROM public.program_versions WHERE id = enr.program_version_id;

  -- Count distinct approved enrollment projects
  SELECT COUNT(DISTINCT ep.project_id) INTO v_approved
  FROM public.enrollment_projects ep
  WHERE ep.enrollment_id = target_enrollment_id
    AND ep.status = 'approved';

  -- Check mandatory projects incomplete
  SELECT COUNT(*) INTO v_mandatory_incomplete
  FROM public.enrollment_projects ep
  WHERE ep.enrollment_id = target_enrollment_id
    AND ep.is_mandatory = TRUE
    AND ep.status <> 'approved';

  v_pct := LEAST(100, ROUND((v_approved::NUMERIC / GREATEST(1, enr.required_projects_count)::NUMERIC) * 100)::INTEGER);

  v_duration_ok := (EXTRACT(EPOCH FROM (NOW() - enr.official_start_date)) / 86400.0) >= COALESCE(pv.min_duration_days, 0);
  v_final_ok := (COALESCE(pv.require_final_evaluation, FALSE) = FALSE) OR (enr.final_evaluation_completed = TRUE);

  v_eligible :=
    enr.status IN ('active', 'completed')
    AND enr.admin_restriction = FALSE
    AND v_approved >= enr.required_projects_count
    AND v_mandatory_incomplete = 0
    AND v_duration_ok
    AND v_final_ok;

  UPDATE public.enrollments
  SET
    approved_projects_count = v_approved,
    progress_percentage = v_pct,
    certificate_eligible = v_eligible,
    actual_completion_date = CASE
      WHEN v_eligible AND actual_completion_date IS NULL THEN NOW()
      ELSE actual_completion_date
    END,
    status = CASE
      WHEN v_eligible AND status = 'active' THEN 'completed'
      ELSE status
    END
  WHERE id = target_enrollment_id;

  approved_count := v_approved;
  required_count := enr.required_projects_count;
  progress_pct := v_pct;
  is_eligible := v_eligible;
  RETURN NEXT;
END;
$$;

-- ============================================================================
-- 4. ENABLE ROW LEVEL SECURITY ON ALL TABLES
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.program_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.program_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollment_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentor_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_rubrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rubric_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificate_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificate_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificate_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_events ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 5. RLS POLICIES
-- ============================================================================

-- PROFILES
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.has_permission('students.view') OR public.has_permission('team.manage'));

CREATE POLICY "Users can update own safe profile fields" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND account_type = (SELECT p.account_type FROM public.profiles p WHERE p.id = auth.uid())
    AND account_status = (SELECT p.account_status FROM public.profiles p WHERE p.id = auth.uid())
  );

-- ROLES & PERMISSIONS
CREATE POLICY "Admins can view roles" ON public.roles
  FOR SELECT USING (public.is_admin_user());
CREATE POLICY "Super admins manage roles" ON public.roles
  FOR ALL USING (public.has_permission('roles.manage'));

CREATE POLICY "Admins can view permissions" ON public.permissions
  FOR SELECT USING (public.is_admin_user());

CREATE POLICY "Admins view user roles" ON public.user_roles
  FOR SELECT USING (user_id = auth.uid() OR public.has_permission('team.manage') OR public.has_permission('roles.manage'));
CREATE POLICY "Super admins manage user roles" ON public.user_roles
  FOR ALL USING (public.has_permission('roles.manage'));

CREATE POLICY "Admins view role permissions" ON public.role_permissions
  FOR SELECT USING (public.is_admin_user());
CREATE POLICY "Super admins manage role permissions" ON public.role_permissions
  FOR ALL USING (public.has_permission('roles.manage'));

CREATE POLICY "Super admins manage invitations" ON public.admin_invitations
  FOR ALL USING (public.has_permission('team.manage'));

-- DOMAINS, PROGRAMS, PROJECTS (PUBLICLY READABLE WHEN PUBLISHED)
CREATE POLICY "Public reads published domains" ON public.domains
  FOR SELECT USING ((is_published = TRUE AND deleted_at IS NULL) OR public.has_permission('domains.manage') OR public.is_admin_user());
CREATE POLICY "Admins manage domains" ON public.domains
  FOR ALL USING (public.has_permission('domains.manage'));

CREATE POLICY "Public reads published programs" ON public.programs
  FOR SELECT USING ((is_published = TRUE AND deleted_at IS NULL) OR public.has_permission('programs.manage') OR public.is_admin_user());
CREATE POLICY "Admins manage programs" ON public.programs
  FOR ALL USING (public.has_permission('programs.manage'));

CREATE POLICY "Authenticated read program versions" ON public.program_versions
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admins manage program versions" ON public.program_versions
  FOR ALL USING (public.has_permission('programs.manage'));

CREATE POLICY "Enrolled students and admins read projects" ON public.projects
  FOR SELECT USING (
    (is_published = TRUE AND deleted_at IS NULL)
    OR public.has_permission('projects.manage')
    OR public.is_admin_user()
  );
CREATE POLICY "Admins manage projects" ON public.projects
  FOR ALL USING (public.has_permission('projects.manage'));

CREATE POLICY "Authenticated read project versions" ON public.project_versions
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admins manage project versions" ON public.project_versions
  FOR ALL USING (public.has_permission('projects.manage'));

CREATE POLICY "Public read program projects" ON public.program_projects
  FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage program projects" ON public.program_projects
  FOR ALL USING (public.has_permission('programs.manage'));

-- APPLICATIONS
CREATE POLICY "Students view own applications" ON public.applications
  FOR SELECT USING (student_id = auth.uid() OR public.has_permission('applications.view'));
CREATE POLICY "Students create own applications" ON public.applications
  FOR INSERT WITH CHECK (student_id = auth.uid() AND status IN ('draft', 'submitted'));
CREATE POLICY "Students withdraw own applications" ON public.applications
  FOR UPDATE USING (student_id = auth.uid() AND status IN ('draft', 'submitted'))
  WITH CHECK (student_id = auth.uid() AND status IN ('draft', 'submitted', 'withdrawn'));
CREATE POLICY "Admins manage applications" ON public.applications
  FOR ALL USING (public.has_permission('applications.manage'));

-- ENROLLMENTS
CREATE POLICY "Students view own enrollments" ON public.enrollments
  FOR SELECT USING (
    student_id = auth.uid()
    OR public.has_permission('enrollments.view')
    OR public.is_assigned_mentor(id)
  );
CREATE POLICY "Admins manage enrollments" ON public.enrollments
  FOR ALL USING (public.has_permission('enrollments.manage'));

-- ENROLLMENT PROJECTS
CREATE POLICY "Students view own enrollment projects" ON public.enrollment_projects
  FOR SELECT USING (
    student_id = auth.uid()
    OR public.has_permission('enrollments.view')
    OR public.is_assigned_mentor(enrollment_id)
  );
CREATE POLICY "Students can start own projects" ON public.enrollment_projects
  FOR UPDATE USING (student_id = auth.uid() AND status = 'available')
  WITH CHECK (student_id = auth.uid() AND status = 'in_progress');
CREATE POLICY "Admins manage enrollment projects" ON public.enrollment_projects
  FOR ALL USING (public.has_permission('enrollments.manage'));

-- MENTOR ASSIGNMENTS
CREATE POLICY "Mentors and admins read assignments" ON public.mentor_assignments
  FOR SELECT USING (mentor_id = auth.uid() OR public.has_permission('enrollments.manage'));
CREATE POLICY "Admins manage mentor assignments" ON public.mentor_assignments
  FOR ALL USING (public.has_permission('enrollments.manage'));

-- SUBMISSIONS & ATTACHMENTS
CREATE POLICY "Students view own submissions, mentors view assigned" ON public.submissions
  FOR SELECT USING (
    student_id = auth.uid()
    OR public.has_permission('submissions.view')
    OR public.is_assigned_mentor(enrollment_id)
  );
CREATE POLICY "Students create own submissions" ON public.submissions
  FOR INSERT WITH CHECK (student_id = auth.uid() AND status = 'submitted');

CREATE POLICY "Students view own attachments" ON public.submission_attachments
  FOR SELECT USING (
    student_id = auth.uid()
    OR public.has_permission('submissions.view')
    OR EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = submission_id AND public.is_assigned_mentor(s.enrollment_id)
    )
  );
CREATE POLICY "Students insert own attachments" ON public.submission_attachments
  FOR INSERT WITH CHECK (student_id = auth.uid());

-- RUBRICS & REVIEWS (STUDENTS CANNOT WRITE REVIEWS)
CREATE POLICY "Authenticated read rubrics" ON public.review_rubrics
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admins manage rubrics" ON public.review_rubrics
  FOR ALL USING (public.has_permission('projects.manage'));

CREATE POLICY "Students read reviews for own submissions" ON public.submission_reviews
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = submission_id
        AND (s.student_id = auth.uid() OR public.has_permission('submissions.view') OR public.is_assigned_mentor(s.enrollment_id))
    )
  );
CREATE POLICY "Authorized reviewers create reviews" ON public.submission_reviews
  FOR INSERT WITH CHECK (
    reviewer_id = auth.uid()
    AND (
      public.has_permission('reviews.perform')
      OR EXISTS (
        SELECT 1 FROM public.submissions s
        WHERE s.id = submission_id AND public.is_assigned_mentor(s.enrollment_id)
      )
    )
  );

CREATE POLICY "Read rubric scores" ON public.rubric_scores
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.submission_reviews sr
      JOIN public.submissions s ON s.id = sr.submission_id
      WHERE sr.id = review_id
        AND (s.student_id = auth.uid() OR public.has_permission('submissions.view') OR public.is_assigned_mentor(s.enrollment_id))
    )
  );

-- CERTIFICATES
CREATE POLICY "Students read own certificates" ON public.certificates
  FOR SELECT USING (student_id = auth.uid() OR public.has_permission('certificates.view'));
CREATE POLICY "Admins manage certificates" ON public.certificates
  FOR ALL USING (public.has_permission('certificates.manage'));

CREATE POLICY "Certificate templates readable by admins" ON public.certificate_templates
  FOR SELECT USING (public.is_admin_user() OR is_active = TRUE);
CREATE POLICY "Certificate managers manage templates" ON public.certificate_templates
  FOR ALL USING (public.has_permission('certificates.manage'));

CREATE POLICY "Admins view certificate versions" ON public.certificate_versions
  FOR SELECT USING (public.has_permission('certificates.view'));
CREATE POLICY "Admins view certificate events" ON public.certificate_events
  FOR SELECT USING (public.has_permission('certificates.view'));

-- SERVICES, PORTFOLIO, ENQUIRIES, CLIENTS
CREATE POLICY "Public reads service categories" ON public.service_categories
  FOR SELECT USING (TRUE);
CREATE POLICY "Service managers manage categories" ON public.service_categories
  FOR ALL USING (public.has_permission('services.manage'));

CREATE POLICY "Public reads published services" ON public.services
  FOR SELECT USING ((is_published = TRUE AND deleted_at IS NULL) OR public.has_permission('services.manage'));
CREATE POLICY "Service managers manage services" ON public.services
  FOR ALL USING (public.has_permission('services.manage'));

CREATE POLICY "Public reads published portfolio" ON public.portfolio_projects
  FOR SELECT USING (is_published = TRUE OR public.has_permission('portfolio.manage'));
CREATE POLICY "Service managers manage portfolio" ON public.portfolio_projects
  FOR ALL USING (public.has_permission('portfolio.manage'));

CREATE POLICY "Enquiry managers manage enquiries" ON public.service_enquiries
  FOR ALL USING (public.has_permission('enquiries.manage'));

CREATE POLICY "Client managers manage clients" ON public.clients
  FOR ALL USING (public.has_permission('clients.manage'));
CREATE POLICY "Client managers manage notes" ON public.client_notes
  FOR ALL USING (public.has_permission('clients.manage') OR public.has_permission('enquiries.manage'));

-- NOTIFICATIONS & ANNOUNCEMENTS
CREATE POLICY "Users read own notifications" ON public.notifications
  FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users mark own notifications read" ON public.notifications
  FOR UPDATE USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Read published announcements" ON public.announcements
  FOR SELECT USING (is_published = TRUE OR public.has_permission('announcements.manage'));
CREATE POLICY "Admins manage announcements" ON public.announcements
  FOR ALL USING (public.has_permission('announcements.manage'));

-- SUPPORT TICKETS
CREATE POLICY "Students view own tickets, support views all" ON public.support_tickets
  FOR SELECT USING (student_id = auth.uid() OR public.has_permission('support.manage'));
CREATE POLICY "Students create own tickets" ON public.support_tickets
  FOR INSERT WITH CHECK (student_id = auth.uid());
CREATE POLICY "Support manages tickets" ON public.support_tickets
  FOR ALL USING (public.has_permission('support.manage'));

CREATE POLICY "Ticket participants read non-internal messages" ON public.support_messages
  FOR SELECT USING (
    public.has_permission('support.manage')
    OR (
      is_internal = FALSE
      AND EXISTS (SELECT 1 FROM public.support_tickets st WHERE st.id = ticket_id AND st.student_id = auth.uid())
    )
  );
CREATE POLICY "Ticket participants send messages" ON public.support_messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid()
    AND (
      public.has_permission('support.manage')
      OR (
        is_internal = FALSE
        AND EXISTS (SELECT 1 FROM public.support_tickets st WHERE st.id = ticket_id AND st.student_id = auth.uid())
      )
    )
  );

-- CMS, FAQS, BLOGS, SETTINGS
CREATE POLICY "Public reads published content" ON public.website_content
  FOR SELECT USING (status = 'published' OR public.has_permission('content.manage'));
CREATE POLICY "Content managers manage content" ON public.website_content
  FOR ALL USING (public.has_permission('content.manage'));

CREATE POLICY "Public reads published faqs" ON public.faqs
  FOR SELECT USING (is_published = TRUE OR public.has_permission('content.manage'));
CREATE POLICY "Content managers manage faqs" ON public.faqs
  FOR ALL USING (public.has_permission('content.manage'));

CREATE POLICY "Public reads published blog posts" ON public.blog_posts
  FOR SELECT USING (status = 'published' OR public.has_permission('content.manage'));
CREATE POLICY "Content managers manage blog posts" ON public.blog_posts
  FOR ALL USING (public.has_permission('content.manage'));

CREATE POLICY "Admins read site settings" ON public.site_settings
  FOR SELECT USING (public.is_admin_user());
CREATE POLICY "Settings managers update site settings" ON public.site_settings
  FOR ALL USING (public.has_permission('settings.manage'));

-- AUDIT LOGS & EMAIL EVENTS (APPEND-ONLY / ADMIN ONLY)
CREATE POLICY "Audit viewers read audit logs" ON public.audit_logs
  FOR SELECT USING (public.has_permission('audit.view'));
CREATE POLICY "Admins read email events" ON public.email_events
  FOR SELECT USING (public.has_permission('settings.manage') OR public.has_permission('audit.view'));

-- ============================================================================
-- 6. STORAGE BUCKETS & POLICIES
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('submissions', 'submissions', FALSE, 26214400, ARRAY['image/png', 'image/jpeg', 'image/webp', 'application/pdf', 'application/zip', 'application/x-zip-compressed']),
  ('certificates', 'certificates', FALSE, 10485760, ARRAY['application/pdf']),
  ('enquiry-attachments', 'enquiry-attachments', FALSE, 10485760, ARRAY['application/pdf', 'image/png', 'image/jpeg', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('public-assets', 'public-assets', TRUE, 10485760, ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Students upload to own submissions folder" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'submissions'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Students and reviewers read permitted submission files" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'submissions'
    AND (
      auth.uid()::text = (storage.foldername(name))[1]
      OR public.has_permission('submissions.view')
    )
  );

CREATE POLICY "Students read own certificate PDFs" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'certificates'
    AND (
      auth.uid()::text = (storage.foldername(name))[1]
      OR public.has_permission('certificates.view')
    )
  );

CREATE POLICY "Public reads public assets" ON storage.objects
  FOR SELECT USING (bucket_id = 'public-assets');
CREATE POLICY "Content and service managers upload public assets" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'public-assets'
    AND (public.has_permission('content.manage') OR public.has_permission('services.manage'))
  );
