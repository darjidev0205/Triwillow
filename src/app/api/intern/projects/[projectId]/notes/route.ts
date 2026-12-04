import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { resolveInternWorkspaceContext } from "@/services/phase2-intern-workspace";

const NotesSchema = z.object({
  content: z.string().max(20000),
});

export async function PUT(
  req: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = NotesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid notes payload" }, { status: 400 });
  }

  const { projectId } = await context.params;
  const wsCtx = await resolveInternWorkspaceContext(ctx.userId);
  if (!wsCtx || !wsCtx.enrollment.id) {
    return NextResponse.json({ error: "No active enrollment" }, { status: 403 });
  }

  const admin = createAdminSupabaseClient();
  const { data: assignment } = await admin
    .from("enrollment_projects")
    .select("id")
    .eq("enrollment_id", wsCtx.enrollment.id)
    .eq("project_id", projectId)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  if (!assignment) {
    return NextResponse.json(
      { error: "Start this project before saving personal notes." },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();

  const { error } = await admin.from("intern_project_notes").upsert(
    {
      enrollment_project_id: assignment.id,
      student_id: ctx.userId,
      content: parsed.data.content,
    },
    { onConflict: "enrollment_project_id,student_id" }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await admin
    .from("enrollment_projects")
    .update({ last_activity_at: nowIso })
    .eq("id", assignment.id);

  return NextResponse.json({ saved: true, updatedAt: nowIso });
}
