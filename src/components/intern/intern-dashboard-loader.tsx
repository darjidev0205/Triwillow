import { requireActiveInternContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getDomainProjectsForIntern } from "@/services/phase2-intern-workspace";
import { Phase1InternDashboard } from "@/components/intern/phase1-intern-dashboard";

export async function InternDashboardLoader() {
  const ctx = await requireActiveInternContext();
  const admin = createAdminSupabaseClient();

  const [domainData, { count: unreadNotifications }, { data: recentActivity }] =
    await Promise.all([
      getDomainProjectsForIntern(ctx.userId),
      admin
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", ctx.userId)
        .eq("is_read", false),
      admin
        .from("intern_activity_logs")
        .select("id, event_type, created_at, metadata")
        .eq("user_id", ctx.userId)
        .order("created_at", { ascending: false })
        .limit(6),
    ]);

  const wsCtx = domainData?.ctx;
  const projects = domainData?.projects ?? [];

  const availableProjectsCount = projects.length;
  const requiredProjectsCount = wsCtx?.requirements.required_projects_count ?? 4;
  const selectedProjectsCount = projects.filter((p) =>
    ["selected", "in_progress", "submitted", "under_review", "revision_required", "approved"].includes(
      p.assignment_status
    )
  ).length;
  const startedProjectsCount = projects.filter((p) =>
    ["in_progress", "submitted", "under_review", "revision_required", "approved"].includes(
      p.assignment_status
    )
  ).length;
  const approvedProjectsCount = wsCtx?.enrollment.approved_projects_count ?? 0;

  const startDate =
    wsCtx?.authIntern?.official_start_date ||
    wsCtx?.enrollment.official_start_date ||
    new Date().toISOString();
  const endDate =
    wsCtx?.authIntern?.scheduled_end_date ||
    wsCtx?.enrollment.scheduled_end_date ||
    new Date().toISOString();
  const durationDays =
    wsCtx?.authIntern?.program_duration_days ||
    wsCtx?.enrollment.program_duration_days ||
    30;

  const diffMs = new Date(endDate).getTime() - Date.now();
  const daysRemaining = Number.isNaN(diffMs)
    ? null
    : Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

  return (
    <Phase1InternDashboard
      fullName={wsCtx?.authIntern?.full_name || ctx.profile.full_name}
      email={wsCtx?.authIntern?.email || ctx.profile.email}
      internId={wsCtx?.authIntern?.intern_id || ctx.internId || "TRW-ASSIGNED"}
      domainName={wsCtx?.domain.name ?? "Assigned Track"}
      domainColor={wsCtx?.domain.accent_color ?? "#4285F4"}
      programName={wsCtx?.programTitle ?? "Internship Program"}
      durationDays={durationDays}
      startDate={startDate}
      endDate={endDate}
      daysRemaining={daysRemaining}
      enrollmentStatus={wsCtx?.enrollment.status ?? "active"}
      batchName={wsCtx?.authIntern?.batch_name || wsCtx?.enrollment.batch_name || null}
      unreadNotifications={unreadNotifications ?? 0}
      availableProjectsCount={availableProjectsCount}
      requiredProjectsCount={requiredProjectsCount}
      selectedProjectsCount={selectedProjectsCount}
      startedProjectsCount={startedProjectsCount}
      approvedProjectsCount={approvedProjectsCount}
      verifiedProgressPct={wsCtx?.enrollment.progress_percentage ?? 0}
      recentActivity={(recentActivity ?? []) as Array<{
        id: string;
        event_type: string;
        created_at: string;
        metadata: Record<string, unknown>;
      }>}
    />
  );
}
