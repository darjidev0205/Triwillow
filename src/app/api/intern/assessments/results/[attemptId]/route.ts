import { NextResponse } from "next/server";
import { assertActiveInternApi } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { checkInternAssessmentEligibility } from "@/services/phase4-assessment-service";

export async function GET(
  _req: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const auth = await assertActiveInternApi();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { attemptId } = await context.params;
  const admin = createAdminSupabaseClient();

  const { data: attempt } = await admin
    .from("assessment_attempts")
    .select(
      "id, assessment_id, attempt_number, status, submitted_at, question_order, assessment:assessments(id, title, passing_percentage, release_answers_after_submit, max_attempts)"
    )
    .eq("id", attemptId)
    .eq("student_id", auth.ctx.userId)
    .maybeSingle();

  if (!attempt || attempt.status === "in_progress") {
    return NextResponse.json({ error: "Assessment result not available yet." }, { status: 404 });
  }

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

  const elig = await checkInternAssessmentEligibility(auth.ctx.userId, attempt.assessment_id);

  let breakdown: Array<Record<string, unknown>> = [];
  if (assessmentObj?.release_answers_after_submit) {
    const qIds = Array.isArray(attempt.question_order) ? (attempt.question_order as string[]) : [];
    const [{ data: questions }, { data: responses }, { data: keys }] = await Promise.all([
      admin.from("assessment_questions").select("id, prompt, question_type, marks").in("id", qIds),
      admin
        .from("assessment_responses")
        .select("question_id, selected_option_keys, text_response, is_correct, awarded_marks")
        .eq("attempt_id", attemptId),
      admin
        .from("assessment_answer_keys")
        .select("question_id, correct_option_keys, explanation")
        .in("question_id", qIds),
    ]);

    const rMap = new Map((responses ?? []).map((r) => [r.question_id, r]));
    const kMap = new Map((keys ?? []).map((k) => [k.question_id, k]));

    breakdown = (questions ?? []).map((q) => ({
      question_id: q.id,
      prompt: q.prompt,
      question_type: q.question_type,
      marks: q.marks,
      response: rMap.get(q.id) ?? null,
      answer_key: kMap.get(q.id) ?? null,
    }));
  }

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      attempt_number: attempt.attempt_number,
      status: attempt.status,
      submitted_at: attempt.submitted_at,
    },
    assessment: assessmentObj,
    result,
    retakeEligibility: elig.eligibility,
    breakdown,
  });
}
