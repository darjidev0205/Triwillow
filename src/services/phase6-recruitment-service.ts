import "server-only";
import crypto from "crypto";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { writeAuditLog } from "@/lib/auth/session";
import { buildBrandedEmailHtml, sendTransactionalEmail } from "@/emails/send-email";
import { createRazorpayPaymentLink, isPaymentsEnabled } from "@/services/razorpay";
import {
  createAuthorizedIntern,
  sendAuthorizedInternInvite,
} from "@/services/authorized-intern-service";
import { getOrSnapshotEnrollmentRequirements } from "@/services/phase4-completion-service";

export async function transitionApplicationStatus(params: {
  applicationId: string;
  newStatus: string;
  actorId: string | null;
  reason?: string;
  updates?: Record<string, unknown>;
}) {
  const admin = createAdminSupabaseClient();
  const { data: app } = await admin
    .from("applications")
    .select("id, status")
    .eq("id", params.applicationId)
    .maybeSingle();

  if (!app) throw new Error("Application not found.");

  const { data: updated, error } = await admin
    .from("applications")
    .update({
      status: params.newStatus,
      ...(params.updates || {}),
    })
    .eq("id", params.applicationId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  await Promise.all([
    admin.from("application_status_history").insert({
      application_id: params.applicationId,
      previous_status: app.status,
      new_status: params.newStatus,
      changed_by: params.actorId,
      reason: params.reason || null,
    }),
    writeAuditLog({
      actorId: params.actorId,
      action: `application.${params.newStatus}`,
      entityType: "application",
      entityId: params.applicationId,
      previousValues: { status: app.status },
      updatedValues: { status: params.newStatus, ...(params.updates || {}) },
      reason: params.reason ?? null,
    }),
  ]);

  return updated;
}

export async function sendPaymentInvitationForApplication(params: {
  applicationId: string;
  actorId: string;
  paymentMode?: "razorpay" | "manual_upi" | "manual_bank" | "fee_waiver" | "free";
  overrideFeePaise?: number;
}) {
  const admin = createAdminSupabaseClient();
  const { data: app } = await admin
    .from("applications")
    .select("*, campaign:recruitment_campaigns(*), domain:domains(id, name)")
    .eq("id", params.applicationId)
    .maybeSingle();

  if (!app) throw new Error("Application not found.");

  const campaign = (Array.isArray(app.campaign) ? app.campaign[0] : app.campaign) as {
    id?: string;
    name?: string;
    program_title?: string;
    fee_paise?: number;
    discount_paise?: number;
    payment_required?: boolean;
    payment_deadline_days?: number;
    duration_days?: number;
    refund_policy?: string;
  } | null;
  const domain = (Array.isArray(app.domain) ? app.domain[0] : app.domain) as {
    id?: string;
    name?: string;
  } | null;

  const baseFee =
    params.overrideFeePaise !== undefined
      ? params.overrideFeePaise
      : Math.max(0, (campaign?.fee_paise ?? 0) - (campaign?.discount_paise ?? 0));

  const mode =
    params.paymentMode ??
    (baseFee === 0 || !campaign?.payment_required
      ? "free"
      : isPaymentsEnabled()
      ? "razorpay"
      : "manual_upi");

  if (mode === "free" || mode === "fee_waiver" || baseFee === 0) {
    if (mode === "fee_waiver") {
      await admin.from("fee_waivers").upsert(
        {
          application_id: app.id,
          waived_amount_paise: campaign?.fee_paise ?? 0,
          reason: "Administrator authorized fee waiver",
          approved_by: params.actorId,
        },
        { onConflict: "application_id" }
      );
    }
    await transitionApplicationStatus({
      applicationId: app.id,
      newStatus: "payment_verified",
      actorId: params.actorId,
      reason: mode === "fee_waiver" ? "Authorized fee waiver" : "Free enrollment approved",
      updates: { payment_status: mode === "fee_waiver" ? "waived" : "not_required" },
    });
    return { mode, amountPaise: 0, paymentUrl: null };
  }

  const inviteToken = crypto.randomBytes(20).toString("hex");
  const deadlineDays = campaign?.payment_deadline_days ?? 7;
  const deadlineAt = new Date(Date.now() + deadlineDays * 86400000).toISOString();
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  let paymentUrl = `${appUrl}/pay/${inviteToken}`;
  let paymentLinkId: string | null = null;

  if (mode === "razorpay" && isPaymentsEnabled()) {
    const link = await createRazorpayPaymentLink({
      amountPaise: baseFee,
      currency: "INR",
      description: `${campaign?.program_title || "Triwiilow Program"} — ${domain?.name || "Enrollment"}`,
      referenceId: app.reference_id || app.id.slice(0, 18),
      customerName: app.applicant_name || "Candidate",
      customerEmail: app.applicant_email,
      customerContact: app.phone,
      callbackUrl: `${appUrl}/pay/${inviteToken}`,
      expireByUnix: Math.floor(new Date(deadlineAt).getTime() / 1000),
      notes: {
        application_id: app.id,
        reference_id: app.reference_id || "",
      },
    });
    paymentLinkId = link.id;
    paymentUrl = link.short_url || paymentUrl;
  }

  await admin.from("payment_invitations").insert({
    application_id: app.id,
    invite_token: inviteToken,
    amount_paise: baseFee,
    currency: "INR",
    payment_mode: mode,
    payment_link_id: paymentLinkId,
    payment_link_url: paymentUrl,
    deadline_at: deadlineAt,
    refund_terms: campaign?.refund_policy || null,
    status: "sent",
    expires_at: deadlineAt,
  });

  await transitionApplicationStatus({
    applicationId: app.id,
    newStatus: "payment_pending",
    actorId: params.actorId,
    reason: `Payment invitation sent (${mode})`,
    updates: { payment_status: "link_created" },
  });

  const amountInr = (baseFee / 100).toLocaleString("en-IN");
  await queueAndMaybeSendEmail({
    templateKey: "payment_invitation",
    recipientEmail: app.applicant_email,
    recipientName: app.applicant_name,
    applicationId: app.id,
    subject: `Triwiilow — Complete Enrollment Fee (${app.reference_id || "Application"})`,
    idempotencyKey: `pay-invite:${app.id}:${inviteToken}`,
    bodyHtml: buildBrandedEmailHtml(
      "Enrollment Payment Invitation",
      `<p>Hi ${app.applicant_name || "Candidate"},</p>
       <p>Your application (${app.reference_id || app.id}) for <strong>${domain?.name || app.preferred_domain || "Triwiilow Program"}</strong> has been approved.</p>
       <p><strong>Program:</strong> ${campaign?.program_title || "Internship / Training Program"}<br/>
       <strong>Duration:</strong> ${app.assigned_duration_days || campaign?.duration_days || 30} Days<br/>
       <strong>Applicable Fee:</strong> ₹${amountInr} INR<br/>
       <strong>Payment Deadline:</strong> ${deadlineAt.slice(0, 10)}</p>
       <p><a href="${paymentUrl}" style="display:inline-block;background:#4285F4;color:#fff;padding:10px 18px;text-decoration:none;font-weight:bold;">Complete Payment →</a></p>
       <p style="font-size:12px;color:#666;">Note: Program fee covers training/mentorship operations and does not guarantee a certificate or employment. Certificates are issued strictly upon verified project and assessment completion.</p>`
    ),
  });

  return { mode, amountPaise: baseFee, paymentUrl, deadlineAt };
}

export async function verifyManualPaymentAndRecord(params: {
  applicationId: string;
  actorId: string;
  amountPaise: number;
  method: "manual_upi" | "manual_bank";
  utrReference: string;
  receiptUrl?: string;
  note?: string;
}) {
  const admin = createAdminSupabaseClient();
  if (!params.utrReference.trim()) {
    throw new Error("UTR / transaction reference is required.");
  }

  // Prevent duplicate UTR reference misuse
  const { data: dupUtr } = await admin
    .from("payment_transactions")
    .select("id, application_id")
    .eq("utr_reference", params.utrReference.trim())
    .maybeSingle();

  if (dupUtr && dupUtr.application_id !== params.applicationId) {
    throw new Error("This UTR / transaction reference is already linked to another application.");
  }

  const nowIso = new Date().toISOString();
  const { data: tx, error } = await admin
    .from("payment_transactions")
    .insert({
      application_id: params.applicationId,
      gateway: "manual",
      gateway_payment_id: params.utrReference.trim(),
      utr_reference: params.utrReference.trim(),
      amount_paise: params.amountPaise,
      currency: "INR",
      method: params.method,
      receipt_url: params.receiptUrl || null,
      verification_note: params.note || "Verified by administrator",
      verified_by: params.actorId,
      status: "paid",
      verified_via: "manual",
      verified_at: nowIso,
      net_amount_paise: params.amountPaise,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  await transitionApplicationStatus({
    applicationId: params.applicationId,
    newStatus: "payment_verified",
    actorId: params.actorId,
    reason: `Manual ${params.method} verified (UTR: ${params.utrReference.trim()})`,
    updates: { payment_status: "paid" },
  });

  return tx;
}

export async function provisionInternAccountFromApplication(params: {
  applicationId: string;
  actorId: string | null;
}) {
  const admin = createAdminSupabaseClient();

  const { data: app } = await admin
    .from("applications")
    .select("*, campaign:recruitment_campaigns(*), domain:domains(id, name)")
    .eq("id", params.applicationId)
    .maybeSingle();

  if (!app) throw new Error("Application not found.");
  if (!["approved", "payment_verified", "provisioning_pending"].includes(app.status)) {
    throw new Error(`Application status (${app.status}) is not eligible for provisioning.`);
  }
  if (!["paid", "waived", "not_required"].includes(app.payment_status)) {
    throw new Error("Payment verification is required before provisioning.");
  }

  const email = (app.applicant_email || "").trim().toLowerCase();
  if (!email) throw new Error("Applicant email missing.");

  const campaign = (Array.isArray(app.campaign) ? app.campaign[0] : app.campaign) as {
    id?: string;
    batch_name?: string;
    duration_days?: number;
    official_start_date?: string;
    program_type?: "supervised_internship" | "project_training";
  } | null;

  const idempotencyKey = `provision:${app.id}`;
  const { data: job } = await admin
    .from("provisioning_jobs")
    .upsert(
      {
        application_id: app.id,
        idempotency_key: idempotencyKey,
        status: "processing",
        triggered_by: params.actorId,
      },
      { onConflict: "idempotency_key" }
    )
    .select("*")
    .single();

  try {
    // Reuse existing authorized_intern if email already exists (prevent duplicate Intern IDs)
    const { data: existingAuthIntern } = await admin
      .from("authorized_interns")
      .select("id, intern_id, user_id")
      .eq("email", email)
      .maybeSingle();

    let authorizedInternId = existingAuthIntern?.id;
    let internCode = existingAuthIntern?.intern_id;

    if (!authorizedInternId) {
      let domainId = app.domain_id;
      if (!domainId) {
        const { data: fallbackDomain } = await admin
          .from("domains")
          .select("id")
          .limit(1)
          .single();
        domainId = fallbackDomain?.id;
      }

      const startIso = (campaign?.official_start_date || new Date().toISOString()).slice(0, 10);
      const origin = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
      const actor = params.actorId || app.reviewer_id || "00000000-0000-0000-0000-000000000000";
      const created = await createAuthorizedIntern(
        {
          full_name: app.applicant_name || "Intern Candidate",
          email,
          phone: app.phone || "",
          assigned_domain_id: domainId,
          program_duration_days: app.assigned_duration_days || campaign?.duration_days || 30,
          official_start_date: startIso,
          college_university: app.college || "",
          course_degree: app.course || "",
          semester_year: app.semester || "",
          google_form_reference_id: app.reference_id || "",
          batch_name: app.assigned_batch || campaign?.batch_name || "Cohort 2026",
          admin_notes: `Provisioned from recruitment application ${app.reference_id || app.id}`,
          payment_required: app.payment_status === "paid",
          payment_status:
            app.payment_status === "paid"
              ? "verified"
              : app.payment_status === "waived"
              ? "waived"
              : "not_required",
          payment_amount: 0,
          payment_currency: "INR",
          submission_mode: "approve",
        },
        actor,
        origin
      );

      authorizedInternId = created.intern.id;
      internCode = created.intern.intern_id;
    }

    const origin = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
    const invited = await sendAuthorizedInternInvite({
      authorizedInternId: authorizedInternId!,
      actorId: params.actorId || app.reviewer_id || "00000000-0000-0000-0000-000000000000",
      origin,
    });

    // Snapshot Phase 4 completion rules on enrollment
    const { data: env } = await admin
      .from("enrollments")
      .select("id")
      .eq("authorized_intern_id", authorizedInternId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (env?.id) {
      await getOrSnapshotEnrollmentRequirements(env.id);
    }

    await Promise.all([
      transitionApplicationStatus({
        applicationId: app.id,
        newStatus: "intern_account_created",
        actorId: params.actorId,
        reason: `Provisioned Intern ID ${internCode}`,
      }),
      job?.id
        ? admin
            .from("provisioning_jobs")
            .update({ status: "succeeded", authorized_intern_id: authorizedInternId })
            .eq("id", job.id)
        : Promise.resolve(),
    ]);

    return {
      authorizedInternId,
      internId: internCode,
      emailResult: invited.emailResult,
    };
  } catch (err: unknown) {
    if (job?.id) {
      await admin
        .from("provisioning_jobs")
        .update({
          status: "failed",
          error_message: err instanceof Error ? err.message : "Provisioning failed",
        })
        .eq("id", job.id);
    }
    throw err;
  }
}

export async function queueAndMaybeSendEmail(params: {
  templateKey: string;
  recipientEmail: string;
  recipientName?: string | null;
  applicationId?: string | null;
  enrollmentId?: string | null;
  subject: string;
  bodyHtml: string;
  idempotencyKey?: string;
}) {
  const admin = createAdminSupabaseClient();

  const { data: tpl } = await admin
    .from("notification_templates")
    .select("is_enabled")
    .eq("template_key", params.templateKey)
    .maybeSingle();

  if (tpl && !tpl.is_enabled) {
    return { status: "cancelled_disabled" };
  }

  const { data: qRow } = await admin
    .from("notification_queue")
    .upsert(
      {
        template_key: params.templateKey,
        recipient_email: params.recipientEmail,
        recipient_name: params.recipientName ?? null,
        application_id: params.applicationId ?? null,
        enrollment_id: params.enrollmentId ?? null,
        subject: params.subject,
        body_html: params.bodyHtml,
        idempotency_key: params.idempotencyKey ?? null,
        status: "processing",
        attempt_count: 1,
      },
      { onConflict: "idempotency_key" }
    )
    .select("id")
    .single();

  try {
    const res = await sendTransactionalEmail({
      to: params.recipientEmail,
      template: "application_approved",
      subject: params.subject,
      html: params.bodyHtml,
      idempotencyKey: params.idempotencyKey,
    });

    const accepted = res.status === "sent" || res.status === "accepted_by_provider";
    if (qRow?.id) {
      await admin
        .from("notification_queue")
        .update({
          status: accepted ? "accepted_by_provider" : "failed",
          provider_reference: res.messageId ?? null,
          last_error: res.error ?? null,
          next_retry_at: accepted ? null : new Date(Date.now() + 15 * 60000).toISOString(),
        })
        .eq("id", qRow.id);
    }
    return res;
  } catch (err: unknown) {
    if (qRow?.id) {
      await admin
        .from("notification_queue")
        .update({
          status: "failed",
          last_error: err instanceof Error ? err.message : "Email dispatch error",
          next_retry_at: new Date(Date.now() + 15 * 60000).toISOString(),
        })
        .eq("id", qRow.id);
    }
    return { status: "failed" };
  }
}

export async function processNotificationQueueBatch(limit = 20) {
  const admin = createAdminSupabaseClient();
  const nowIso = new Date().toISOString();

  const { data: items } = await admin
    .from("notification_queue")
    .select("*")
    .in("status", ["pending", "failed"])
    .lte("scheduled_at", nowIso)
    .limit(limit);

  let sent = 0;
  let failed = 0;
  for (const item of items ?? []) {
    if (item.attempt_count >= item.max_attempts) {
      await admin
        .from("notification_queue")
        .update({ status: "permanently_failed" })
        .eq("id", item.id);
      continue;
    }

    const res = await sendTransactionalEmail({
      to: item.recipient_email,
      template: "application_approved",
      subject: item.subject,
      html: item.body_html,
      idempotencyKey: item.idempotency_key ?? undefined,
    });

    const accepted = res.status === "sent" || res.status === "accepted_by_provider";
    await admin
      .from("notification_queue")
      .update({
        attempt_count: item.attempt_count + 1,
        status: accepted
          ? "accepted_by_provider"
          : item.attempt_count + 1 >= item.max_attempts
          ? "permanently_failed"
          : "failed",
        provider_reference: res.messageId ?? null,
        last_error: res.error ?? null,
      })
      .eq("id", item.id);

    if (accepted) sent++;
    else failed++;
  }

  return { processed: (items ?? []).length, sent, failed };
}
