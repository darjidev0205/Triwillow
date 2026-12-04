import { NextResponse } from "next/server";
import { assertApiPermission, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function GET() {
  const auth = await assertApiPermission("enrollments.view");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminSupabaseClient();
  const [{ data: domains }, { data: rules }, { data: programs }] = await Promise.all([
    admin.from("domains").select("id, name, slug, accent_color").order("name"),
    admin
      .from("program_completion_rules")
      .select("*, domain:domains(name, slug)")
      .order("created_at", { ascending: true }),
    admin.from("programs").select("id, domain_id, title").order("title"),
  ]);

  return NextResponse.json({
    domains: domains ?? [],
    rules: rules ?? [],
    programs: programs ?? [],
  });
}

export async function PUT(request: Request) {
  const auth = await assertApiPermission("settings.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const domainId = String(body.domain_id ?? "");
  if (!domainId) {
    return NextResponse.json({ error: "domain_id is required." }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const payload = {
    domain_id: domainId,
    program_id: body.program_id ? String(body.program_id) : null,
    rule_name: String(body.rule_name || "Domain Completion Rule"),
    total_available_projects: Math.max(1, Number(body.total_available_projects || 10)),
    required_approved_projects: Math.max(1, Number(body.required_approved_projects || 4)),
    mandatory_project_ids: Array.isArray(body.mandatory_project_ids)
      ? body.mandatory_project_ids
      : [],
    min_project_passing_score: Math.min(
      100,
      Math.max(0, Number(body.min_project_passing_score ?? 70))
    ),
    min_overall_evaluation_score: Math.min(
      100,
      Math.max(0, Number(body.min_overall_evaluation_score ?? 70))
    ),
    min_duration_days: Math.max(0, Number(body.min_duration_days ?? 14)),
    final_assessment_required: Boolean(body.final_assessment_required),
    final_assessment_passing_score: Math.min(
      100,
      Math.max(0, Number(body.final_assessment_passing_score ?? 70))
    ),
    max_assessment_attempts: Math.min(
      20,
      Math.max(1, Number(body.max_assessment_attempts ?? 3))
    ),
    retake_cooldown_hours: Math.max(0, Number(body.retake_cooldown_hours ?? 12)),
    allow_early_assessment: Boolean(body.allow_early_assessment),
    final_admin_approval_required: Boolean(body.final_admin_approval_required ?? true),
    auto_completion_enabled: Boolean(body.auto_completion_enabled),
    grace_period_days: Math.max(0, Number(body.grace_period_days ?? 7)),
    credential_type:
      body.credential_type === "project_training"
        ? "project_training"
        : "supervised_internship",
    is_active: true,
    updated_by: auth.ctx.userId,
  };

  let saved;
  if (body.id) {
    const { data, error } = await admin
      .from("program_completion_rules")
      .update(payload)
      .eq("id", String(body.id))
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    saved = data;
  } else {
    const { data, error } = await admin
      .from("program_completion_rules")
      .insert(payload)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    saved = data;
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: "completion_rule.updated",
    entityType: "program_completion_rule",
    entityId: saved.id,
    updatedValues: payload,
  });

  return NextResponse.json({ rule: saved });
}
