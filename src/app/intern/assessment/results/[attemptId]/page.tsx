import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, XCircle } from "lucide-react";
import { requireActiveInternContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { checkInternAssessmentEligibility } from "@/services/phase4-assessment-service";
import { InternPortalShell } from "@/components/intern/intern-portal-shell";
import { GeometricCard } from "@/components/ui/geometric-primitives";

export default async function InternAssessmentResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const ctx = await requireActiveInternContext();
  const { attemptId } = await params;
  const admin = createAdminSupabaseClient();

  const { data: attempt } = await admin
    .from("assessment_attempts")
    .select(
      "*, assessment:assessments(id, title, passing_percentage, release_answers_after_submit, max_attempts)"
    )
    .eq("id", attemptId)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  if (!attempt) notFound();

  const { data: result } = await admin
    .from("assessment_results")
    .select("*")
    .eq("attempt_id", attemptId)
    .maybeSingle();

  const assessmentObj = (Array.isArray(attempt.assessment)
    ? attempt.assessment[0]
    : attempt.assessment) as {
    id: string;
    title: string;
    passing_percentage: number;
    release_answers_after_submit: boolean;
    max_attempts: number;
  };

  const elig = await checkInternAssessmentEligibility(ctx.userId, attempt.assessment_id);
  const remainingAttempts = Math.max(
    0,
    (elig.eligibility.maxAttempts || 3) - (elig.eligibility.attemptsUsed || 1)
  );

  let breakdown: Array<{
    id: string;
    prompt: string;
    marks: number;
    awarded: number;
    isCorrect: boolean | null;
    explanation: string;
  }> = [];

  if (assessmentObj?.release_answers_after_submit) {
    const qIds = Array.isArray(attempt.question_order)
      ? (attempt.question_order as string[])
      : [];
    const [{ data: qs }, { data: resps }, { data: keys }] = await Promise.all([
      admin.from("assessment_questions").select("id, prompt, marks").in("id", qIds),
      admin
        .from("assessment_responses")
        .select("question_id, is_correct, awarded_marks")
        .eq("attempt_id", attemptId),
      admin
        .from("assessment_answer_keys")
        .select("question_id, explanation")
        .in("question_id", qIds),
    ]);
    const rMap = new Map((resps ?? []).map((r) => [r.question_id, r]));
    const kMap = new Map((keys ?? []).map((k) => [k.question_id, k]));
    breakdown = (qs ?? []).map((q) => ({
      id: q.id,
      prompt: q.prompt,
      marks: q.marks,
      awarded: Number(rMap.get(q.id)?.awarded_marks ?? 0),
      isCorrect: rMap.get(q.id)?.is_correct ?? null,
      explanation: kMap.get(q.id)?.explanation ?? "",
    }));
  }

  const isPendingReview = result?.grading_status === "pending_manual_review";
  const passed = Boolean(result?.passed);

  return (
    <InternPortalShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/intern/assessment"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Assessments
          </Link>
          <Link
            href="/intern/completion"
            className="bg-[#4285F4] px-4 py-2 text-xs font-bold text-white"
          >
            View Completion Dashboard →
          </Link>
        </div>

        <GeometricCard
          accentColor={isPendingReview ? "#FBBC05" : passed ? "#34A853" : "#EA4335"}
          surface="dark"
          cut={20}
          interactive={false}
        >
          <div className="p-6 sm:p-8">
            <div className="flex items-center gap-3">
              {isPendingReview ? (
                <Clock className="h-8 w-8 text-[#FBBC05]" />
              ) : passed ? (
                <CheckCircle2 className="h-8 w-8 text-[#34A853]" />
              ) : (
                <XCircle className="h-8 w-8 text-[#EA4335]" />
              )}
              <div>
                <h1 className="font-display text-2xl font-extrabold text-white">
                  {assessmentObj?.title}
                </h1>
                <p className="text-xs text-white/65">
                  Attempt #{attempt.attempt_number} · Submitted{" "}
                  {attempt.submitted_at ? new Date(attempt.submitted_at).toLocaleString() : "—"}
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-4">
              <div className="border border-white/10 bg-white/[0.02] p-3 text-xs">
                <div className="text-white/50">Total Marks</div>
                <div className="mt-1 font-display text-xl font-bold text-white">
                  {result?.total_marks ?? 0}
                </div>
              </div>
              <div className="border border-white/10 bg-white/[0.02] p-3 text-xs">
                <div className="text-white/50">Obtained Marks</div>
                <div className="mt-1 font-display text-xl font-bold text-white">
                  {result?.obtained_marks ?? 0}
                </div>
              </div>
              <div className="border border-white/10 bg-white/[0.02] p-3 text-xs">
                <div className="text-white/50">Score / Passing</div>
                <div className="mt-1 font-display text-xl font-bold text-white">
                  {result?.percentage ?? 0}% / {result?.passing_percentage ?? 70}%
                </div>
              </div>
              <div className="border border-white/10 bg-white/[0.02] p-3 text-xs">
                <div className="text-white/50">Outcome</div>
                <div
                  className={`mt-1 font-display text-xl font-bold ${
                    isPendingReview
                      ? "text-[#FBBC05]"
                      : passed
                      ? "text-[#34A853]"
                      : "text-[#EA4335]"
                  }`}
                >
                  {isPendingReview ? "Pending Review" : passed ? "Passed" : "Not Passed"}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border border-white/10 bg-white/[0.02] p-4 text-xs">
              <span className="text-white/75">
                Remaining Attempts: <strong className="text-white">{remainingAttempts}</strong> ·{" "}
                {elig.eligibility.canStart
                  ? "Retake eligible now"
                  : elig.eligibility.reason}
              </span>
              {!passed && elig.eligibility.canStart && (
                <Link
                  href={`/intern/assessment/${assessmentObj.id}`}
                  className="bg-[#4285F4] px-4 py-2 font-bold text-white"
                >
                  Attempt Retake
                </Link>
              )}
            </div>
          </div>
        </GeometricCard>

        {breakdown.length > 0 && (
          <div className="border border-white/10 bg-[#14151C] p-6">
            <h2 className="font-display text-base font-bold text-white">
              Question Review &amp; Explanations
            </h2>
            <div className="mt-4 space-y-3">
              {breakdown.map((b, i) => (
                <div key={b.id} className="border border-white/10 bg-white/[0.02] p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">
                      Q{i + 1}. {b.prompt}
                    </span>
                    <span className="shrink-0 font-bold text-[#4285F4]">
                      {b.awarded} / {b.marks}
                    </span>
                  </div>
                  {b.explanation && (
                    <p className="mt-2 text-white/60">Explanation: {b.explanation}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </InternPortalShell>
  );
}
