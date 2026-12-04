import { NextResponse } from "next/server";
import { assertApiPermission, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { generateSecureToken, hashToken } from "@/lib/ids";
import { computeCampaignFeePaise } from "@/validators/campaign";
import { provisionInternAccountIdempotent } from "@/services/intern-provisioning";
import { buildBrandedEmailHtml, sendTransactionalEmail } from "@/emails/send-email";
import { brandConfig } from "@/config/brand";

export async function GET(request: Request) {
  const auth = await assertApiPermission("applications.view");
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format");
  const admin = createAdminSupabaseClient();

  const { data } = await admin
    .from("applications")
    .select("*, domain:domains(name), campaign:recruitment_campaigns(campaign_name), program:programs(title)")
    .order("created_at", { ascending: false });

  if (format === "csv") {
    const header = [
      "Reference ID",
      "Applicant Name",
      "Email",
      "Phone",
      "Campaign",
      "Domain",
      "Status",
      "Payment Status",
      "Submitted At",
    ].join(",");

    const escape = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = (data ?? []).map((a) =>
      [
        a.reference_id || a.id,
        a.applicant_name,
        a.applicant_email,
        a.applicant_phone,
        (a.campaign as { campaign_name?: string } | null)?.campaign_name,
        (a.domain as { name?: string } | null)?.name,
        a.status,
        a.payment_status,
        a.submitted_at || a.created_at,
      ]
        .map(escape)
        .join(",")
    );

    return new NextResponse([header, ...rows].join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="applications.csv"',
      },
    });
  }

  return NextResponse.json({ applications: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await assertApiPermission("applications.manage");
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await request.json();
  const { application_id, action, reviewer_notes, custom_fee_inr, waiver_reason } = body;

  if (!application_id || !action) {
    return NextResponse.json({ error: "application_id and action are required" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: app } = await admin
    .from("applications")
    .select("*, campaign:recruitment_campaigns(*), program:programs(title)")
    .eq("id", application_id)
    .maybeSingle();

  if (!app) return NextResponse.json({ error: "Application not found" }, { status: 404 });

  const applicantEmail = (app.applicant_email || "").toLowerCase();
  const applicantName = app.applicant_name || "Applicant";

  if (["shortlisted", "under_review", "waitlisted", "rejected", "approved"].includes(action)) {
    const campaign = app.campaign as {
      program_fee_paise: number;
      discount_type: string;
      discount_value: number;
    } | null;

    const computedFee =
      custom_fee_inr !== undefined && custom_fee_inr !== ""
        ? Math.max(0, Math.round(Number(custom_fee_inr) * 100))
        : campaign
          ? computeCampaignFeePaise(campaign)
          : app.approved_fee_paise ?? 0;

    await admin
      .from("applications")
      .update({
        status: action,
        reviewer_id: auth.ctx.userId,
        reviewer_notes: reviewer_notes || app.reviewer_notes,
        reviewed_at: new Date().toISOString(),
        approved_fee_paise: action === "approved" ? computedFee : app.approved_fee_paise,
      })
      .eq("id", app.id);

    await admin.from("application_status_history").insert({
      application_id: app.id,
      previous_status: app.status,
      new_status: action,
      changed_by: auth.ctx.userId,
      notes: reviewer_notes || null,
    });

    await writeAuditLog({
      actorId: auth.ctx.userId,
      action: `application.${action}`,
      entityType: "application",
      entityId: app.id,
      previousValues: { status: app.status },
      updatedValues: { status: action, approved_fee_paise: computedFee },
      reason: reviewer_notes,
    });

    if (action === "rejected" && applicantEmail) {
      await sendTransactionalEmail({
        to: applicantEmail,
        template: "application_rejected",
        subject: `Application Update (${app.reference_id || app.id})`,
        idempotencyKey: `app_reject:${app.id}`,
        html: buildBrandedEmailHtml(
          "Application Decision Update",
          `<p>Hi ${applicantName},</p>
           <p>Thank you for applying. Your application (${app.reference_id || app.id}) was not selected in this cycle.</p>`
        ),
      });
    }

    return NextResponse.json({ ok: true, status: action });
  }

  if (action === "send_payment_invite") {
    if (!["approved", "payment_pending"].includes(app.status)) {
      return NextResponse.json(
        { error: "Only approved applications can receive payment invitations." },
        { status: 400 }
      );
    }

    const campaign = app.campaign as {
      payment_deadline_days?: number;
      program_fee_paise: number;
      discount_type: string;
      discount_value: number;
    } | null;

    const amountPaise =
      app.approved_fee_paise ??
      (campaign ? computeCampaignFeePaise(campaign) : 0);

    const rawToken = generateSecureToken(24);
    const expiresDays = campaign?.payment_deadline_days ?? 5;
    const expiresAt = new Date(Date.now() + expiresDays * 86400_000).toISOString();

    await admin.from("payment_invitations").insert({
      application_id: app.id,
      token_hash: hashToken(rawToken),
      amount_paise: amountPaise,
      currency: "INR",
      status: "pending",
      expires_at: expiresAt,
      created_by: auth.ctx.userId,
    });

    await admin
      .from("applications")
      .update({ status: "payment_pending", payment_status: "pending" })
      .eq("id", app.id);

    await admin.from("application_status_history").insert({
      application_id: app.id,
      previous_status: app.status,
      new_status: "payment_pending",
      changed_by: auth.ctx.userId,
      notes: `Payment invitation issued (₹${(amountPaise / 100).toFixed(0)})`,
    });

    const payBase = brandConfig.urls.apply.replace(/\/$/, "");
    const paymentUrl = `${payBase}/pay/${rawToken}`;

    if (applicantEmail) {
      await sendTransactionalEmail({
        to: applicantEmail,
        template: "application_approved",
        subject: `Application Approved — Complete Payment (${app.reference_id || app.id})`,
        html: buildBrandedEmailHtml(
          "Your Application Has Been Approved",
          `<p>Congratulations ${applicantName}!</p>
           <p>Your application (<strong>${app.reference_id || app.id}</strong>) has been approved.</p>
           <p><strong>Program Fee:</strong> ₹${(amountPaise / 100).toLocaleString("en-IN")}</p>
           <p><a href="${paymentUrl}" style="display:inline-block;padding:12px 20px;background:#EA4335;color:#fff;text-decoration:none;border-radius:8px;font-weight:700;">Complete Payment →</a></p>
           <p style="font-size:12px;color:#666666;">This unique payment invitation expires in ${expiresDays} days.</p>`
        ),
      });
    }

    await writeAuditLog({
      actorId: auth.ctx.userId,
      action: "payment.invitation_sent",
      entityType: "application",
      entityId: app.id,
      updatedValues: { amount_paise: amountPaise },
    });

    return NextResponse.json({ ok: true, paymentUrl });
  }

  if (action === "approve_fee_waiver") {
    if (!waiver_reason || waiver_reason.trim().length < 5) {
      return NextResponse.json({ error: "Provide a documented fee waiver reason." }, { status: 400 });
    }

    await admin.from("fee_waivers").upsert(
      {
        application_id: app.id,
        waiver_type: app.approved_fee_paise === 0 ? "zero_fee_campaign" : "admin_approved",
        reason: waiver_reason.trim(),
        approved_by: auth.ctx.userId,
      },
      { onConflict: "application_id" }
    );

    await admin
      .from("applications")
      .update({ status: "payment_verified", payment_status: "waived", approved_fee_paise: 0 })
      .eq("id", app.id);

    const provisioned = await provisionInternAccountIdempotent({
      applicationId: app.id,
      actorId: auth.ctx.userId,
      paymentDate: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, internId: provisioned.internId });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
