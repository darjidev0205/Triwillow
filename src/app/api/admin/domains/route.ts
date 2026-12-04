import { NextResponse } from "next/server";
import { z } from "zod";
import { assertApiPermission, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";

const domainSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(120).optional(),
  tagline: z.string().trim().max(240).optional().or(z.literal("")),
  description: z.string().trim().min(10).max(2000),
  icon_name: z.string().trim().max(40).default("Code2"),
  accent_color: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/).default("#4285F4"),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("intermediate"),
  default_duration_days: z.coerce.number().int().min(7).max(365).default(30),
  required_projects_count: z.coerce.number().int().min(1).max(20).default(5),
  is_active: z.boolean().default(true),
  is_published: z.boolean().default(true),
  display_order: z.coerce.number().int().min(0).max(999).default(0),
});

export async function GET() {
  const auth = await assertApiPermission("domains.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminSupabaseClient();
  const { data: domains, error } = await admin
    .from("domains")
    .select("*")
    .is("deleted_at", null)
    .order("display_order", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: counts } = await admin
    .from("authorized_interns")
    .select("assigned_domain_id");

  const countMap: Record<string, number> = {};
  for (const row of counts ?? []) {
    if (row.assigned_domain_id) {
      countMap[row.assigned_domain_id] = (countMap[row.assigned_domain_id] ?? 0) + 1;
    }
  }

  return NextResponse.json({
    domains: (domains ?? []).map((d) => ({
      ...d,
      intern_count: countMap[d.id] ?? 0,
    })),
  });
}

export async function POST(request: Request) {
  const auth = await assertApiPermission("domains.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = domainSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid domain payload." },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  const slug = parsed.data.slug ? slugify(parsed.data.slug) : slugify(parsed.data.name);

  const { data: created, error } = await admin
    .from("domains")
    .insert({
      slug,
      name: parsed.data.name,
      tagline: parsed.data.tagline || null,
      description: parsed.data.description,
      icon_name: parsed.data.icon_name,
      accent_color: parsed.data.accent_color,
      difficulty: parsed.data.difficulty,
      default_duration_days: parsed.data.default_duration_days,
      required_projects_count: parsed.data.required_projects_count,
      is_active: parsed.data.is_active,
      is_published: parsed.data.is_published,
      display_order: parsed.data.display_order,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: "domain.created",
    entityType: "domain",
    entityId: created.id,
    updatedValues: { name: created.name, slug: created.slug },
  });

  return NextResponse.json({ domain: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await assertApiPermission("domains.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const { id, ...rest } = body;
  if (!id || typeof id !== "string") {
    return NextResponse.json({ error: "Domain id is required." }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: existing } = await admin.from("domains").select("*").eq("id", id).maybeSingle();
  if (!existing) return NextResponse.json({ error: "Domain not found." }, { status: 404 });

  const allowedUpdates: Record<string, unknown> = {};
  for (const key of [
    "name",
    "tagline",
    "description",
    "icon_name",
    "accent_color",
    "difficulty",
    "default_duration_days",
    "required_projects_count",
    "is_active",
    "is_published",
    "display_order",
  ]) {
    if (rest[key] !== undefined) allowedUpdates[key] = rest[key];
  }

  const { data: updated, error } = await admin
    .from("domains")
    .update(allowedUpdates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: "domain.updated",
    entityType: "domain",
    entityId: id,
    previousValues: { name: existing.name, is_active: existing.is_active },
    updatedValues: allowedUpdates,
  });

  return NextResponse.json({ domain: updated });
}
