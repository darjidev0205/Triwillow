import { NextResponse } from "next/server";
import { assertApiPermission, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";

export async function POST(request: Request) {
  const auth = await assertApiPermission("roles.manage");
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { name, description, permission_ids } = await request.json();
  if (!name || typeof name !== "string") {
    return NextResponse.json({ error: "Role name is required" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const slug = slugify(name).replace(/-/g, "_");

  const { data: role, error } = await admin
    .from("roles")
    .insert({ slug, name: name.trim(), description: description || null, is_system: false })
    .select("*")
    .single();

  if (error || !role) {
    return NextResponse.json({ error: error?.message || "Could not create role." }, { status: 400 });
  }

  if (Array.isArray(permission_ids) && permission_ids.length > 0) {
    await admin.from("role_permissions").insert(
      permission_ids.map((pid: string) => ({ role_id: role.id, permission_id: pid }))
    );
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: "role.created",
    entityType: "role",
    entityId: role.id,
    updatedValues: { name, permission_ids },
  });

  return NextResponse.json({ role }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await assertApiPermission("roles.manage");
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { role_id, permission_ids } = await request.json();
  if (!role_id || !Array.isArray(permission_ids)) {
    return NextResponse.json({ error: "role_id and permission_ids required" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  await admin.from("role_permissions").delete().eq("role_id", role_id);
  if (permission_ids.length > 0) {
    await admin.from("role_permissions").insert(
      permission_ids.map((pid: string) => ({ role_id, permission_id: pid }))
    );
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: "role.permissions_updated",
    entityType: "role",
    entityId: role_id,
    updatedValues: { permission_ids },
  });

  return NextResponse.json({ ok: true });
}
