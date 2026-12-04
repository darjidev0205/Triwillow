export type AccountType = "student" | "admin";
export type AccountStatus = "active" | "suspended" | "invited" | "pending_deletion";

export type ApplicationStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "approved"
  | "rejected"
  | "withdrawn";

export type EnrollmentStatus =
  | "not_started"
  | "pending_activation"
  | "active"
  | "paused"
  | "completed"
  | "expired"
  | "withdrawn"
  | "suspended"
  | "terminated";

export type AuthorizationStatus =
  | "draft"
  | "pending_payment"
  | "approved"
  | "invited"
  | "active"
  | "suspended"
  | "revoked"
  | "archived";

export type PaymentRecordStatus =
  | "not_required"
  | "pending"
  | "verified"
  | "refunded"
  | "waived";

export type InvitationDeliveryStatus =
  | "not_sent"
  | "queued"
  | "sent"
  | "failed"
  | "skipped_unconfigured"
  | "accepted"
  | "expired";

export type EnrollmentProjectStatus =
  | "available"
  | "in_progress"
  | "submitted"
  | "under_review"
  | "revision_required"
  | "approved"
  | "rejected";

export type ReviewDecision = "approved" | "revision_required" | "rejected";

export type CertificateStatus =
  | "locked"
  | "eligible"
  | "pending_approval"
  | "issued"
  | "revoked"
  | "reissued";

export type CredentialType = "project_training" | "supervised_internship";

export type EnquiryStatus =
  | "new"
  | "contacted"
  | "consultation_scheduled"
  | "proposal_sent"
  | "negotiation"
  | "accepted"
  | "rejected"
  | "completed";

export type TicketPriority = "low" | "medium" | "high";
export type TicketStatus = "open" | "in_progress" | "waiting_for_student" | "resolved" | "closed";
export type TicketCategory =
  | "login_issue"
  | "program_issue"
  | "project_issue"
  | "submission_issue"
  | "certificate_issue"
  | "technical_problem"
  | "other";

export type DifficultyLevel = "beginner" | "intermediate" | "advanced";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  college: string | null;
  course: string | null;
  academic_year: string | null;
  country: string | null;
  avatar_url: string | null;
  bio: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  account_type: AccountType;
  account_status: AccountStatus;
  consent_terms: boolean;
  consent_privacy: boolean;
  consent_certificate_public_name: boolean;
  email_verified_at: string | null;
  last_login_at: string | null;
  deletion_requested_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Role {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  is_system: boolean;
  created_at: string;
  updated_at: string;
}

export interface Permission {
  id: string;
  code: string;
  module: string;
  description: string | null;
}

export interface Domain {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string;
  icon_name: string;
  accent_color: string;
  difficulty: DifficultyLevel;
  default_duration_days: number;
  required_projects_count: number;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface Program {
  id: string;
  domain_id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  credential_type: CredentialType;
  duration_days: number;
  min_duration_days: number;
  required_projects_count: number;
  passing_score: number;
  auto_approve_applications: boolean;
  auto_issue_certificates: boolean;
  require_final_evaluation: boolean;
  difficulty: DifficultyLevel;
  skills_covered: string[];
  eligibility_text: string;
  application_open: boolean;
  is_published: boolean;
  active_version_id: string | null;
  created_at: string;
  updated_at: string;
  domain?: Domain;
  published_projects_count?: number;
}

export interface Project {
  id: string;
  domain_id: string;
  code: string;
  slug: string;
  title: string;
  overview: string;
  difficulty: DifficultyLevel;
  estimated_hours: number;
  tech_stack: string[];
  is_mandatory_default: boolean;
  is_published: boolean;
  active_version_id: string | null;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectVersion {
  id: string;
  project_id: string;
  version_number: number;
  learning_objectives: string[];
  problem_statement: string;
  required_features: string[];
  step_by_step_requirements: string[];
  advanced_challenges: string[];
  learning_resources: { title: string; url: string; type?: string }[];
  expected_deliverables: string[];
  submission_guidelines: string[];
  submission_config: {
    require_github: boolean;
    require_live_url: boolean;
    allow_drive_url: boolean;
    allow_video_url: boolean;
    allow_zip: boolean;
    allow_pdf: boolean;
    max_screenshots: number;
  };
  created_at: string;
}

export interface Application {
  id: string;
  student_id: string;
  program_id: string;
  domain_id: string;
  status: ApplicationStatus;
  motivation: string | null;
  experience_level: string | null;
  portfolio_link: string | null;
  reviewer_id: string | null;
  reviewer_notes: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Enrollment {
  id: string;
  student_id: string;
  application_id: string | null;
  program_id: string;
  program_version_id: string;
  domain_id: string;
  status: EnrollmentStatus;
  official_start_date: string;
  scheduled_end_date: string;
  actual_completion_date: string | null;
  required_projects_count: number;
  approved_projects_count: number;
  progress_percentage: number;
  certificate_eligible: boolean;
  admin_restriction: boolean;
  restriction_reason: string | null;
  final_evaluation_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface Submission {
  id: string;
  enrollment_id: string;
  enrollment_project_id: string;
  student_id: string;
  project_id: string;
  project_version_id: string;
  version_number: number;
  github_url: string | null;
  live_url: string | null;
  drive_url: string | null;
  video_url: string | null;
  description: string;
  notes: string | null;
  status: "submitted" | "under_review" | "approved" | "revision_required" | "rejected";
  submitted_at: string;
  created_at: string;
}

export interface Service {
  id: string;
  category_id: string | null;
  slug: string;
  title: string;
  short_description: string;
  overview: string;
  icon_name: string;
  accent_color: string;
  image_url: string | null;
  problems_solved: string[];
  features: string[];
  deliverables: string[];
  work_process: { step: string; title: string; description: string }[];
  technologies: string[];
  faqs: { question: string; answer: string }[];
  seo_title: string | null;
  seo_description: string | null;
  display_order: number;
  is_published: boolean;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface ServiceEnquiry {
  id: string;
  reference_id: string;
  full_name: string;
  company_name: string | null;
  email: string;
  phone: string;
  service_id: string | null;
  service_name: string;
  project_description: string;
  estimated_budget: string;
  expected_timeline: string;
  preferred_contact_method: "email" | "phone" | "whatsapp" | "video_call";
  attachment_path: string | null;
  status: EnquiryStatus;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface Certificate {
  id: string;
  verification_id: string;
  enrollment_id: string;
  student_id: string;
  program_id: string;
  template_id: string | null;
  student_full_name: string;
  program_name: string;
  credential_type: CredentialType;
  official_start_date: string;
  scheduled_end_date: string;
  actual_completion_date: string;
  issue_date: string | null;
  signatory_name: string;
  signatory_title: string;
  template_version: string;
  status: CertificateStatus;
  revocation_reason: string | null;
  revoked_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  event_type: string;
  title: string;
  message: string;
  link_url: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AuthorizedIntern {
  id: string;
  intern_id: string | null;
  user_id: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  college_university: string | null;
  course_degree: string | null;
  semester_year: string | null;
  assigned_domain_id: string | null;
  program_duration_days: number;
  official_start_date: string;
  scheduled_end_date: string;
  google_form_reference_id: string | null;
  batch_name: string | null;
  admin_notes: string | null;
  authorization_status: AuthorizationStatus;
  payment_required: boolean;
  payment_status: PaymentRecordStatus;
  payment_amount: number;
  payment_currency: string;
  payment_method: string | null;
  payment_reference_id: string | null;
  payment_date: string | null;
  payment_verified_at: string | null;
  payment_verified_by: string | null;
  invitation_status: InvitationDeliveryStatus;
  invitation_sent_at: string | null;
  activated_at: string | null;
  first_login_at: string | null;
  last_login_at: string | null;
  suspended_at: string | null;
  revoked_at: string | null;
  status_reason: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface InternActivityLog {
  id: string;
  authorized_intern_id: string;
  user_id: string | null;
  intern_id: string | null;
  event_type: string;
  title: string;
  description: string | null;
  actor_id: string | null;
  actor_type: "admin" | "system" | "intern";
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface CertificateDownloadEvent {
  id: string;
  certificate_id: string;
  authorized_intern_id: string | null;
  user_id: string | null;
  intern_id: string | null;
  status: "requested" | "served" | "failed";
  failure_reason: string | null;
  created_at: string;
  completed_at: string | null;
}
