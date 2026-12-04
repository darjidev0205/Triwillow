import Link from "next/link";
import { CheckCircle2, ClipboardList, Clock, Lock, PlayCircle } from "lucide-react";
import { requireActiveInternContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { resolveInternWorkspaceContext } from "@/services/phase2-intern-workspace";
import { checkInternAssessmentEligibility } from "@/services/phase4-assessment-service";
import { evaluateProgramCompletionEligibility } from "@/services/phase4-completion-service";
import { InternPortalShell } from "@/components/intern/intern-portal-shell";
import { GeometricCard } from "@/components/ui/geometric-primitives";

export default async function InternAssessmentHubPage() {
  const ctx = await requireActiveInternContext();
  const wsCtx = await resolveInternWorkspaceContext(ctx.userId);
  const admin = createAdminSupabaseClient();

  if (!wsCtx?.enrollment.id) {
    return (
      <InternPortalShell>
        <div className="border border-white/10 bg-[#14151C] p-6 text-sm text-white/70">
          No active enrollment found.
        </div>
      </InternPortalShell>
    );
  }

  const [report, { data: assessments }, { data: attempts }, { data: results }] = await Promise.all([
    evaluateProgramCompletionEligibility(wsCtx.enrollment.id),
    admin
      .from("assessments")
      .select("*")
      .eq("domain_id", wsCtx.domain.id)
      .eq("status", "published")
      .order("created_at", { ascending: false }),
    admin
      .from("assessment_attempts")
      .select("*")
      .eq("enrollment_id", wsCtx.enrollment.id)
      .order("attempt_number", { ascending: false }),
    admin
      .from("assessment_results")
      .select("*")
      .eq("enrollment_id", wsCtx.enrollment.id)
      .order("graded_at", { ascending: false }),
  ]);

  const enriched = await Promise.all(
    (assessments ?? []).map(async (a) => {
      const check = await checkInternAssessmentEligibility(ctx.userId, a.id);
      return {
        assessment: a,
        eligibility: check.eligibility,
        attempts: (attempts ?? []).filter((att) => att.assessment_id === a.id),
        results: (results ?? []).filter((res) => res.assessment_id === a.id),
      };
    })
  );

  return (
    <InternPortalShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
            Final Assessment
          </h1>
          <p className="mt-1 text-sm text-white/65">
            Domain: {wsCtx.domain.name} ·{" "}
            {report?.snapshot.final_assessment_required
              ? "Required for program completion"
              : "Optional practice & verification assessment"}
          </p>
        </div>

        {enriched.length === 0 ? (
          <div className="border border-white/10 bg-[#14151C] p-6 text-sm text-white/65">
            No published assessment is currently assigned to your domain.
          </div>
        ) : (
          <div className="space-y-4">
            {enriched.map(({ assessment, eligibility, attempts: attList, results: resList }) => {
              const bestPassed = resList.find((r) => r.passed);
              return (
                <GeometricCard
                  key={assessment.id}
                  accentColor={bestPassed ? "#34A853" : eligibility.canStart ? "#4285F4" : "#FBBC05"}
                  surface="dark"
                  cut={18}
                  interactive={false}
                >
                  <div className="p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <ClipboardList className="h-5 w-5 text-[#4285F4]" />
                          <h2 className="font-display text-lg font-bold text-white">
                            {assessment.title}
                          </h2>
                        </div>
                        <p className="mt-1 text-xs text-white/65">{assessment.description}</p>
                        <div className="mt-3 flex flex-wrap gap-3 text-xs text-white/70">
                          <span>Time Limit: {assessment.time_limit_minutes} min</span>
                          <span>Passing Score: {assessment.passing_percentage}%</span>
                          <span>
                            Attempts: {eligibility.attemptsUsed} / {eligibility.maxAttempts}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        {bestPassed ? (
                          <span className="inline-flex items-center gap-1.5 bg-[#34A853]/15 px-3 py-1.5 text-xs font-bold text-[#34A853]">
                            <CheckCircle2 className="h-4 w-4" />
                            Passed ({bestPassed.percentage}%)
                          </span>
                        ) : eligibility.canStart ? (
                          <Link
                            href={`/intern/assessment/${assessment.id}`}
                            className="inline-flex items-center gap-2 bg-[#4285F4] px-4 py-2 text-xs font-bold text-white hover:bg-[#3367D6]"
                          >
                            <PlayCircle className="h-4 w-4" />
                            {eligibility.activeAttemptId ? "Resume Attempt" : "Open Assessment"}
                          </Link>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 border border-[#FBBC05]/40 bg-[#FBBC05]/10 px-3 py-1.5 text-xs font-semibold text-[#FBBC05]">
                            <Lock className="h-3.5 w-3.5" />
                            Locked
                          </span>
                        )}
                      </div>
                    </div>

                    {!eligibility.canStart && (
                      <div className="mt-4 flex items-center gap-2 border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-[#FBBC05]">
                        <Clock className="h-4 w-4 shrink-0" />
                        <span>{eligibility.reason}</span>
                      </div>
                    )}

                    {attList.length > 0 && (
                      <div className="mt-4 border-t border-white/10 pt-3">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
                          Attempt History
                        </div>
                        <div className="mt-2 space-y-1.5">
                          {attList.map((att) => {
                            const res = resList.find((r) => r.attempt_id === att.id);
                            return (
                              <div
                                key={att.id}
                                className="flex flex-wrap items-center justify-between gap-2 text-xs"
                              >
                                <span className="text-white/80">
                                  Attempt #{att.attempt_number} ·{" "}
                                  <span className="capitalize">
                                    {String(att.status).replace(/_/g, " ")}
                                  </span>
                                </span>
                                <div className="flex items-center gap-3">
                                  {res && (
                                    <span
                                      className={
                                        res.passed
                                          ? "font-bold text-[#34A853]"
                                          : "font-semibold text-[#EA4335]"
                                      }
                                    >
                                      {res.percentage}% ({res.passed ? "Passed" : "Not Passed"})
                                    </span>
                                  )}
                                  {att.status === "in_progress" ? (
                                    <Link
                                      href={`/intern/assessment/${assessment.id}/attempt?attemptId=${att.id}`}
                                      className="text-[#4285F4] underline"
                                    >
                                      Resume
                                    </Link>
                                  ) : (
                                    <Link
                                      href={`/intern/assessment/results/${att.id}`}
                                      className="text-[#4285F4] underline"
                                    >
                                      View Result
                                    </Link>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </GeometricCard>
              );
            })}
          </div>
        )}
      </div>
    </InternPortalShell>
  );
}
