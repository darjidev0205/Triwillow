import { NextResponse } from "next/server";

export const runtime = "nodejs";
import {
  getAuthenticatedContext,
  hasPermission,
  createNotification,
  writeAuditLog,
} from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { reviewSubmissionSchema } from "@/validators/admin";
import { recalculateVerifiedProgressAndEligibility } from "@/services/phase3-submission-service";
import { buildBrandedEmailHtml, sendTransactionalEmail } from "@/emails/send-email";

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = reviewSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: submission } = await admin
    .from("submissions")
    .select(
      "*, student:profiles(full_name, email), project:projects(title), enrollment:enrollments(id, program_id, program:programs(passing_score, auto_issue_certificates))"
    )
    .eq("id", parsed.data.submission_id)
    .maybeSingle();

  if (!submission) {
    return NextResponse.json({ error: "Submission not found" }, { status: 404 });
  }

  // Authorize reviewer: either global reviews.perform or assigned mentor for this enrollment
  let canReview = hasPermission(ctx, "reviews.perform");
  if (!canReview) {
    const { data: assigned } = await admin
      .from("mentor_assignments")
      .select("id")
      .eq("mentor_id", ctx.userId)
      .eq("enrollment_id", submission.enrollment_id)
      .eq("is_active", true)
      .maybeSingle();
    canReview = Boolean(assigned);
  }

  if (!canReview) {
    return NextResponse.json({ error: "Forbidden: not authorized to review this submission." }, { status: 403 });
  }

  // Validate rubric score bounds & compute total server-side
  let totalScore = 0;
  for (const item of parsed.data.rubric_scores) {
    if (item.awarded_points > item.max_points || item.awarded_points < 0) {
      return NextResponse.json(
        { error: `Invalid score for ${item.criterion_label}` },
        { status: 400 }
      );
    }
    totalScore += item.awarded_points;
  }

  if (totalScore > 100) {
    return NextResponse.json({ error: "Total rubric score cannot exceed 100." }, { status: 400 });
  }

  const enrollment = submission.enrollment as {
    id: string;
    program_id: string;
    program: { passing_score: number; auto_issue_certificates: boolean };
  };
  const passingScore = enrollment?.program?.passing_score ?? 70;

  // Enforce passing score guard
  if (parsed.data.decision === "approved" && totalScore < passingScore) {
    if (!parsed.data.override_passing_guard) {
      return NextResponse.json(
        {
          error: `Cannot approve submission below minimum passing score (${passingScore}). Use an authorized override with documented justification if warranted.`,
        },
        { status: 400 }
      );
    }
    if (!hasPermission(ctx, "reviews.override")) {
      return NextResponse.json(
        { error: "You lack permission (reviews.override) to approve below passing score." },
        { status: 403 }
      );
    }
    if (!parsed.data.override_reason || parsed.data.override_reason.trim().length < 10) {
      return NextResponse.json(
        { error: "Override requires a documented justification (at least 10 characters)." },
        { status: 400 }
      );
    }
  }

  const { data: review, error: revErr } = await admin
    .from("submission_reviews")
    .insert({
      submission_id: submission.id,
      reviewer_id: ctx.userId,
      decision: parsed.data.decision,
      total_score: totalScore,
      passing_score_used: passingScore,
      override_passing_guard: parsed.data.override_passing_guard,
      override_reason: parsed.data.override_reason || null,
      feedback: parsed.data.feedback,
      reviewed_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (revErr || !review) {
    return NextResponse.json({ error: revErr?.message || "Failed to save review." }, { status: 500 });
  }

  await admin.from("rubric_scores").insert(
    parsed.data.rubric_scores.map((r) => ({
      review_id: review.id,
      criterion_key: r.criterion_key,
      criterion_label: r.criterion_label,
      max_points: r.max_points,
      awarded_points: r.awarded_points,
      comments: r.comments || null,
    }))
  );

  // Sync submission & enrollment_project statuses
  await admin
    .from("submissions")
    .update({ status: parsed.data.decision })
    .eq("id", submission.id);

  await admin
    .from("enrollment_projects")
    .update({
      status: parsed.data.decision,
      approved_at: parsed.data.decision === "approved" ? new Date().toISOString() : null,
    })
    .eq("id", submission.enrollment_project_id);

  // Recalculate verified progress & certificate eligibility on server (no Phase 3 certificate issuance)
  const recalc = await recalculateVerifiedProgressAndEligibility(submission.enrollment_id);

  const student = submission.student as { full_name: string; email: string };
  const projTitle = (submission.project as { title: string }).title;

  const eventMap = {
    approved: "project_approved",
    revision_required: "revision_requested",
    rejected: "project_rejected",
  } as const;

  await createNotification({
    userId: submission.student_id,
    eventType: eventMap[parsed.data.decision],
    title: `Review Result: ${projTitle}`,
    message: `Your submission was marked ${parsed.data.decision.replace(/_/g, " ")} (${totalScore}/100).`,
    linkUrl: "/intern/submissions",
  });

  if (recalc?.eligibleForCompletion) {
    await createNotification({
      userId: submission.student_id,
      eventType: "certificate_eligibility_achieved",
      title: "Program Completion Eligibility Achieved!",
      message: "You have completed all required projects for your program.",
      linkUrl: "/intern/certificates",
    });
  }

  try {
    await sendTransactionalEmail({
      to: student.email,
      template: "project_feedback",
      subject: `Project Review: ${projTitle} (${parsed.data.decision.replace(/_/g, " ").toUpperCase()})`,
      idempotencyKey: `review:${review.id}`,
      html: buildBrandedEmailHtml(
        `Project Review — ${projTitle}`,
        `<p>Hi ${student.full_name},</p>
         <p>Your submission has been reviewed.</p>
         <p><strong>Decision:</strong> ${parsed.data.decision.replace(/_/g, " ")}<br/>
         <strong>Score:</strong> ${totalScore}/100</p>
         <p><strong>Reviewer Feedback:</strong> ${parsed.data.feedback}</p>`
      ),
    });
  } catch {
    // Non-blocking: email failure must not interrupt successful review
  }

  await writeAuditLog({
    actorId: ctx.userId,
    action: `submission.${parsed.data.decision}`,
    entityType: "submission",
    entityId: submission.id,
    updatedValues: {
      total_score: totalScore,
      override: parsed.data.override_passing_guard,
    },
    reason: parsed.data.override_reason,
  });

  return NextResponse.json({ review, progress: recalc });
}
