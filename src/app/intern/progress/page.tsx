import Link from "next/link";
import { ShieldCheck, TrendingUp, ArrowRight, Clock, FileCheck2 } from "lucide-react";
import { requireActiveInternContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getDomainProjectsForIntern } from "@/services/phase2-intern-workspace";
import { InternPortalShell } from "@/components/intern/intern-portal-shell";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { formatDate } from "@/lib/utils";

export default async function InternProgressPage() {
  const ctx = await requireActiveInternContext();
  const admin = createAdminSupabaseClient();
  const [data, { data: submissions }] = await Promise.all([
    getDomainProjectsForIntern(ctx.userId),
    admin
      .from("submissions")
      .select("id, status, project:projects(code, title), reviews:submission_reviews(decision, total_score, feedback, reviewed_at)")
      .eq("student_id", ctx.userId)
      .order("submitted_at", { ascending: false }),
  ]);

  const wsCtx = data?.ctx;
  const projects = data?.projects ?? [];
  const started = projects.filter((p) =>
    ["selected", "in_progress", "stopped", "submitted", "under_review", "revision_required", "resubmitted", "approved"].includes(
      p.assignment_status
    )
  );
  const avgPersonalPct =
    started.length > 0
      ? Math.round(
          started.reduce((sum, p) => sum + p.personal_progress_percentage, 0) /
            started.length
        )
      : 0;

  const approvedCount = wsCtx?.enrollment.approved_projects_count ?? 0;
  const requiredCount = wsCtx?.requirements.required_projects_count ?? 4;
  const verifiedPct = Math.min(100, Math.round((approvedCount / Math.max(1, requiredCount)) * 100));

  const subList = submissions ?? [];
  const submittedCount = subList.filter((s) => s.status !== "draft" && s.status !== "withdrawn").length;
  const underReviewCount = subList.filter((s) => ["submitted", "resubmitted", "under_review"].includes(s.status)).length;
  const revisionCount = subList.filter((s) => s.status === "revision_required").length;

  const endDate = wsCtx?.enrollment.scheduled_end_date;
  const daysRemaining = endDate
    ? Math.max(0, Math.ceil((new Date(endDate).getTime() - Date.now()) / 86400000))
    : null;

  const recentFeedback = subList
    .flatMap((s) => {
      const p = (Array.isArray(s.project) ? s.project[0] : s.project) as { code?: string; title?: string } | null;
      const revs = Array.isArray(s.reviews) ? s.reviews : [];
      return revs.map((r) => ({ ...r, projectTitle: `${p?.code ?? ""} ${p?.title ?? ""}` }));
    })
    .slice(0, 5);

  return (
    <InternPortalShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
            Verified Progress &amp; Milestones
          </h1>
          <p className="mt-1 text-sm text-white/65">
            {wsCtx?.domain.name ?? "Assigned Track"} · Personal milestones and administrator-verified approvals are tracked separately.
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <GeometricCard accentColor="#4285F4" surface="dark" cut={14} interactive={false}>
            <div className="p-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-[#4285F4]">
                <span>Verified Progress</span>
                <ShieldCheck className="h-4 w-4" />
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold text-white">{verifiedPct}%</p>
              <p className="mt-1 text-xs text-white/60">
                {approvedCount} / {requiredCount} required approved
              </p>
              <div className="mt-3 h-1.5 w-full bg-white/10">
                <div className="h-full bg-[#4285F4]" style={{ width: `${verifiedPct}%` }} />
              </div>
            </div>
          </GeometricCard>

          <GeometricCard accentColor="#34A853" surface="dark" cut={14} interactive={false}>
            <div className="p-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-[#34A853]">
                <span>Personal Milestones</span>
                <TrendingUp className="h-4 w-4" />
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold text-white">{avgPersonalPct}%</p>
              <p className="mt-1 text-xs text-white/60">
                Self-reported across {started.length} projects
              </p>
              <div className="mt-3 h-1.5 w-full bg-white/10">
                <div className="h-full bg-[#34A853]" style={{ width: `${avgPersonalPct}%` }} />
              </div>
            </div>
          </GeometricCard>

          <GeometricCard accentColor="#FBBC05" surface="dark" cut={14} interactive={false}>
            <div className="p-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-[#FBBC05]">
                <span>Submissions</span>
                <FileCheck2 className="h-4 w-4" />
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold text-white">{submittedCount}</p>
              <p className="mt-1 text-xs text-white/60">
                {underReviewCount} pending · {revisionCount} revision req.
              </p>
            </div>
          </GeometricCard>

          <GeometricCard accentColor="#EA4335" surface="dark" cut={14} interactive={false}>
            <div className="p-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-[#EA4335]">
                <span>Schedule</span>
                <Clock className="h-4 w-4" />
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold text-white">
                {daysRemaining !== null ? `${daysRemaining}d` : "—"}
              </p>
              <p className="mt-1 text-xs text-white/60">
                {wsCtx?.enrollment.official_start_date ? formatDate(wsCtx.enrollment.official_start_date) : ""} →{" "}
                {endDate ? formatDate(endDate) : ""}
              </p>
            </div>
          </GeometricCard>
        </div>

        {/* Recent Reviewer Feedback */}
        <GeometricCard accentColor="#FBBC05" surface="dark" cut={16} interactive={false}>
          <div className="p-6">
            <h2 className="font-display text-base font-bold text-white">Recent Evaluation Feedback</h2>
            {recentFeedback.length === 0 ? (
              <p className="mt-2 text-xs text-white/55">No evaluation feedback yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {recentFeedback.map((fb, idx) => (
                  <div key={idx} className="border-l-2 border-[#FBBC05] pl-3 text-xs">
                    <p className="font-bold text-white">
                      {fb.projectTitle} — {fb.decision.replace("_", " ").toUpperCase()} ({fb.total_score}/100)
                    </p>
                    <p className="mt-0.5 text-white/75">{fb.feedback}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </GeometricCard>

        {/* Project Breakdown */}
        <GeometricCard accentColor="#4285F4" surface="dark" cut={16} interactive={false}>
          <div className="p-6">
            <h2 className="font-display text-base font-bold text-white">
              Project Completion Timeline
            </h2>
            {started.length === 0 ? (
              <p className="mt-3 text-xs text-white/60">
                No projects started yet.{" "}
                <Link href="/intern/projects" className="font-bold text-[#4285F4] hover:underline">
                  Explore your domain library →
                </Link>
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {started.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col gap-2 border border-white/10 bg-white/[0.02] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-sm font-bold text-white">
                        {p.code} — {p.title}
                      </p>
                      <p className="text-xs text-white/55">
                        Status: {p.assignment_status.replace("_", " ")} · Personal Milestones:{" "}
                        {p.personal_progress_percentage}%
                      </p>
                    </div>
                    <Link
                      href={`/intern/projects/${p.id}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#4285F4] hover:underline"
                    >
                      Open Workspace <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </GeometricCard>
      </div>
    </InternPortalShell>
  );
}
