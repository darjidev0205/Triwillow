import { NextResponse } from "next/server";
import { assertActiveInternApi } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { checkInternAssessmentEligibility } from "@/services/phase4-assessment-service";
import { evaluateProgramCompletionEligibility } from "@/services/phase4-completion-service";

export async function GET() {
  const auth = await assertActiveInternApi();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminSupabaseClient();
  const { data: enrollment } = await admin
    .from("enrollments")
    .select("id, domain_id")
    .eq("student_id", auth.ctx.userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!enrollment) {
    return NextResponse.json({ error: "No active enrollment found." }, { status: 404 });
  }

  const [report, { data: assessments }, { data: attempts }, { data: results }] = await Promise.all([
    evaluateProgramCompletionEligibility(enrollment.id),
    admin
      .from("assessments")
      .select("id, title, slug, description, assessment_mode, passing_percentage, time_limit_minutes, question_count, max_attempts, retake_cooldown_hours, status")
      .eq("domain_id", enrollment.domain_id)
      .eq("status", "published")
      .order("created_at", { ascending: false }),
    admin
      .from("assessment_attempts")
      .select("id, assessment_id, attempt_number, status, started_at, expires_at, submitted_at")
      .eq("enrollment_id", enrollment.id)
      .order("attempt_number", { ascending: false }),
    admin
      .from("assessment_results")
      .select("id, attempt_id, assessment_id, total_marks, obtained_marks, percentage, passing_percentage, passed, grading_status, graded_at")
      .eq("enrollment_id", enrollment.id)
      .order("graded_at", { ascending: false }),
  ]);

  const enriched = await Promise.all(
    (assessments ?? []).map(async (a) => {
      const check = await checkInternAssessmentEligibility(auth.ctx.userId, a.id);
      return {
        ...a,
        eligibility: check.eligibility,
        attempts: (attempts ?? []).filter((att) => att.assessment_id === a.id),
        results: (results ?? []).filter((res) => res.assessment_id === a.id),
      };
    })
  );

  return NextResponse.json({
    finalAssessmentRequired: report?.snapshot.final_assessment_required ?? false,
    assessments: enriched,
  });
}
