-- ============================================================================
-- Seed 0001: Granular Permissions, System Roles, Default Rubrics & Templates
-- ============================================================================

INSERT INTO public.permissions (code, module, description) VALUES
  ('admin.dashboard.view', 'dashboard', 'Access the administrator overview dashboard'),
  ('students.view', 'students', 'View student directory and student details'),
  ('students.manage', 'students', 'Update or restrict student records'),
  ('applications.view', 'applications', 'View internship/program applications'),
  ('applications.manage', 'applications', 'Approve or reject student applications'),
  ('enrollments.view', 'enrollments', 'View enrollments and student progress'),
  ('enrollments.manage', 'enrollments', 'Modify enrollment status, dates, and mentor assignments'),
  ('domains.manage', 'domains', 'Create, update, publish, and order domains'),
  ('programs.manage', 'programs', 'Manage programs, versions, and program-project mappings'),
  ('projects.manage', 'projects', 'Manage project library, versions, and rubrics'),
  ('submissions.view', 'submissions', 'View student project submissions and attachments'),
  ('reviews.perform', 'reviews', 'Evaluate submissions, assign scores, and request revisions'),
  ('reviews.override', 'reviews', 'Override passing score guard with documented justification'),
  ('certificates.view', 'certificates', 'View certificate eligibility and issued certificates'),
  ('certificates.manage', 'certificates', 'Issue, correct, reissue, revoke certificates and templates'),
  ('services.manage', 'services', 'Create, edit, publish, and order public services'),
  ('enquiries.manage', 'enquiries', 'Manage client enquiries, notes, status, and CSV export'),
  ('clients.manage', 'clients', 'Manage client CRM records'),
  ('portfolio.manage', 'portfolio', 'Manage public portfolio case studies'),
  ('announcements.manage', 'announcements', 'Publish announcements to students and admins'),
  ('support.manage', 'support', 'Manage and reply to student support tickets'),
  ('team.manage', 'team', 'Invite, suspend, and manage administrator accounts'),
  ('roles.manage', 'roles', 'Create custom roles and assign permissions'),
  ('audit.view', 'audit', 'View immutable audit logs'),
  ('analytics.view', 'analytics', 'View platform analytics and reports'),
  ('content.manage', 'content', 'Manage website CMS sections, FAQs, and blog posts'),
  ('settings.manage', 'settings', 'Manage global system settings and email templates')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.roles (slug, name, description, is_system) VALUES
  ('super_admin', 'Super Admin', 'Complete platform access including roles, team, settings, and audit logs.', TRUE),
  ('program_manager', 'Program Manager', 'Manages domains, programs, projects, applications, enrollments, and mentors.', TRUE),
  ('mentor', 'Mentor', 'Reviews assigned student submissions and provides rubric-based feedback.', TRUE),
  ('certificate_manager', 'Certificate Manager', 'Reviews eligibility, manages templates, and issues/revokes certificates.', TRUE),
  ('service_manager', 'Service Manager', 'Manages public services, client enquiries, clients, and portfolio.', TRUE),
  ('content_manager', 'Content Manager', 'Manages homepage CMS content, FAQs, blogs, and announcements.', TRUE),
  ('support_admin', 'Support Administrator', 'Handles student support tickets and limited student lookups.', TRUE)
ON CONFLICT (slug) DO NOTHING;

-- Map permissions to roles
WITH role_perm_map (role_slug, perm_code) AS (
  VALUES
    -- Super Admin gets all permissions (plus bypass in has_permission)
    ('super_admin', 'admin.dashboard.view'),
    ('super_admin', 'students.view'),
    ('super_admin', 'students.manage'),
    ('super_admin', 'applications.view'),
    ('super_admin', 'applications.manage'),
    ('super_admin', 'enrollments.view'),
    ('super_admin', 'enrollments.manage'),
    ('super_admin', 'domains.manage'),
    ('super_admin', 'programs.manage'),
    ('super_admin', 'projects.manage'),
    ('super_admin', 'submissions.view'),
    ('super_admin', 'reviews.perform'),
    ('super_admin', 'reviews.override'),
    ('super_admin', 'certificates.view'),
    ('super_admin', 'certificates.manage'),
    ('super_admin', 'services.manage'),
    ('super_admin', 'enquiries.manage'),
    ('super_admin', 'clients.manage'),
    ('super_admin', 'portfolio.manage'),
    ('super_admin', 'announcements.manage'),
    ('super_admin', 'support.manage'),
    ('super_admin', 'team.manage'),
    ('super_admin', 'roles.manage'),
    ('super_admin', 'audit.view'),
    ('super_admin', 'analytics.view'),
    ('super_admin', 'content.manage'),
    ('super_admin', 'settings.manage'),

    -- Program Manager
    ('program_manager', 'admin.dashboard.view'),
    ('program_manager', 'students.view'),
    ('program_manager', 'applications.view'),
    ('program_manager', 'applications.manage'),
    ('program_manager', 'enrollments.view'),
    ('program_manager', 'enrollments.manage'),
    ('program_manager', 'domains.manage'),
    ('program_manager', 'programs.manage'),
    ('program_manager', 'projects.manage'),
    ('program_manager', 'submissions.view'),
    ('program_manager', 'analytics.view'),

    -- Mentor
    ('mentor', 'admin.dashboard.view'),
    ('mentor', 'submissions.view'),
    ('mentor', 'reviews.perform'),

    -- Certificate Manager
    ('certificate_manager', 'admin.dashboard.view'),
    ('certificate_manager', 'students.view'),
    ('certificate_manager', 'enrollments.view'),
    ('certificate_manager', 'certificates.view'),
    ('certificate_manager', 'certificates.manage'),

    -- Service Manager
    ('service_manager', 'admin.dashboard.view'),
    ('service_manager', 'services.manage'),
    ('service_manager', 'enquiries.manage'),
    ('service_manager', 'clients.manage'),
    ('service_manager', 'portfolio.manage'),
    ('service_manager', 'analytics.view'),

    -- Content Manager
    ('content_manager', 'admin.dashboard.view'),
    ('content_manager', 'content.manage'),
    ('content_manager', 'announcements.manage'),
    ('content_manager', 'portfolio.manage'),

    -- Support Administrator
    ('support_admin', 'admin.dashboard.view'),
    ('support_admin', 'students.view'),
    ('support_admin', 'support.manage')
)
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM role_perm_map m
JOIN public.roles r ON r.slug = m.role_slug
JOIN public.permissions p ON p.code = m.perm_code
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Default global 100-point Evaluation Rubric
INSERT INTO public.review_rubrics (domain_id, project_id, criterion_key, criterion_label, description, max_points, display_order)
SELECT NULL, NULL, v.criterion_key, v.criterion_label, v.description, v.max_points, v.display_order
FROM (
  VALUES
    ('functionality', 'Functionality', 'Core requirements work accurately without critical bugs or broken flows.', 35, 1),
    ('code_quality', 'Code Quality & Technical Execution', 'Clean architecture, readable structure, validation, and technical soundness.', 20, 2),
    ('design_usability', 'Design & Usability', 'Responsive layout, visual clarity, accessibility, and user experience.', 15, 3),
    ('understanding_originality', 'Understanding & Originality', 'Thoughtful engineering decisions, problem solving, and authentic work.', 20, 4),
    ('documentation', 'Documentation', 'Clear README, setup instructions, architecture notes, and deliverables.', 10, 5)
) AS v(criterion_key, criterion_label, description, max_points, display_order)
WHERE NOT EXISTS (
  SELECT 1 FROM public.review_rubrics rr WHERE rr.domain_id IS NULL AND rr.project_id IS NULL AND rr.criterion_key = v.criterion_key
);

-- Default Certificate Templates
INSERT INTO public.certificate_templates (name, version, credential_type, signatory_name, signatory_title, layout_config, is_active)
VALUES
  (
    'Project-Based Training Completion',
    'v1.0-training',
    'project_training',
    'Program Governance Board',
    'Director of Technical Learning',
    '{"accent":"#4285F4","borderStyle":"geometric","showQr":true}'::jsonb,
    TRUE
  ),
  (
    'Supervised Internship Completion',
    'v1.0-internship',
    'supervised_internship',
    'Program Governance Board',
    'Head of Engineering & Mentorship',
    '{"accent":"#EA4335","borderStyle":"geometric","showQr":true}'::jsonb,
    TRUE
  )
ON CONFLICT (version) DO NOTHING;

-- Initial Service Categories
INSERT INTO public.service_categories (slug, name, description, display_order) VALUES
  ('engineering', 'Software & Web Engineering', 'Full-stack websites, web apps, mobile apps, and custom platforms.', 1),
  ('ai-automation', 'AI & Process Automation', 'Intelligent agents, workflow automation, and cloud infrastructure.', 2),
  ('design-growth', 'Design, Content & Growth', 'UI/UX design, UGC video production, social media, and digital marketing.', 3)
ON CONFLICT (slug) DO NOTHING;

-- Initial FAQs
INSERT INTO public.faqs (category, question, answer, display_order, is_published)
SELECT v.category, v.question, v.answer, v.display_order, TRUE
FROM (
  VALUES
    ('general', 'What is the difference between client services and student programs?', 'Our agency team builds production websites, apps, AI agents, and creative assets for business clients. Separately, our learning platform trains students through structured real-world project challenges evaluated by mentors.', 1),
    ('internships', 'How do project-based training programs differ from supervised internships?', 'Project-based training focuses on independent skill mastery with mentor rubric reviews and issues a Project-Based Training Completion Certificate. Supervised internships include direct mentor oversight, scheduled milestones, and a final evaluation before an Internship Certificate is issued.', 2),
    ('internships', 'Do you guarantee job placement?', 'No. We focus on verifiable practical skill development, real project portfolios, and honest evaluation rather than misleading job guarantees or unverified claims.', 3),
    ('certificates', 'How can employers verify a certificate?', 'Every issued credential includes a unique unpredictable verification ID and QR code linking to our public /verify portal, which displays verification status without exposing private student contact data.', 4),
    ('services', 'How do businesses request a project quotation?', 'Use our Contact or Enquiry form to share your goals, estimated budget, and target timeline. You will receive an immediate reference ID and tailored proposal follow-up.', 5)
) AS v(category, question, answer, display_order)
WHERE NOT EXISTS (SELECT 1 FROM public.faqs f WHERE f.question = v.question);
