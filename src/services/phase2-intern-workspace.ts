import "server-only";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export interface InternDomainSummary {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  accent_color: string;
  icon_name: string;
  required_projects_count: number;
  default_duration_days: number;
}

export interface InternWorkspaceContext {
  userId: string;
  enrollment: {
    id: string;
    domain_id: string;
    program_id: string | null;
    status: string;
    official_start_date: string;
    scheduled_end_date: string;
    program_duration_days: number;
    required_projects_count: number;
    approved_projects_count: number;
    progress_percentage: number;
    certificate_eligible: boolean;
    admin_restriction: boolean;
    restriction_reason: string | null;
    batch_name: string | null;
  };
  authIntern: {
    id: string;
    intern_id: string | null;
    full_name: string;
    email: string;
    authorization_status: string;
    batch_name: string | null;
    official_start_date: string;
    scheduled_end_date: string;
    program_duration_days: number;
  } | null;
  domain: InternDomainSummary;
  programTitle: string;
  requirements: {
    required_projects_count: number;
    mandatory_project_ids: string[];
    passing_score: number;
    min_duration_days: number;
    require_final_evaluation: boolean;
  };
}

export async function resolveInternWorkspaceContext(
  userId: string
): Promise<InternWorkspaceContext | null> {
  const admin = createAdminSupabaseClient();

  const [{ data: authIntern }, { data: enrollment }] = await Promise.all([
    admin
      .from("authorized_interns")
      .select("*, domain:domains(*)")
      .eq("user_id", userId)
      .maybeSingle(),
    admin
      .from("enrollments")
      .select("*, domain:domains(*), program:programs(title, min_duration_days, passing_score, require_final_evaluation)")
      .eq("student_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (!enrollment && !authIntern) return null;

  const rawDomain = enrollment?.domain ?? authIntern?.domain;
  const domain = (Array.isArray(rawDomain) ? rawDomain[0] : rawDomain) as InternDomainSummary | null;
  if (!domain) return null;

  const rawProgram = enrollment?.program;
  const program = (Array.isArray(rawProgram) ? rawProgram[0] : rawProgram) as {
    title?: string;
    min_duration_days?: number;
    passing_score?: number;
    require_final_evaluation?: boolean;
  } | null;

  let reqSnapshot: {
    required_projects_count: number;
    mandatory_project_ids: string[];
    passing_score: number;
    min_duration_days: number;
    require_final_evaluation: boolean;
  } | null = null;

  if (enrollment?.id) {
    const { data: snap } = await admin
      .from("enrollment_requirements")
      .select("*")
      .eq("enrollment_id", enrollment.id)
      .maybeSingle();

    if (snap) {
      reqSnapshot = {
        required_projects_count: snap.required_projects_count,
        mandatory_project_ids: Array.isArray(snap.mandatory_project_ids)
          ? snap.mandatory_project_ids
          : [],
        passing_score: snap.passing_score,
        min_duration_days: snap.min_duration_days,
        require_final_evaluation: snap.require_final_evaluation,
      };
    }
  }

  return {
    userId,
    enrollment: enrollment
      ? {
          id: enrollment.id,
          domain_id: enrollment.domain_id,
          program_id: enrollment.program_id,
          status: enrollment.status,
          official_start_date: enrollment.official_start_date,
          scheduled_end_date: enrollment.scheduled_end_date,
          program_duration_days: enrollment.program_duration_days ?? 30,
          required_projects_count: enrollment.required_projects_count,
          approved_projects_count: enrollment.approved_projects_count ?? 0,
          progress_percentage: enrollment.progress_percentage ?? 0,
          certificate_eligible: Boolean(enrollment.certificate_eligible),
          admin_restriction: Boolean(enrollment.admin_restriction),
          restriction_reason: enrollment.restriction_reason ?? null,
          batch_name: enrollment.batch_name ?? null,
        }
      : {
          id: "",
          domain_id: domain.id,
          program_id: null,
          status: authIntern?.authorization_status ?? "active",
          official_start_date: authIntern?.official_start_date ?? new Date().toISOString(),
          scheduled_end_date: authIntern?.scheduled_end_date ?? new Date().toISOString(),
          program_duration_days: authIntern?.program_duration_days ?? 30,
          required_projects_count: domain.required_projects_count ?? 4,
          approved_projects_count: 0,
          progress_percentage: 0,
          certificate_eligible: false,
          admin_restriction: false,
          restriction_reason: null,
          batch_name: authIntern?.batch_name ?? null,
        },
    authIntern: authIntern
      ? {
          id: authIntern.id,
          intern_id: authIntern.intern_id,
          full_name: authIntern.full_name,
          email: authIntern.email,
          authorization_status: authIntern.authorization_status,
          batch_name: authIntern.batch_name,
          official_start_date: authIntern.official_start_date,
          scheduled_end_date: authIntern.scheduled_end_date,
          program_duration_days: authIntern.program_duration_days,
        }
      : null,
    domain,
    programTitle: program?.title ?? `${domain.name} Program`,
    requirements: reqSnapshot ?? {
      required_projects_count:
        enrollment?.required_projects_count ?? domain.required_projects_count ?? 4,
      mandatory_project_ids: [],
      passing_score: program?.passing_score ?? 60,
      min_duration_days: program?.min_duration_days ?? 15,
      require_final_evaluation: program?.require_final_evaluation ?? false,
    },
  };
}

export async function getDomainProjectsForIntern(userId: string) {
  const ctx = await resolveInternWorkspaceContext(userId);
  if (!ctx) return null;

  const admin = createAdminSupabaseClient();

  const [{ data: projects }, { data: enrollmentProjects }] = await Promise.all([
    admin
      .from("projects")
      .select("*")
      .eq("domain_id", ctx.domain.id)
      .eq("is_published", true)
      .eq("is_archived", false)
      .is("deleted_at", null)
      .order("display_order", { ascending: true }),
    ctx.enrollment.id
      ? admin
          .from("enrollment_projects")
          .select("*")
          .eq("enrollment_id", ctx.enrollment.id)
          .eq("student_id", userId)
      : Promise.resolve({ data: [] }),
  ]);

  const epMap = new Map(
    (enrollmentProjects ?? []).map((ep) => [ep.project_id as string, ep])
  );

  const items = (projects ?? []).map((p) => {
    const ep = epMap.get(p.id);
    return {
      ...p,
      tech_stack: Array.isArray(p.tech_stack) ? (p.tech_stack as string[]) : [],
      skills_developed: Array.isArray(p.skills_developed)
        ? (p.skills_developed as string[])
        : [],
      assignment_id: ep?.id ?? null,
      assignment_status: (ep?.status as string) ?? "not_started",
      personal_progress_percentage: (ep?.personal_progress_percentage as number) ?? 0,
      started_at: (ep?.started_at as string | null) ?? null,
      last_activity_at: (ep?.last_activity_at as string | null) ?? null,
      is_mandatory:
        Boolean(p.is_mandatory_default) ||
        ctx.requirements.mandatory_project_ids.includes(p.id),
    };
  });

  return { ctx, projects: items };
}

export async function getProjectWorkspaceForIntern(userId: string, projectId: string) {
  const ctx = await resolveInternWorkspaceContext(userId);
  if (!ctx) return { status: "no_enrollment" as const };

  const admin = createAdminSupabaseClient();
  const { data: project } = await admin
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .is("deleted_at", null)
    .maybeSingle();

  if (!project || !project.is_published || project.is_archived) {
    return { status: "not_found" as const };
  }

  // Strict domain-based access enforcement
  if (project.domain_id !== ctx.domain.id) {
    return { status: "forbidden_domain" as const };
  }

  const [
    { data: version },
    { data: milestones },
    { data: requirements },
    { data: resources },
    { data: deliverables },
    { data: rubrics },
    { data: assignment },
  ] = await Promise.all([
    project.active_version_id
      ? admin
          .from("project_versions")
          .select("*")
          .eq("id", project.active_version_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    admin
      .from("project_milestones")
      .select("*")
      .eq("project_id", project.id)
      .order("display_order", { ascending: true }),
    admin
      .from("project_requirements")
      .select("*")
      .eq("project_id", project.id)
      .order("display_order", { ascending: true }),
    admin
      .from("project_resources")
      .select("*")
      .eq("project_id", project.id)
      .order("display_order", { ascending: true }),
    admin
      .from("project_deliverables")
      .select("*")
      .eq("project_id", project.id)
      .order("display_order", { ascending: true }),
    admin
      .from("project_rubrics")
      .select("*")
      .eq("project_id", project.id)
      .order("display_order", { ascending: true }),
    ctx.enrollment.id
      ? admin
          .from("enrollment_projects")
          .select("*")
          .eq("enrollment_id", ctx.enrollment.id)
          .eq("project_id", project.id)
          .eq("student_id", userId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const milestoneProgress: Record<string, { is_completed: boolean; completed_at: string | null }> = {};
  let notes = "";
  let activityTimeline: Array<{
    id: string;
    event_type: string;
    created_at: string;
    metadata: Record<string, unknown>;
  }> = [];

  if (assignment) {
    const [{ data: mpRows }, { data: noteRow }, { data: actRows }] = await Promise.all([
      admin
        .from("intern_milestone_progress")
        .select("milestone_id, is_completed, completed_at")
        .eq("enrollment_project_id", assignment.id)
        .eq("student_id", userId),
      admin
        .from("intern_project_notes")
        .select("content")
        .eq("enrollment_project_id", assignment.id)
        .eq("student_id", userId)
        .maybeSingle(),
      admin
        .from("intern_activity_logs")
        .select("id, event_type, created_at, metadata")
        .eq("user_id", userId)
        .contains("metadata", { project_id: project.id })
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    for (const row of mpRows ?? []) {
      milestoneProgress[row.milestone_id] = {
        is_completed: row.is_completed,
        completed_at: row.completed_at,
      };
    }
    notes = noteRow?.content ?? "";
    activityTimeline = (actRows ?? []) as typeof activityTimeline;
  }

  return {
    status: "ok" as const,
    ctx,
    project,
    version,
    milestones: milestones ?? [],
    requirements: requirements ?? [],
    resources: resources ?? [],
    deliverables: deliverables ?? [],
    rubrics: rubrics ?? [],
    assignment,
    milestoneProgress,
    notes,
    activityTimeline,
  };
}

export async function recordInternActivity(params: {
  userId: string;
  authorizedInternId?: string | null;
  eventType: string;
  metadata?: Record<string, unknown>;
}) {
  const admin = createAdminSupabaseClient();
  await admin.from("intern_activity_logs").insert({
    authorized_intern_id: params.authorizedInternId ?? null,
    user_id: params.userId,
    event_type: params.eventType,
    metadata: params.metadata ?? {},
  });
}
