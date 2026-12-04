import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext, hasPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const ResourceSchema = z.object({
  domain_id: z.string().uuid(),
  title: z.string().min(2).max(200),
  url: z.string().url(),
  category: z.enum([
    "official_docs",
    "tutorial",
    "tool",
    "dataset",
    "design_reference",
    "template",
    "guide",
    "practice",
  ]),
  description: z.string().max(500).default(""),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
  is_free: z.boolean().default(true),
  is_published: z.boolean().default(true),
});

export async function GET(req: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!hasPermission(ctx, "projects.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const domainId = searchParams.get("domainId");
  const admin = createAdminSupabaseClient();

  let q = admin
    .from("learning_resources")
    .select("*")
    .order("display_order", { ascending: true });
  if (domainId) q = q.eq("domain_id", domainId);

  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ resources: data ?? [] });
}

export async function POST(req: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!hasPermission(ctx, "projects.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = ResourceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid resource payload" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("learning_resources")
    .insert({
      ...parsed.data,
      created_by: ctx.userId,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ resource: data }, { status: 201 });
}

export async function DELETE(req: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!hasPermission(ctx, "projects.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing resource id" }, { status: 400 });

  const admin = createAdminSupabaseClient();
  const { error } = await admin.from("learning_resources").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ deleted: true });
}
