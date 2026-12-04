import { NextResponse } from "next/server";
import { createNotification, getAuthenticatedContext, hasPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ submissionId: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!hasPermission(ctx, "reviews.perform") && !hasPermission(ctx, "reviews.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { submissionId } = await context.params;
  const body = await req.json().catch(() => null);
  const action = body?.action;
  const admin = createAdminSupabaseClient();

  const { data: sub } = await admin
    .from("submissions")
    .select("id, student_id, enrollment_project_id, project:projects(title)")
    .eq("id", submissionId)
    .maybeSingle();

  if (!sub) return NextResponse.json({ error: "Submission not found" }, { status: 404 });

  if (action === "start_review") {
    await admin.from("submissions").update({ status: "under_review" }).eq("id", submissionId);
    await admin
      .from("enrollment_projects")
      .update({ status: "under_review" })
      .eq("id", sub.enrollment_project_id);

    const projTitle = (Array.isArray(sub.project) ? sub.project[0] : sub.project)?.title || "Project";
    await createNotification({
      userId: sub.student_id,
      eventType: "evaluation_started",
      title: `Evaluation Started: ${projTitle}`,
      message: "A reviewer has started evaluating your project submission.",
      linkUrl: "/intern/submissions",
    });

    return NextResponse.json({ status: "under_review" });
  }

  if (action === "assign_reviewer" && body?.reviewerId) {
    await admin.from("reviewer_assignments").upsert(
      {
        submission_id: submissionId,
        reviewer_id: body.reviewerId,
        assigned_by: ctx.userId,
        is_active: true,
      },
      { onConflict: "submission_id,reviewer_id" }
    );
    return NextResponse.json({ assigned: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
