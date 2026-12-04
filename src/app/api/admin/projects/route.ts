import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext, hasPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";

const ProjectPayloadSchema = z.object({
  domain_id: z.string().uuid(),
  code: z.string().min(2).max(32),
  title: z.string().min(3).max(200),
  short_description: z.string().max(400).optional().default(""),
  overview: z.string().min(10),
  problem_statement: z.string().min(10),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  estimated_hours: z.number().int().min(1).max(500),
  tech_stack: z.array(z.string()).default([]),
  skills_developed: z.array(z.string()).default([]),
  learning_objectives: z.array(z.string()).default([]),
  required_features: z.array(z.string()).default([]),
  advanced_challenges: z.array(z.string()).default([]),
  expected_deliverables: z.array(z.string()).default([]),
  is_mandatory_default: z.boolean().default(false),
  is_featured: z.boolean().default(false),
  is_recommended: z.boolean().default(false),
  is_published: z.boolean().default(false),
  display_order: z.number().int().min(0).default(100),
  milestones: z
    .array(
      z.object({
        title: z.string().min(1),
        description: z.string().default(""),
        phase_label: z.string().default("Development"),
        estimated_hours: z.number().min(0.5).default(2),
      })
    )
    .default([]),
  resources: z
    .array(
      z.object({
        title: z.string().min(1),
        url: z.string().url(),
        category: z.string().default("official_docs"),
        description: z.string().default(""),
        is_free: z.boolean().default(true),
      })
    )
    .default([]),
  rubrics: z
    .array(
      z.object({
        criterion: z.string().min(1),
        description: z.string().default(""),
        max_points: z.number().int().min(1).default(25),
        weight_percentage: z.number().int().min(1).max(100).default(25),
      })
    )
    .default([]),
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

  let query = admin
    .from("projects")
    .select("*, domain:domains(id, name, slug, accent_color)")
    .is("deleted_at", null)
    .order("display_order", { ascending: true });

  if (domainId) query = query.eq("domain_id", domainId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ projects: data ?? [] });
}

export async function POST(req: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!hasPermission(ctx, "projects.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = ProjectPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const p = parsed.data;
  const admin = createAdminSupabaseClient();
  const slug = slugify(`${p.code}-${p.title}`);

  const { data: created, error: projErr } = await admin
    .from("projects")
    .insert({
      domain_id: p.domain_id,
      code: p.code.trim().toUpperCase(),
      slug,
      title: p.title.trim(),
      short_description: p.short_description || p.overview.slice(0, 180),
      overview: p.overview,
      difficulty: p.difficulty,
      estimated_hours: p.estimated_hours,
      tech_stack: p.tech_stack,
      skills_developed: p.skills_developed,
      is_mandatory_default: p.is_mandatory_default,
      is_featured: p.is_featured,
      is_recommended: p.is_recommended,
      is_published: p.is_published,
      is_archived: false,
      published_at: p.is_published ? new Date().toISOString() : null,
      display_order: p.display_order,
      admin_modified: true,
    })
    .select("*")
    .single();

  if (projErr || !created) {
    return NextResponse.json(
      { error: projErr?.message || "Failed to create project" },
      { status: 400 }
    );
  }

  const { data: version } = await admin
    .from("project_versions")
    .insert({
      project_id: created.id,
      version_number: 1,
      learning_objectives: p.learning_objectives,
      problem_statement: p.problem_statement,
      required_features: p.required_features,
      step_by_step_requirements: p.milestones.map((m) => m.title),
      advanced_challenges: p.advanced_challenges,
      learning_resources: p.resources.map((r) => ({
        title: r.title,
        url: r.url,
        type: r.category,
      })),
      expected_deliverables: p.expected_deliverables,
      created_by: ctx.userId,
    })
    .select("id")
    .single();

  if (version) {
    await admin
      .from("projects")
      .update({ active_version_id: version.id })
      .eq("id", created.id);
  }

  if (p.milestones.length > 0) {
    await admin.from("project_milestones").insert(
      p.milestones.map((m, idx) => ({
        project_id: created.id,
        project_version_id: version?.id ?? null,
        title: m.title,
        description: m.description,
        phase_label: m.phase_label,
        estimated_hours: m.estimated_hours,
        display_order: idx + 1,
      }))
    );
  }

  const reqRows = [
    ...p.required_features.map((f, idx) => ({
      project_id: created.id,
      project_version_id: version?.id ?? null,
      requirement_type: "mandatory",
      title: f,
      display_order: idx + 1,
    })),
    ...p.advanced_challenges.map((c, idx) => ({
      project_id: created.id,
      project_version_id: version?.id ?? null,
      requirement_type: "optional",
      title: c,
      display_order: idx + 1,
    })),
  ];
  if (reqRows.length > 0) {
    await admin.from("project_requirements").insert(reqRows);
  }

  if (p.resources.length > 0) {
    await admin.from("project_resources").insert(
      p.resources.map((r, idx) => ({
        project_id: created.id,
        project_version_id: version?.id ?? null,
        title: r.title,
        url: r.url,
        category: r.category,
        description: r.description,
        is_free: r.is_free,
        display_order: idx + 1,
      }))
    );
  }

  if (p.expected_deliverables.length > 0) {
    await admin.from("project_deliverables").insert(
      p.expected_deliverables.map((d, idx) => ({
        project_id: created.id,
        project_version_id: version?.id ?? null,
        title: d,
        deliverable_type: "documentation",
        is_required: true,
        display_order: idx + 1,
      }))
    );
  }

  if (p.rubrics.length > 0) {
    await admin.from("project_rubrics").insert(
      p.rubrics.map((r, idx) => ({
        project_id: created.id,
        project_version_id: version?.id ?? null,
        criterion: r.criterion,
        description: r.description,
        max_points: r.max_points,
        weight_percentage: r.weight_percentage,
        display_order: idx + 1,
      }))
    );
  }

  await admin.from("audit_logs").insert({
    actor_id: ctx.userId,
    action: "project.created",
    entity_type: "project",
    entity_id: created.id,
    metadata: { code: created.code, title: created.title },
  });

  return NextResponse.json({ project: created }, { status: 201 });
}
