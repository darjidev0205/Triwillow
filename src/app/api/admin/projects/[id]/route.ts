import { NextResponse } from "next/server";
import { getAuthenticatedContext, hasPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!hasPermission(ctx, "projects.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();

  const allowedUpdates: Record<string, unknown> = { admin_modified: true };
  const fields = [
    "domain_id",
    "code",
    "title",
    "short_description",
    "overview",
    "difficulty",
    "estimated_hours",
    "tech_stack",
    "skills_developed",
    "is_mandatory_default",
    "is_featured",
    "is_recommended",
    "is_published",
    "is_archived",
    "display_order",
  ];
  for (const f of fields) {
    if (f in body) allowedUpdates[f] = body[f];
  }
  if (body.is_published === true) {
    allowedUpdates.published_at = new Date().toISOString();
    allowedUpdates.is_archived = false;
  }

  const { data: updated, error } = await admin
    .from("projects")
    .update(allowedUpdates)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !updated) {
    return NextResponse.json({ error: error?.message || "Update failed" }, { status: 400 });
  }

  if (Array.isArray(body.milestones)) {
    await admin.from("project_milestones").delete().eq("project_id", id);
    if (body.milestones.length > 0) {
      await admin.from("project_milestones").insert(
        body.milestones.map(
          (
            m: { title: string; description?: string; phase_label?: string; estimated_hours?: number },
            idx: number
          ) => ({
            project_id: id,
            project_version_id: updated.active_version_id,
            title: m.title,
            description: m.description ?? "",
            phase_label: m.phase_label ?? "Development",
            estimated_hours: m.estimated_hours ?? 2,
            display_order: idx + 1,
          })
        )
      );
    }
  }

  if (Array.isArray(body.resources)) {
    await admin.from("project_resources").delete().eq("project_id", id);
    if (body.resources.length > 0) {
      await admin.from("project_resources").insert(
        body.resources.map(
          (
            r: { title: string; url: string; category?: string; description?: string; is_free?: boolean },
            idx: number
          ) => ({
            project_id: id,
            project_version_id: updated.active_version_id,
            title: r.title,
            url: r.url,
            category: r.category ?? "official_docs",
            description: r.description ?? "",
            is_free: r.is_free ?? true,
            display_order: idx + 1,
          })
        )
      );
    }
  }

  await admin.from("audit_logs").insert({
    actor_id: ctx.userId,
    action: "project.updated",
    entity_type: "project",
    entity_id: id,
    metadata: { keys: Object.keys(body) },
  });

  return NextResponse.json({ project: updated });
}

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!hasPermission(ctx, "projects.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const admin = createAdminSupabaseClient();
  const { data: src } = await admin.from("projects").select("*").eq("id", id).maybeSingle();
  if (!src) return NextResponse.json({ error: "Source project not found" }, { status: 404 });

  const suffix = Math.floor(100 + Math.random() * 900);
  const newCode = `${src.code}-COPY-${suffix}`;
  const newTitle = `${src.title} (Copy)`;
  const { data: dup, error } = await admin
    .from("projects")
    .insert({
      domain_id: src.domain_id,
      code: newCode,
      slug: slugify(`${newCode}-${newTitle}`),
      title: newTitle,
      short_description: src.short_description,
      overview: src.overview,
      difficulty: src.difficulty,
      estimated_hours: src.estimated_hours,
      tech_stack: src.tech_stack,
      skills_developed: src.skills_developed,
      is_mandatory_default: src.is_mandatory_default,
      is_featured: false,
      is_recommended: src.is_recommended,
      is_published: false,
      is_archived: false,
      display_order: src.display_order + 1,
      admin_modified: true,
    })
    .select("*")
    .single();

  if (error || !dup) {
    return NextResponse.json({ error: error?.message || "Duplicate failed" }, { status: 500 });
  }

  return NextResponse.json({ project: dup }, { status: 201 });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!hasPermission(ctx, "projects.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const admin = createAdminSupabaseClient();

  // Never permanently delete projects with historical enrollments/activity: archive instead
  const { error } = await admin
    .from("projects")
    .update({ is_archived: true, is_published: false, admin_modified: true })
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await admin.from("audit_logs").insert({
    actor_id: ctx.userId,
    action: "project.archived",
    entity_type: "project",
    entity_id: id,
  });

  return NextResponse.json({ archived: true });
}
