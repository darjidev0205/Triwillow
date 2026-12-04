import { NextResponse } from "next/server";
import { assertApiPermission, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { generateCertificatePdfBuffer } from "@/lib/certificate-pdf";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await assertApiPermission("certificates.view");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const url = new URL(request.url);
  const sampleId = url.searchParams.get("sample");
  const admin = createAdminSupabaseClient();

  if (sampleId) {
    const { data: tpl } = await admin
      .from("certificate_templates")
      .select("*")
      .eq("id", sampleId)
      .maybeSingle();

    if (!tpl) return NextResponse.json({ error: "Template not found." }, { status: 404 });

    const pdf = await generateCertificatePdfBuffer({
      verification_id: "SAMPLE-VERIFY-0000",
      certificate_reference: "TRW-CERT-2026-000000",
      student_full_name: "Sample Candidate Name",
      intern_id: "TW-2026-SAMPLE",
      domain_name: "Full Stack Web Development",
      program_name: "Triwiilow Internship Program",
      duration_label: "45 Days",
      credential_type: tpl.credential_type,
      heading_text: tpl.heading_text,
      body_wording: tpl.body_wording,
      official_start_date: "2026-01-01",
      scheduled_end_date: "2026-02-15",
      actual_completion_date: "2026-02-14",
      issue_date: "2026-02-15",
      signatory_name: tpl.signatory_name || "Dev",
      signatory_title: tpl.signatory_title || "Head — Triwiilow",
      status: "issued",
      isSample: true,
    });

    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="Triwiilow-Sample-Certificate.pdf"',
      },
    });
  }

  const [{ data: templates }, { data: versions }] = await Promise.all([
    admin.from("certificate_templates").select("*").order("created_at", { ascending: false }),
    admin
      .from("certificate_template_versions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  return NextResponse.json({ templates: templates ?? [], versions: versions ?? [] });
}

export async function POST(request: Request) {
  const auth = await assertApiPermission("certificates.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const admin = createAdminSupabaseClient();

  const payload = {
    template_name: String(body.template_name || "Triwiilow Certificate Template"),
    credential_type:
      body.credential_type === "project_training"
        ? "project_training"
        : "supervised_internship",
    heading_text: String(
      body.heading_text ||
        (body.credential_type === "project_training"
          ? "CERTIFICATE OF PROJECT-BASED TRAINING COMPLETION"
          : "CERTIFICATE OF INTERNSHIP COMPLETION")
    ),
    body_wording: String(
      body.body_wording ||
        "has successfully completed the {program_name} in {domain_name} at Triwiilow, having fulfilled the applicable project, evaluation and program requirements."
    ),
    signatory_name: String(body.signatory_name || "Dev"),
    signatory_title: String(body.signatory_title || "Head — Triwiilow"),
    issuance_mode: body.issuance_mode === "automatic" ? "automatic" : "manual",
    require_signature_asset: Boolean(body.require_signature_asset),
    seal_enabled: Boolean(body.seal_enabled ?? true),
    status: body.status === "published" ? "published" : body.status === "archived" ? "archived" : "draft",
    is_active: body.status === "published",
    version: String(body.version || "v1.0"),
    ...(body.status === "published"
      ? { approved_at: new Date().toISOString(), approved_by: auth.ctx.userId }
      : {}),
  };

  let saved;
  if (body.id) {
    const { data, error } = await admin
      .from("certificate_templates")
      .update(payload)
      .eq("id", String(body.id))
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    saved = data;
  } else {
    const { data, error } = await admin
      .from("certificate_templates")
      .insert(payload)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    saved = data;
  }

  if (saved?.id) {
    const { count } = await admin
      .from("certificate_template_versions")
      .select("id", { count: "exact", head: true })
      .eq("template_id", saved.id);

    await admin.from("certificate_template_versions").insert({
      template_id: saved.id,
      version_number: (count ?? 0) + 1,
      snapshot: saved,
      created_by: auth.ctx.userId,
    });

    await writeAuditLog({
      actorId: auth.ctx.userId,
      action: "certificate_template.saved",
      entityType: "certificate_template",
      entityId: saved.id,
      updatedValues: { status: saved.status, issuance_mode: saved.issuance_mode },
    });
  }

  return NextResponse.json({ template: saved });
}
