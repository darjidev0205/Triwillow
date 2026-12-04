import Link from "next/link";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  FileText,
  XCircle,
} from "lucide-react";
import { requireActiveInternContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { resolveInternWorkspaceContext } from "@/services/phase2-intern-workspace";
import { evaluateProgramCompletionEligibility } from "@/services/phase4-completion-service";
import { InternPortalShell } from "@/components/intern/intern-portal-shell";
import { GeometricCard } from "@/components/ui/geometric-primitives";

export default async function InternCompletionPage() {
  const ctx = await requireActiveInternContext();
  const wsCtx = await resolveInternWorkspaceContext(ctx.userId);
  const admin = createAdminSupabaseClient();

  if (!wsCtx?.enrollment.id) {
    return (
      <InternPortalShell>
        <div className="border border-white/10 bg-[#14151C] p-6 text-sm text-white/70">
          No active enrollment found. Contact support for assistance.
        </div>
      </InternPortalShell>
    );
  }

  const [report, { data: completion }, { data: history }] = await Promise.all([
    evaluateProgramCompletionEligibility(wsCtx.enrollment.id),
    admin
      .from("program_completions")
      .select("*")
      .eq("enrollment_id", wsCtx.enrollment.id)
      .maybeSingle(),
    admin
      .from("completion_status_history")
      .select("*")
      .eq("enrollment_id", wsCtx.enrollment.id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const endMs = new Date(wsCtx.enrollment.scheduled_end_date).getTime();
  const daysRemaining = Math.max(0, Math.ceil((endMs - Date.now()) / 86400000));
  const applicableChecks = (report?.checks ?? []).filter((c) => c.applicable);

  return (
    <InternPortalShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
              Program Completion
            </h1>
            <p className="mt-1 text-sm text-white/65">
              {wsCtx.authIntern?.full_name ?? ctx.profile.full_name} ·{" "}
              <span className="font-mono text-white/85">
                {wsCtx.authIntern?.intern_id ?? "N/A"}
              </span>{" "}
              · {wsCtx.domain.name}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/intern/completion/report"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white hover:border-[#4285F4]"
            >
              <FileText className="h-4 w-4 text-[#4285F4]" />
              Completion Summary PDF
            </a>
            <Link
              href="/intern/certificates"
              className="inline-flex items-center gap-2 bg-[#4285F4] px-4 py-2 text-xs font-bold text-white hover:bg-[#3367D6]"
            >
              <Award className="h-4 w-4" />
              Certificate Status
            </Link>
          </div>
        </div>

        {/* Horizontal swipeable compact summary cards on mobile */}
        <div className="flex gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4">
          <div className="min-w-[200px] border border-white/10 bg-[#14151C] p-4">
            <div className="text-[11px] uppercase tracking-wider text-white/50">
              Verified Progress
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[#4285F4]">
              {report?.verifiedProgressPct ?? 0}%
            </div>
            <div className="mt-1 text-xs text-white/60">
              {report?.approvedProjectsCount ?? 0} of {report?.requiredProjectsCount ?? 4} projects approved
            </div>
          </div>

          <div className="min-w-[200px] border border-white/10 bg-[#14151C] p-4">
            <div className="text-[11px] uppercase tracking-wider text-white/50">
              Program Timeline
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold text-white">
              {daysRemaining}d left
            </div>
            <div className="mt-1 text-xs text-white/60">
              {wsCtx.enrollment.official_start_date.slice(0, 10)} →{" "}
              {wsCtx.enrollment.scheduled_end_date.slice(0, 10)}
            </div>
          </div>

          <div className="min-w-[200px] border border-white/10 bg-[#14151C] p-4">
            <div className="text-[11px] uppercase tracking-wider text-white/50">
              Final Assessment
            </div>
            <div className="mt-1 font-display text-xl font-extrabold text-white capitalize">
              {report?.assessmentStatus.replace(/_/g, " ") ?? "Not Required"}
            </div>
            <div className="mt-1 text-xs text-white/60">
              {report?.assessmentPercentage !== null && report?.assessmentPercentage !== undefined
                ? `Latest/Best: ${report.assessmentPercentage}%`
                : report?.snapshot.final_assessment_required
                ? "Required for completion"
                : "Optional for this program"}
            </div>
          </div>

          <div className="min-w-[200px] border border-white/10 bg-[#14151C] p-4">
            <div className="text-[11px] uppercase tracking-wider text-white/50">
              Completion Status
            </div>
            <div className="mt-1 font-display text-lg font-extrabold text-[#34A853] capitalize">
              {(report?.completionStatus ?? "in_progress").replace(/_/g, " ")}
            </div>
            <div className="mt-1 text-xs text-white/60">
              {report?.certificateEligible
                ? "Certificate eligibility unlocked"
                : "Pending requirements"}
            </div>
          </div>
        </div>

        {/* Actionable Next Step Banner */}
        <GeometricCard
          accentColor={
            report?.certificateEligible
              ? "#34A853"
              : report?.completionStatus === "assessment_failed" ||
                report?.completionStatus === "completion_revoked"
              ? "#EA4335"
              : "#4285F4"
          }
          surface="dark"
          cut={18}
          interactive={false}
        >
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-white/55">
                Next Recommended Step
              </div>
              <div className="mt-1 font-display text-base font-bold text-white">
                {report?.nextStepMessage}
              </div>
              {completion?.actual_completion_date && (
                <div className="mt-1 text-xs text-[#34A853]">
                  Official Completion Recorded: {completion.actual_completion_date.slice(0, 10)}
                </div>
              )}
            </div>
            {report?.snapshot.final_assessment_required && !report.assessmentPassed && (
              <Link
                href="/intern/assessment"
                className="bg-[#4285F4] px-4 py-2 text-xs font-bold text-white hover:bg-[#3367D6]"
              >
                Open Final Assessment →
              </Link>
            )}
          </div>
        </GeometricCard>

        {/* Applicable Completion Checklist */}
        <div className="border border-white/10 bg-[#14151C] p-5 sm:p-6">
          <h2 className="font-display text-base font-bold text-white">
            Applicable Completion Checklist
          </h2>
          <p className="mt-1 text-xs text-white/55">
            Evaluated server-side against your enrollment snapshot.
          </p>
          <div className="mt-4 space-y-2.5">
            {applicableChecks.map((chk) => {
              const isFailed =
                !chk.met &&
                (chk.key === "no_restriction" ||
                  chk.key === "account_authorized" ||
                  (chk.key === "final_assessment" &&
                    report?.assessmentStatus === "failed"));

              return (
                <div
                  key={chk.key}
                  className="flex items-center justify-between gap-3 border border-white/10 bg-white/[0.02] px-4 py-3 text-xs"
                >
                  <div className="flex items-start gap-3">
                    {chk.met ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34A853]" />
                    ) : isFailed ? (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EA4335]" />
                    ) : (
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBC05]" />
                    )}
                    <div>
                      <div className="font-semibold text-white/90">{chk.label}</div>
                      <div className="text-[11px] text-white/55">{chk.detail}</div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 text-[11px] font-bold uppercase ${
                      chk.met
                        ? "bg-[#34A853]/15 text-[#34A853]"
                        : isFailed
                        ? "bg-[#EA4335]/15 text-[#EA4335]"
                        : "bg-[#FBBC05]/15 text-[#FBBC05]"
                    }`}
                  >
                    {chk.met ? "Satisfied" : isFailed ? "Action Needed" : "Pending"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Completion Status History */}
        {(history ?? []).length > 0 && (
          <div className="border border-white/10 bg-[#14151C] p-5 sm:p-6">
            <h2 className="font-display text-base font-bold text-white">
              Completion Status History
            </h2>
            <div className="mt-3 space-y-2">
              {(history ?? []).map((h) => (
                <div
                  key={h.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 py-2 text-xs last:border-0"
                >
                  <div>
                    <span className="font-semibold text-white capitalize">
                      {String(h.new_status).replace(/_/g, " ")}
                    </span>
                    {h.reason && <span className="ml-2 text-white/55">— {h.reason}</span>}
                  </div>
                  <span className="text-[11px] text-white/45">
                    {new Date(h.created_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {wsCtx.enrollment.admin_restriction && (
          <div className="flex items-center gap-2 border border-[#EA4335]/40 bg-[#EA4335]/10 p-4 text-xs text-[#FCA5A5]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Administrative restriction: {wsCtx.enrollment.restriction_reason || "Contact support."}
            </span>
          </div>
        )}
      </div>
    </InternPortalShell>
  );
}
