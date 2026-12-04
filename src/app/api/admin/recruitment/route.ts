import { NextResponse } from "next/server";
import { assertApiPermission, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function GET() {
  const auth = await assertApiPermission("enquiries.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminSupabaseClient();
  const [
    { data: campaigns },
    { data: domains },
    { data: apps },
    { data: authInterns },
    { data: completions },
    { data: certs },
  ] = await Promise.all([
    admin.from("recruitment_campaigns").select("*").order("created_at", { ascending: false }),
    admin.from("domains").select("id, name, slug").order("name"),
    admin.from("applications").select("id, campaign_id, domain_id, status, payment_status"),
    admin.from("authorized_interns").select("id, authorization_status, activated_at"),
    admin.from("program_completions").select("id"),
    admin.from("certificates").select("id, status").in("status", ["issued", "reissued"]),
  ]);

  const appList = apps ?? [];
  const funnel = {
    applications: appList.length,
    shortlisted: appList.filter((a) =>
      ["shortlisted", "approved", "payment_pending", "payment_verified", "intern_account_created"].includes(a.status)
    ).length,
    approved: appList.filter((a) =>
      ["approved", "payment_pending", "payment_verified", "intern_account_created"].includes(a.status)
    ).length,
    paid: appList.filter((a) => ["paid", "waived"].includes(a.payment_status)).length,
    provisioned: (authInterns ?? []).length,
    activated: (authInterns ?? []).filter((i) => Boolean(i.activated_at)).length,
    completed: (completions ?? []).length,
    certificatesIssued: (certs ?? []).length,
  };

  return NextResponse.json({
    campaigns: campaigns ?? [],
    domains: domains ?? [],
    funnel,
  });
}

export async function POST(request: Request) {
  const auth = await assertApiPermission("enquiries.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const name = String(body.name ?? "").trim();
  if (!name) {
    return NextResponse.json({ error: "Campaign name is required." }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const slug =
    String(body.slug || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
    "-" +
    Date.now().toString(36);

  const payload = {
    name,
    program_title: String(body.program_title || name),
    program_type:
      body.program_type === "project_training" ? "project_training" : "supervised_internship",
    available_domain_ids: Array.isArray(body.available_domain_ids) ? body.available_domain_ids : [],
    google_form_url: body.google_form_url ? String(body.google_form_url) : null,
    google_sheet_id: body.google_sheet_id ? String(body.google_sheet_id) : null,
    application_open_at: body.application_open_at || null,
    application_close_at: body.application_close_at || null,
    available_seats: body.available_seats ? Number(body.available_seats) : null,
    duration_days: Math.max(7, Number(body.duration_days || 30)),
    batch_name: body.batch_name ? String(body.batch_name) : "Cohort 2026",
    official_start_date: body.official_start_date || null,
    fee_paise: Math.max(0, Number(body.fee_paise || 0)),
    discount_paise: Math.max(0, Number(body.discount_paise || 0)),
    payment_required: Boolean(body.payment_required),
    payment_deadline_days: Math.max(1, Number(body.payment_deadline_days || 7)),
    refund_policy: String(
      body.refund_policy || "Standard Triwiilow refund policy applies prior to portal activation."
    ),
    auto_provision_after_payment: Boolean(body.auto_provision_after_payment ?? true),
    status: ["draft", "active", "paused", "closed", "archived"].includes(body.status)
      ? body.status
      : "active",
  };

  let saved;
  if (body.id) {
    const { data, error } = await admin
      .from("recruitment_campaigns")
      .update(payload)
      .eq("id", String(body.id))
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    saved = data;
  } else {
    const { data, error } = await admin
      .from("recruitment_campaigns")
      .insert({ ...payload, slug })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    saved = data;
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: "campaign.saved",
    entityType: "recruitment_campaign",
    entityId: saved.id,
    updatedValues: { name: saved.name, status: saved.status },
  });

  return NextResponse.json({ campaign: saved });
}
