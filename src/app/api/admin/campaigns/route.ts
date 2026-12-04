import { NextResponse } from "next/server";
import { assertApiPermission, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { generateCampaignToken } from "@/lib/ids";

export async function POST(request: Request) {
  const auth = await assertApiPermission("programs.manage");
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await request.json();
  const token = generateCampaignToken();
  const admin = createAdminSupabaseClient();

  const { data: campaign, error } = await admin
    .from("recruitment_campaigns")
    .insert({
      campaign_name: body.campaign_name,
      campaign_token: token,
      program_id: body.program_id,
      available_domain_ids: Array.isArray(body.available_domain_ids) ? body.available_domain_ids : [],
      program_type: body.program_type || "project_training",
      description: body.description,
      eligibility_criteria: body.eligibility_criteria || "Open to eligible applicants.",
      opens_at: body.opens_at || new Date().toISOString(),
      closes_at: body.closes_at || new Date(Date.now() + 30 * 86400_000).toISOString(),
      program_start_date: body.program_start_date || null,
      start_mode: body.start_mode || "individual_activation",
      duration_days: Number(body.duration_days) || 30,
      max_seats: body.max_seats ? Number(body.max_seats) : null,
      program_fee_paise: Math.max(0, Math.round(Number(body.program_fee_inr || 0) * 100)),
      discount_type: body.discount_type || "none",
      discount_value: Number(body.discount_value || 0),
      requires_approval: body.requires_approval !== false,
      payment_deadline_days: Number(body.payment_deadline_days) || 5,
      status: body.status || "active",
      created_by: auth.ctx.userId,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: "campaign.created",
    entityType: "recruitment_campaign",
    entityId: campaign.id,
    updatedValues: { campaign_name: campaign.campaign_name, status: campaign.status },
  });

  return NextResponse.json({ campaign }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await assertApiPermission("programs.manage");
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { campaign_id, status } = await request.json();
  if (!campaign_id || !status) {
    return NextResponse.json({ error: "campaign_id and status required" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: updated, error } = await admin
    .from("recruitment_campaigns")
    .update({ status })
    .eq("id", campaign_id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: "campaign.status_changed",
    entityType: "recruitment_campaign",
    entityId: campaign_id,
    updatedValues: { status },
  });

  return NextResponse.json({ campaign: updated });
}
