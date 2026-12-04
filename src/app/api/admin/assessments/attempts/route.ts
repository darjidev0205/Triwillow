import { NextResponse } from "next/server";
import { assertApiPermission, createNotification, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { evaluateProgramCompletionEligibility } from "@/services/phase4-completion-service";

export async function GET() {
  const auth = await assertApiPermission("reviews.view");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminSupabaseClient();
  const [{ data: attempts }, { data: pendingReviews }] = await Promise.all([
    admin
      .from("assessment_attempts")
      .select(
        "id, attempt_number, status, started_at, submitted_at, student_id, enrollment_id, assessment:assessments(title, passing_percentage), result:assessment_results(total_marks, obtained_marks, percentage, passed, grading_status)"
      )
      .order("created_at", { ascending: false })
      .limit(100),
    admin
      .from("assessment_reviews")
      .select(
        "*, question:assessment_questions(prompt, question_type, marks), attempt:assessment_attempts(id, student_id, enrollment_id, assessment:assessments(title))"
      )
      .eq("status", "pending")
      .order("attempt_id"),
  ]);

  const studentIds = Array.from(new Set((attempts ?? []).map((a) => a.student_id)));
  const { data: interns } = studentIds.length
    ? await admin
        .from("authorized_interns")
        .select("user_id, intern_id, full_name, email")
        .in("user_id", studentIds)
    : { data: [] };

  const internMap = new Map((interns ?? []).map((i) => [i.user_id, i]));

  return NextResponse.json({
    attempts: (attempts ?? []).map((a) => ({
      ...a,
      intern: internMap.get(a.student_id) ?? null,
    })),
    pendingReviews: pendingReviews ?? [],
  });
}

export async function POST(request: Request) {
  const auth = await assertApiPermission("reviews.perform");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const reviewId = String(body.review_id ?? "");
  const awardedMarks = Number(body.awarded_marks ?? 0);
  const reviewerNotes = String(body.reviewer_notes ?? "");

  if (!reviewId) {
    return NextResponse.json({ error: "review_id is required." }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: review } = await admin
    .from("assessment_reviews")
    .select("*")
    .eq("id", reviewId)
    .maybeSingle();

  if (!review) {
    return NextResponse.json({ error: "Assessment review item not found." }, { status: 404 });
  }

  if (awardedMarks < 0 || awardedMarks > Number(review.max_marks)) {
    return NextResponse.json(
      { error: `Awarded marks must be between 0 and ${review.max_marks}.` },
      { status: 400 }
    );
  }

  await Promise.all([
    admin
      .from("assessment_reviews")
      .update({
        awarded_marks: awardedMarks,
        reviewer_notes: reviewerNotes,
        reviewer_id: auth.ctx.userId,
        status: "graded",
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", reviewId),
    admin
      .from("assessment_responses")
      .update({
        awarded_marks: awardedMarks,
        is_correct: awardedMarks >= Number(review.max_marks) * 0.5,
      })
      .eq("attempt_id", review.attempt_id)
      .eq("question_id", review.question_id),
  ]);

  // Check if all subjective reviews for this attempt are now graded
  const { data: remaining } = await admin
    .from("assessment_reviews")
    .select("id")
    .eq("attempt_id", review.attempt_id)
    .eq("status", "pending");

  if (!remaining || remaining.length === 0) {
    const { data: attempt } = await admin
      .from("assessment_attempts")
      .select("*, assessment:assessments(title, passing_percentage)")
      .eq("id", review.attempt_id)
      .single();

    const { data: allResponses } = await admin
      .from("assessment_responses")
      .select("awarded_marks")
      .eq("attempt_id", review.attempt_id);

    const { data: existingResult } = await admin
      .from("assessment_results")
      .select("total_marks, passing_percentage")
      .eq("attempt_id", review.attempt_id)
      .single();

    const totalMarks = Number(existingResult?.total_marks ?? 100);
    const obtainedMarks = (allResponses ?? []).reduce(
      (sum, r) => sum + Number(r.awarded_marks || 0),
      0
    );
    const pct = totalMarks > 0 ? Number(((obtainedMarks / totalMarks) * 100).toFixed(2)) : 0;
    const passingPct = existingResult?.passing_percentage ?? 70;
    const passed = pct >= passingPct;

    await Promise.all([
      admin
        .from("assessment_attempts")
        .update({ status: "graded" })
        .eq("id", review.attempt_id),
      admin
        .from("assessment_results")
        .update({
          obtained_marks: obtainedMarks,
          percentage: pct,
          passed,
          grading_status: "graded",
          graded_by: auth.ctx.userId,
          graded_at: new Date().toISOString(),
        })
        .eq("attempt_id", review.attempt_id),
    ]);

    if (attempt) {
      await evaluateProgramCompletionEligibility(attempt.enrollment_id, auth.ctx.userId);
      await createNotification({
        userId: attempt.student_id,
        eventType: passed ? "assessment_passed" : "assessment_failed",
        title: passed ? `Final Assessment Passed (${pct}%)` : `Final Assessment Graded (${pct}%)`,
        message: passed
          ? "Your practical/subjective responses have been graded and you passed!"
          : `Your score is ${pct}% (required ${passingPct}%). Check your result details.`,
        linkUrl: `/intern/assessment/results/${attempt.id}`,
      });
    }
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: "assessment_review.graded",
    entityType: "assessment_review",
    entityId: reviewId,
    updatedValues: { awarded_marks: awardedMarks },
  });

  return NextResponse.json({ graded: true });
}
