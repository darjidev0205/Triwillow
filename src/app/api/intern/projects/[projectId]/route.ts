import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  getProjectWorkspaceForIntern,
  recordInternActivity,
  resolveInternWorkspaceContext,
} from "@/services/phase2-intern-workspace";

const ActionSchema = z.object({
  action: z.enum(["select", "start", "stop", "restart"]),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { projectId } = await context.params;
  const result = await getProjectWorkspaceForIntern(ctx.userId, projectId);

  if (result.status === "no_enrollment") {
    return NextResponse.json({ error: "No active enrollment" }, { status: 403 });
  }
  if (result.status === "forbidden_domain") {
    return NextResponse.json(
      { error: "Access denied. This project belongs to a different domain." },
      { status: 403 }
    );
  }
  if (result.status === "not_found") {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  return NextResponse.json(result);
}

export async function POST(
  req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const { projectId } = await context.params;
  const wsCtx = await resolveInternWorkspaceContext(ctx.userId);
  if (!wsCtx || !wsCtx.enrollment.id) {
    return NextResponse.json(
      { error: "Active enrollment is required to select or start a project." },
      { status: 403 }
    );
  }

  const admin = createAdminSupabaseClient();
  const { data: project } = await admin
    .from("projects")
    .select("id, domain_id, code, title, active_version_id, is_published, is_archived, is_mandatory_default")
    .eq("id", projectId)
    .is("deleted_at", null)
    .maybeSingle();

  if (!project || !project.is_published || project.is_archived) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  if (project.domain_id !== wsCtx.domain.id) {
    return NextResponse.json(
      { error: "Access denied. Project is outside your assigned domain." },
      { status: 403 }
    );
  }

  const { data: existing } = await admin
    .from("enrollment_projects")
    .select("*")
    .eq("enrollment_id", wsCtx.enrollment.id)
    .eq("project_id", project.id)
    .maybeSingle();

  const nowIso = new Date().toISOString();
  const action = parsed.data.action;

  // Never allow modifying verified or reviewed records via intern action
  if (
    existing &&
    ["submitted", "under_review", "approved", "rejected"].includes(existing.status)
  ) {
    return NextResponse.json(
      { error: "Reviewed or submitted project records cannot be modified." },
      { status: 409 }
    );
  }

  if (!existing) {
    if (action === "stop") {
      return NextResponse.json({ error: "Project is not started yet." }, { status: 400 });
    }
    const nextStatus = action === "select" ? "selected" : "in_progress";
    const { data: created, error: insErr } = await admin
      .from("enrollment_projects")
      .insert({
        enrollment_id: wsCtx.enrollment.id,
        student_id: ctx.userId,
        project_id: project.id,
        project_version_id: project.active_version_id,
        is_mandatory:
          Boolean(project.is_mandatory_default) ||
          wsCtx.requirements.mandatory_project_ids.includes(project.id),
        status: nextStatus,
        started_at: nextStatus === "in_progress" ? nowIso : null,
        last_activity_at: nowIso,
      })
      .select("*")
      .single();

    if (insErr) {
      return NextResponse.json({ error: insErr.message }, { status: 500 });
    }

    await recordInternActivity({
      userId: ctx.userId,
      authorizedInternId: wsCtx.authIntern?.id,
      eventType: nextStatus === "in_progress" ? "project_started" : "project_selected",
      metadata: {
        enrollment_id: wsCtx.enrollment.id,
        project_id: project.id,
        project_code: project.code,
        project_title: project.title,
      },
    });

    return NextResponse.json({ assignment: created }, { status: 201 });
  }

  let nextStatus = existing.status;
  let eventType = "project_resumed";
  const updates: Record<string, unknown> = { last_activity_at: nowIso };

  if (action === "start" || action === "restart") {
    nextStatus = "in_progress";
    updates.status = "in_progress";
    updates.stopped_at = null;
    if (!existing.started_at) updates.started_at = nowIso;
    eventType = existing.started_at ? "project_resumed" : "project_started";
  } else if (action === "stop") {
    nextStatus = "stopped";
    updates.status = "stopped";
    updates.stopped_at = nowIso;
    eventType = "project_stopped";
  } else if (action === "select" && existing.status === "not_started") {
    nextStatus = "selected";
    updates.status = "selected";
    eventType = "project_selected";
  }

  const { data: updated, error: updErr } = await admin
    .from("enrollment_projects")
    .update(updates)
    .eq("id", existing.id)
    .select("*")
    .single();

  if (updErr) {
    return NextResponse.json({ error: updErr.message }, { status: 500 });
  }

  await recordInternActivity({
    userId: ctx.userId,
    authorizedInternId: wsCtx.authIntern?.id,
    eventType,
    metadata: {
      enrollment_id: wsCtx.enrollment.id,
      project_id: project.id,
      project_code: project.code,
      project_title: project.title,
      status: nextStatus,
    },
  });

  return NextResponse.json({ assignment: updated });
}
