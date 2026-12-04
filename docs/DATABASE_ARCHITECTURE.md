# Database Architecture & Entity Relationships

## Schema Overview

The PostgreSQL schema (`supabase/migrations/0001_initial_schema.sql`) uses UUID primary keys, strict foreign-key constraints, unique indexes, check constraints, and `updated_at` triggers.

### 1. Identity & Granular RBAC
- `profiles` (1:1 with `auth.users`, `account_type` locked to `'student'` on self-signup)
- `roles` (`super_admin`, `program_manager`, `mentor`, `certificate_manager`, `service_manager`, `content_manager`, `support_admin`, plus custom roles)
- `permissions` (27 granular permission codes across modules)
- `user_roles` & `role_permissions`
- `admin_invitations` (SHA-256 hashed, 48-hour expiring invitation tokens)

### 2. Learning Catalog & Versioning
- `domains` -> `programs` -> `program_versions`
- `projects` -> `project_versions`
- `program_projects` (maps specific `program_version_id` to `project_version_id` so curriculum updates never break already-enrolled students)

### 3. Applications, Enrollments, Submissions & Rubrics
- `applications` (student -> program)
- `enrollments` (unique partial index preventing duplicate active/paused enrollments per student + program)
- `enrollment_projects` (per-enrollment project progress states)
- `mentor_assignments` (mentor -> enrollment)
- `submissions` (versioned per `enrollment_project_id`) & `submission_attachments` (private `submissions` storage bucket)
- `review_rubrics`, `submission_reviews` (enforces passing-score guard with documented override constraint), `rubric_scores`

### 4. Certificates & Public Verification
- `certificate_templates`
- `certificates` (unique constraint on `enrollment_id` & unpredictable `verification_id`)
- `certificate_versions` (immutable history when names/dates are corrected or reissued)
- `certificate_events` (issuance, reissuance, correction, revocation, verification lookups)

### 5. Agency, CRM, CMS, Support & Audit
- `service_categories`, `services`, `clients`, `service_enquiries`, `client_notes`, `portfolio_projects`
- `notifications`, `announcements`
- `support_tickets`, `support_messages`
- `website_content`, `faqs`, `blog_posts`, `site_settings`
- `audit_logs` (protected by `prevent_audit_log_mutation()` trigger preventing `UPDATE` and `DELETE`)
- `email_events` (idempotency keys & delivery status tracking)

---

## Server-Authoritative Business Logic (`0002_rls_and_functions.sql`)

- `handle_new_user()` trigger hardcodes `account_type = 'student'` so users can never escalate privileges via signup metadata.
- `guard_last_super_admin()` trigger blocks removing, demoting, or suspending the last active Super Admin.
- `recalculate_enrollment_progress(target_enrollment_id)` counts only distinct `approved` projects belonging to that enrollment, computes `LEAST(100, ROUND((approved / required) * 100))`, checks mandatory projects, minimum duration, final evaluation, and `admin_restriction = FALSE`, and updates `certificate_eligible`.
