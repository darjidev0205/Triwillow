import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  recordInternActivity,
  resolveInternWorkspaceContext,
} from "@/services/phase2-intern-workspace";

const MilestoneToggleSchema = z.object({
  milestoneId: z.string().uuid(),
  isCompleted: z.boolean(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = MilestoneToggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid milestone payload" }, { status: 400 });
  }

  const { projectId } = await context.params;
  const wsCtx = await resolveInternWorkspaceContext(ctx.userId);
  if (!wsCtx || !wsCtx.enrollment.id) {
    return NextResponse.json({ error: "No active enrollment" }, { status: 403 });
  }

  const admin = createAdminSupabaseClient();

  const { data: assignment } = await admin
    .from("enrollment_projects")
    .select("id, status")
    .eq("enrollment_id", wsCtx.enrollment.id)
    .eq("project_id", projectId)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  if (!assignment) {
    return NextResponse.json(
      { error: "Start this project before updating milestones." },
      { status: 400 }
    );
  }

  const { data: milestone } = await admin
    .from("project_milestones")
    .select("id, title")
    .eq("id", parsed.data.milestoneId)
    .eq("project_id", projectId)
    .maybeSingle();

  if (!milestone) {
    return NextResponse.json({ error: "Milestone not found" }, { status: 404 });
  }

  const nowIso = new Date().toISOString();

  await admin.from("intern_milestone_progress").upsert(
    {
      enrollment_project_id: assignment.id,
      milestone_id: milestone.id,
      student_id: ctx.userId,
      is_completed: parsed.data.isCompleted,
      completed_at: parsed.data.isCompleted ? nowIso : null,
    },
    { onConflict: "enrollment_project_id,milestone_id" }
  );

  // Recalculate personal learning progress ONLY (never verified program progress)
  const [{ count: totalMilestones }, { count: completedMilestones }] = await Promise.all([
    admin
      .from("project_milestones")
      .select("id", { count: "exact", head: true })
      .eq("project_id", projectId),
    admin
      .from("intern_milestone_progress")
      .select("id", { count: "exact", head: true })
      .eq("enrollment_project_id", assignment.id)
      .eq("is_completed", true),
  ]);

  const total = totalMilestones ?? 0;
  const done = completedMilestones ?? 0;
  const personalProgress = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;

  await admin
    .from("enrollment_projects")
    .update({
      personal_progress_percentage: personalProgress,
      last_activity_at: nowIso,
      status: assignment.status === "selected" ? "in_progress" : assignment.status,
    })
    .eq("id", assignment.id);

  if (parsed.data.isCompleted) {
    await recordInternActivity({
      userId: ctx.userId,
      authorizedInternId: wsCtx.authIntern?.id,
      eventType: "milestone_completed",
      metadata: {
        enrollment_id: wsCtx.enrollment.id,
        project_id: projectId,
        milestone_id: milestone.id,
        milestone_title: milestone.title,
        personal_progress_percentage: personalProgress,
      },
    });
  }

  return NextResponse.json({
    milestoneId: milestone.id,
    isCompleted: parsed.data.isCompleted,
    personalProgress,
  });
}
