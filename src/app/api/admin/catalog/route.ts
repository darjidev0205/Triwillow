import { NextResponse } from "next/server";
import { assertApiPermission, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { sanitizePlainHtml, slugify } from "@/lib/utils";

const RESOURCE_PERMISSIONS: Record<string, string> = {
  domains: "domains.manage",
  programs: "programs.manage",
  projects: "projects.manage",
  services: "services.manage",
  portfolio_projects: "portfolio.manage",
  announcements: "announcements.manage",
  faqs: "content.manage",
  blog_posts: "content.manage",
  website_content: "content.manage",
  site_settings: "settings.manage",
};

export async function POST(request: Request) {
  const { resource, data } = await request.json();
  const perm = RESOURCE_PERMISSIONS[resource];
  if (!perm) return NextResponse.json({ error: "Invalid resource" }, { status: 400 });

  const auth = await assertApiPermission(perm);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const admin = createAdminSupabaseClient();
  const payload = { ...data };
  if (payload.title && !payload.slug && ["services", "portfolio_projects", "blog_posts", "programs", "projects"].includes(resource)) {
    payload.slug = slugify(payload.title);
  }
  if (payload.name && !payload.slug && resource === "domains") {
    payload.slug = slugify(payload.name);
  }
  if (typeof payload.content === "string") {
    payload.content = sanitizePlainHtml(payload.content);
  }

  const { data: inserted, error } = await admin.from(resource).insert(payload).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: `${resource}.created`,
    entityType: resource,
    entityId: inserted.id ?? inserted.key,
    updatedValues: payload,
  });

  return NextResponse.json({ record: inserted }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { resource, id, key, data } = await request.json();
  const perm = RESOURCE_PERMISSIONS[resource];
  if (!perm) return NextResponse.json({ error: "Invalid resource" }, { status: 400 });

  const auth = await assertApiPermission(perm);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const admin = createAdminSupabaseClient();
  const payload = { ...data };
  if (typeof payload.content === "string") {
    payload.content = sanitizePlainHtml(payload.content);
  }

  const query = resource === "site_settings"
    ? admin.from("site_settings").upsert({ key, value: payload.value, description: payload.description, updated_by: auth.ctx.userId }).select("*").single()
    : admin.from(resource).update(payload).eq("id", id).select("*").single();

  const { data: updated, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: `${resource}.updated`,
    entityType: resource,
    entityId: id ?? key,
    updatedValues: payload,
  });

  return NextResponse.json({ record: updated });
}

export async function DELETE(request: Request) {
  const { resource, id } = await request.json();
  const perm = RESOURCE_PERMISSIONS[resource];
  if (!perm || !id) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const auth = await assertApiPermission(perm);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const admin = createAdminSupabaseClient();
  const hasSoftDelete = ["domains", "programs", "projects", "services"].includes(resource);

  const { error } = hasSoftDelete
    ? await admin.from(resource).update({ deleted_at: new Date().toISOString(), is_published: false }).eq("id", id)
    : await admin.from(resource).delete().eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: `${resource}.deleted`,
    entityType: resource,
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
