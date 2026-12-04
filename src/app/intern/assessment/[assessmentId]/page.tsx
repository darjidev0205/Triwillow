import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Lock, ShieldCheck } from "lucide-react";
import { requireActiveInternContext } from "@/lib/auth/session";
import { checkInternAssessmentEligibility } from "@/services/phase4-assessment-service";
import { InternPortalShell } from "@/components/intern/intern-portal-shell";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { StartAssessmentButton } from "@/components/intern/start-assessment-button";

export default async function InternAssessmentDetailPage({
  params,
}: {
  params: Promise<{ assessmentId: string }>;
}) {
  const ctx = await requireActiveInternContext();
  const { assessmentId } = await params;

  const check = await checkInternAssessmentEligibility(ctx.userId, assessmentId);
  if (!check.assessment) notFound();

  const a = check.assessment as {
    id: string;
    title: string;
    description: string;
    instructions: string;
    time_limit_minutes: number;
    passing_percentage: number;
    question_count: number;
    max_attempts: number;
  };

  return (
    <InternPortalShell>
      <div className="space-y-6">
        <Link
          href="/intern/assessment"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Final Assessments
        </Link>

        <GeometricCard accentColor="#4285F4" surface="dark" cut={20} interactive={false}>
          <div className="p-6 sm:p-8">
            <h1 className="font-display text-2xl font-extrabold text-white">{a.title}</h1>
            <p className="mt-2 text-sm text-white/70">{a.description}</p>

            <div className="mt-5 grid gap-3 sm:grid-cols-4">
              <div className="border border-white/10 bg-white/[0.02] p-3 text-xs">
                <div className="text-white/50">Time Limit</div>
                <div className="mt-1 font-bold text-white">{a.time_limit_minutes} minutes</div>
              </div>
              <div className="border border-white/10 bg-white/[0.02] p-3 text-xs">
                <div className="text-white/50">Passing Score</div>
                <div className="mt-1 font-bold text-white">{a.passing_percentage}%</div>
              </div>
              <div className="border border-white/10 bg-white/[0.02] p-3 text-xs">
                <div className="text-white/50">Questions</div>
                <div className="mt-1 font-bold text-white">{a.question_count}</div>
              </div>
              <div className="border border-white/10 bg-white/[0.02] p-3 text-xs">
                <div className="text-white/50">Attempts Used</div>
                <div className="mt-1 font-bold text-white">
                  {check.eligibility.attemptsUsed} / {check.eligibility.maxAttempts}
                </div>
              </div>
            </div>

            <div className="mt-6 border border-white/10 bg-white/[0.02] p-4 text-xs text-white/80">
              <div className="flex items-center gap-2 font-bold text-white">
                <ShieldCheck className="h-4 w-4 text-[#34A853]" />
                Instructions &amp; Server Integrity
              </div>
              <p className="mt-2 leading-relaxed text-white/70">{a.instructions}</p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-white/60">
                <li>Your answers are automatically saved to the server as you navigate.</li>
                <li>Attempt duration and expiration are strictly enforced on the server.</li>
                <li>Review your answers carefully before final submission.</li>
              </ul>
            </div>

            <div className="mt-6">
              {check.eligibility.canStart ? (
                <StartAssessmentButton
                  assessmentId={a.id}
                  activeAttemptId={check.eligibility.activeAttemptId}
                />
              ) : (
                <div className="flex items-center gap-2 border border-[#FBBC05]/40 bg-[#FBBC05]/10 p-3 text-xs text-[#FBBC05]">
                  {check.eligibility.cooldownRemainingMinutes > 0 ? (
                    <Clock className="h-4 w-4 shrink-0" />
                  ) : (
                    <Lock className="h-4 w-4 shrink-0" />
                  )}
                  <span>{check.eligibility.reason}</span>
                </div>
              )}
            </div>
          </div>
        </GeometricCard>
      </div>
    </InternPortalShell>
  );
}
