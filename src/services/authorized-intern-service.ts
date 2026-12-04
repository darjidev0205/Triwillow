import "server-only";
import crypto from "crypto";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { generateSecureToken, hashToken } from "@/lib/ids";
import { writeAuditLog, createNotification } from "@/lib/auth/session";
import { sendTransactionalEmail } from "@/emails/send-email";
import { brandConfig } from "@/config/brand";
import {
  buildOnboardingEmailContent,
  generateOrGetOfferLetterForIntern,
  getCompanySettings,
} from "@/services/offer-letter-service";
import { formatOfferLetterDate } from "@/lib/pdf/offer-letter-pdf";
import {
  canApproveAuthorizedIntern,
  computeScheduledEndDate,
  normalizeInternEmail,
  type createAuthorizedInternSchema,
  type patchAuthorizedInternSchema,
} from "@/validators/intern-phase1";
import type { z } from "zod";

export type CreateAuthorizedInternInput = z.infer<typeof createAuthorizedInternSchema>;
export type PatchAuthorizedInternInput = z.infer<typeof patchAuthorizedInternSchema>;

export async function logInternActivity(params: {
  authorizedInternId: string;
  userId?: string | null;
  internId?: string | null;
  eventType: string;
  title: string;
  description?: string | null;
  actorId?: string | null;
  actorType?: "admin" | "system" | "intern";
  metadata?: Record<string, unknown>;
}) {
  try {
    const admin = createAdminSupabaseClient();
    await admin.from("intern_activity_logs").insert({
      authorized_intern_id: params.authorizedInternId,
      user_id: params.userId ?? null,
      intern_id: params.internId ?? null,
      event_type: params.eventType,
      title: params.title,
      description: params.description ?? null,
      actor_id: params.actorId ?? null,
      actor_type: params.actorType ?? "system",
      metadata: params.metadata ?? {},
    });
  } catch (err) {
    console.error("logInternActivity failed:", err);
  }
}

async function generateNextInternId(): Promise<string> {
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin.rpc("generate_intern_id");
  if (!error && typeof data === "string" && /^TRW-\d{4}-\d{6}$/.test(data)) {
    return data;
  }

  // Fallback collision-safe generator if RPC wasn't invoked
  const year = new Date().getUTCFullYear();
  for (let i = 0; i < 6; i++) {
    const rand = String(crypto.randomInt(100000, 999999));
    const candidate = `TRW-${year}-${rand}`;
    const { data: existing } = await admin
      .from("authorized_interns")
      .select("id")
      .eq("intern_id", candidate)
      .maybeSingle();
    if (!existing) return candidate;
  }
  return `TRW-${year}-${Date.now().toString().slice(-6)}`;
}

function buildActivationEmailHtml(params: {
  fullName: string;
  email: string;
  internId: string;
  domainName: string;
  durationDays: number;
  startDate: string;
  endDate: string;
  activationUrl: string;
  loginUrl: string;
  isPasswordReset?: boolean;
}) {
  const heading = params.isPasswordReset
    ? "Reset Your Triwiilow Intern Portal Password"
    : "Welcome to Triwiilow — Your Intern Portal Access";
  const intro = params.isPasswordReset
    ? "A program administrator has issued a single-use password reset link for your private Triwiilow Intern Portal account."
    : "Your internship application and onboarding authorization have been verified and approved by the Triwiilow program team. Use the secure activation link below to verify your email address and create your portal password.";

  return `
    <div style="font-family:Inter,Arial,sans-serif;max-width:620px;margin:0 auto;padding:28px;background:#0B0E14;color:#F3F4F6;border:1px solid #1F2937;">
      <div style="display:flex;gap:4px;margin-bottom:20px;">
        <span style="display:inline-block;width:25%;height:4px;background:#EA4335;"></span>
        <span style="display:inline-block;width:25%;height:4px;background:#4285F4;"></span>
        <span style="display:inline-block;width:25%;height:4px;background:#34A853;"></span>
        <span style="display:inline-block;width:25%;height:4px;background:#FBBC05;"></span>
      </div>
      <h2 style="color:#FFFFFF;margin:0 0 12px;font-size:22px;">${heading}</h2>
      <p style="color:#D1D5DB;line-height:1.6;">Hello ${params.fullName},</p>
      <p style="color:#D1D5DB;line-height:1.6;">${intro}</p>
      <div style="background:#11151D;border:1px solid #263042;padding:18px;margin:20px 0;">
        <p style="margin:5px 0;color:#E5E7EB;"><strong>Intern ID:</strong> ${params.internId}</p>
        <p style="margin:5px 0;color:#E5E7EB;"><strong>Registered Email:</strong> ${params.email}</p>
        <p style="margin:5px 0;color:#E5E7EB;"><strong>Assigned Domain:</strong> ${params.domainName}</p>
        <p style="margin:5px 0;color:#E5E7EB;"><strong>Program Duration:</strong> ${params.durationDays} Days (${params.startDate} to ${params.endDate})</p>
      </div>
      <div style="margin:24px 0;">
        <a href="${params.activationUrl}" style="display:inline-block;background:#EA4335;color:#FFFFFF;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:4px;">
          ${params.isPasswordReset ? "Set New Portal Password" : "Activate Intern Account"}
        </a>
      </div>
      <p style="color:#9CA3AF;font-size:13px;line-height:1.6;">
        This single-use link expires in <strong>72 hours</strong>. After activating your account, always sign in at
        <a href="${params.loginUrl}" style="color:#4285F4;">${params.loginUrl}</a> using your registered email address and password.
      </p>
      <p style="color:#6B7280;font-size:12px;margin-top:24px;border-top:1px solid #1F2937;padding-top:16px;">
        Need help? Contact ${brandConfig.contact.supportEmail}. If you did not expect this authorization, please disregard this message.
      </p>
    </div>
  `;
}

export async function createAuthorizedIntern(
  input: CreateAuthorizedInternInput,
  actorId: string,
  origin: string
) {
  const admin = createAdminSupabaseClient();
  const normalizedEmail = normalizeInternEmail(input.email);

  const { data: duplicate } = await admin
    .from("authorized_interns")
    .select("id, email, intern_id, authorization_status")
    .ilike("email", normalizedEmail)
    .maybeSingle();

  if (duplicate) {
    throw Object.assign(
      new Error(
        `An authorized intern record already exists for ${normalizedEmail} (${duplicate.intern_id ?? duplicate.authorization_status}).`
      ),
      { status: 409 }
    );
  }

  const { data: domain } = await admin
    .from("domains")
    .select("id, name, is_active")
    .eq("id", input.assigned_domain_id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!domain) {
    throw Object.assign(new Error("Selected internship domain was not found."), { status: 400 });
  }

  if (domain.is_active === false) {
    throw Object.assign(new Error(`Domain "${domain.name}" is currently inactive.`), { status: 400 });
  }

  if (input.submission_mode !== "save_draft") {
    const guard = canApproveAuthorizedIntern({
      payment_required: input.payment_required,
      payment_status: input.payment_status,
    });
    if (!guard.allowed) {
      throw Object.assign(new Error(guard.reason), { status: 400 });
    }
  }

  const internId = await generateNextInternId();
  const scheduledEndDate =
    input.scheduled_end_date ||
    computeScheduledEndDate(input.official_start_date, input.program_duration_days);

  const initialStatus =
    input.submission_mode === "save_draft"
      ? input.payment_required && input.payment_status === "pending"
        ? "pending_payment"
        : "draft"
      : "approved";

  const isPaymentVerifiedNow =
    !input.payment_required ||
    input.payment_status === "verified" ||
    input.payment_status === "waived";

  const nowIso = new Date().toISOString();

  const { data: created, error: createErr } = await admin
    .from("authorized_interns")
    .insert({
      intern_id: internId,
      full_name: input.full_name.trim(),
      email: normalizedEmail,
      phone: input.phone?.trim() || null,
      college_university: input.college_university?.trim() || null,
      course_degree: input.course_degree?.trim() || null,
      semester_year: input.semester_year?.trim() || null,
      assigned_domain_id: domain.id,
      program_duration_days: input.program_duration_days,
      official_start_date: input.official_start_date,
      scheduled_end_date: scheduledEndDate,
      google_form_reference_id: input.google_form_reference_id?.trim() || null,
      batch_name: input.batch_name?.trim() || null,
      admin_notes: input.admin_notes?.trim() || null,
      authorization_status: initialStatus,
      payment_required: input.payment_required,
      payment_status: input.payment_required ? input.payment_status : "not_required",
      payment_amount: input.payment_amount ?? 0,
      payment_currency: input.payment_currency || "INR",
      payment_method: input.payment_method?.trim() || null,
      payment_reference_id: input.payment_reference_id?.trim() || null,
      payment_date: input.payment_date ? new Date(input.payment_date).toISOString() : null,
      payment_verified_at: isPaymentVerifiedNow ? nowIso : null,
      payment_verified_by: isPaymentVerifiedNow ? actorId : null,
      invitation_status: "not_sent",
      approved_by: initialStatus === "approved" ? actorId : null,
      approved_at: initialStatus === "approved" ? nowIso : null,
      created_by: actorId,
    })
    .select("*")
    .single();

  if (createErr || !created) {
    throw new Error(createErr?.message || "Failed to create authorized intern record.");
  }

  await admin.from("payment_records").insert({
    authorized_intern_id: created.id,
    payment_required: input.payment_required,
    payment_status: input.payment_required ? input.payment_status : "not_required",
    amount: input.payment_amount ?? 0,
    currency: input.payment_currency || "INR",
    payment_method: input.payment_method?.trim() || null,
    payment_reference_id: input.payment_reference_id?.trim() || null,
    payment_date: input.payment_date ? new Date(input.payment_date).toISOString() : null,
    verified_by: isPaymentVerifiedNow ? actorId : null,
    verified_at: isPaymentVerifiedNow ? nowIso : null,
    notes: input.payment_notes?.trim() || null,
  });

  await logInternActivity({
    authorizedInternId: created.id,
    internId,
    eventType: "candidate_created",
    title: "Authorized candidate record created",
    description: `Added ${created.full_name} (${normalizedEmail}) for ${domain.name} (${input.program_duration_days} days).`,
    actorId,
    actorType: "admin",
    metadata: {
      domain_id: domain.id,
      domain_name: domain.name,
      batch_name: created.batch_name,
      google_form_reference_id: created.google_form_reference_id,
    },
  });

  if (isPaymentVerifiedNow && input.payment_required) {
    await logInternActivity({
      authorizedInternId: created.id,
      internId,
      eventType: "payment_verified",
      title: `Payment marked ${input.payment_status}`,
      description: input.payment_reference_id
        ? `Reference: ${input.payment_reference_id} (${input.payment_currency} ${input.payment_amount})`
        : `${input.payment_currency} ${input.payment_amount}`,
      actorId,
      actorType: "admin",
    });
  }

  await writeAuditLog({
    actorId,
    action: "authorized_intern.created",
    entityType: "authorized_intern",
    entityId: created.id,
    updatedValues: {
      intern_id: internId,
      email: normalizedEmail,
      domain_id: domain.id,
      authorization_status: initialStatus,
      payment_status: created.payment_status,
    },
  });

  if (input.submission_mode === "approve_and_invite") {
    const inviteResult = await sendAuthorizedInternInvite({
      authorizedInternId: created.id,
      actorId,
      origin,
      isResend: false,
    });
    return {
      intern: inviteResult.intern,
      invite: inviteResult,
    };
  }

  return { intern: created, invite: null };
}

async function ensureAuthAndPortalRecordsForIntern(params: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  record: Record<string, any>;
  actorId: string;
}) {
  const admin = createAdminSupabaseClient();
  const { record, actorId } = params;
  const email = normalizeInternEmail(record.email);
  let userId = record.user_id as string | null;

  if (!userId) {
    const { data: profileByEmail } = await admin
      .from("profiles")
      .select("id, account_type")
      .ilike("email", email)
      .maybeSingle();

    if (profileByEmail) {
      if (profileByEmail.account_type === "admin") {
        throw Object.assign(
          new Error("This email belongs to an administrator account and cannot be provisioned as an intern."),
          { status: 400 }
        );
      }
      userId = profileByEmail.id;
    } else {
      const { data: userList } = await admin.auth.admin.listUsers({ page: 1, perPage: 500 });
      const existingAuth = userList?.users?.find((u) => u.email?.toLowerCase() === email);
      if (existingAuth) {
        userId = existingAuth.id;
      } else {
        const unguessablePassword = crypto.randomBytes(24).toString("base64url");
        const { data: authCreated, error: authErr } = await admin.auth.admin.createUser({
          email,
          password: unguessablePassword,
          email_confirm: true,
          user_metadata: {
            full_name: record.full_name,
            account_type: "student",
            intern_id: record.intern_id,
          },
        });
        if (authErr || !authCreated.user) {
          throw new Error(`Failed to provision Supabase auth user: ${authErr?.message}`);
        }
        userId = authCreated.user.id;
      }
    }
  }

  await admin.from("profiles").upsert(
    {
      id: userId,
      email,
      full_name: record.full_name,
      phone: record.phone,
      college: record.college_university,
      course: record.course_degree,
      academic_year: record.semester_year,
      account_type: "student",
      account_status: record.activated_at ? "active" : "invited",
      consent_terms: true,
      consent_privacy: true,
    },
    { onConflict: "id" }
  );

  // Sync enrollment record for Phase 1 without requiring Phase 2 curriculum versions
  const { data: existingEnrollment } = await admin
    .from("enrollments")
    .select("id, status")
    .eq("authorized_intern_id", record.id)
    .maybeSingle();

  let enrollmentId = existingEnrollment?.id ?? null;

  if (!enrollmentId && record.assigned_domain_id) {
    const startIso = `${String(record.official_start_date).slice(0, 10)}T00:00:00.000Z`;
    const endIso = `${String(record.scheduled_end_date).slice(0, 10)}T23:59:59.000Z`;
    const { data: createdEnrollment, error: enrErr } = await admin
      .from("enrollments")
      .insert({
        student_id: userId,
        authorized_intern_id: record.id,
        domain_id: record.assigned_domain_id,
        batch_name: record.batch_name,
        program_duration_days: record.program_duration_days,
        official_start_date: startIso,
        scheduled_end_date: endIso,
        status: record.activated_at ? "active" : "pending_activation",
        required_projects_count: 0,
        approved_projects_count: 0,
        progress_percentage: 0,
      })
      .select("id")
      .single();

    if (enrErr) {
      throw new Error(`Failed to provision enrollment record: ${enrErr.message}`);
    }
    enrollmentId = createdEnrollment.id;
  }

  await admin.from("intern_profiles").upsert(
    {
      user_id: userId,
      authorized_intern_id: record.id,
      intern_id: record.intern_id,
      enrollment_id: enrollmentId,
      assigned_domain_id: record.assigned_domain_id,
      status: record.activated_at ? "active" : "pending_activation",
      provisioned_by: actorId,
      provisioned_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  await admin
    .from("authorized_interns")
    .update({ user_id: userId })
    .eq("id", record.id);

  return { userId, enrollmentId };
}

export async function sendAuthorizedInternInvite(params: {
  authorizedInternId: string;
  actorId: string;
  origin: string;
  isResend?: boolean;
  isPasswordReset?: boolean;
}) {
  const admin = createAdminSupabaseClient();
  const { data: record } = await admin
    .from("authorized_interns")
    .select("*, domain:domains(id, name, accent_color)")
    .eq("id", params.authorizedInternId)
    .maybeSingle();

  if (!record) {
    throw Object.assign(new Error("Authorized intern record not found."), { status: 404 });
  }

  if (["suspended", "revoked", "archived"].includes(record.authorization_status)) {
    throw Object.assign(
      new Error(`Cannot send portal email while account is ${record.authorization_status}.`),
      { status: 400 }
    );
  }

  const guard = canApproveAuthorizedIntern({
    payment_required: record.payment_required,
    payment_status: record.payment_status,
  });
  if (!guard.allowed) {
    throw Object.assign(new Error(guard.reason), { status: 400 });
  }

  const { userId } = await ensureAuthAndPortalRecordsForIntern({
    record,
    actorId: params.actorId,
  });

  const purpose = params.isPasswordReset ? "password_reset" : "activation";
  const nowIsoToken = new Date().toISOString();

  // Revoke prior unused tokens for this record & purpose
  await admin
    .from("account_invitations")
    .update({ revoked_at: nowIsoToken })
    .eq("authorized_intern_id", record.id)
    .in("purpose", params.isPasswordReset ? ["password_reset"] : ["activation", "intern_activation"])
    .is("used_at", null)
    .is("revoked_at", null);

  const rawToken = generateSecureToken(32);
  const tokenHash = hashToken(rawToken);
  const ttlMs = params.isPasswordReset ? 2 * 60 * 60 * 1000 : 72 * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + ttlMs).toISOString();

  const { error: invErr } = await admin.from("account_invitations").insert({
    user_id: userId,
    intern_id: record.intern_id || "PENDING",
    authorized_intern_id: record.id,
    recipient_email: record.email,
    purpose,
    token_hash: tokenHash,
    expires_at: expiresAt,
    created_by: params.actorId,
  });

  if (invErr) {
    throw new Error(`Unable to persist ${purpose} token: ${invErr.message}`);
  }

  const settings = await getCompanySettings();
  const configuredBase =
    process.env.INTERN_PORTAL_URL ||
    process.env.NEXT_PUBLIC_INTERN_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    params.origin ||
    settings.website;
  const baseUrl = configuredBase.replace(/\/intern\/login\/?$/, "").replace(/\/$/, "");
  const activationUrl = params.isPasswordReset
    ? `${baseUrl}/intern/reset-password?token=${encodeURIComponent(rawToken)}`
    : `${baseUrl}/intern/activate?token=${encodeURIComponent(rawToken)}`;
  const loginUrl = `${baseUrl}/intern/login`;
  const domainName = record.domain?.name ?? "Assigned Internship Track";
  const internIdStr = record.intern_id || "PENDING";

  let offerLetterId: string | null = null;
  let attachments: Array<{ filename: string; content: Buffer; contentType: string }> = [];

  if (!params.isPasswordReset) {
    const olResult = await generateOrGetOfferLetterForIntern({
      authorizedInternId: record.id,
      actorId: params.actorId,
    });
    offerLetterId = olResult.offerLetter.id;
    attachments = [
      {
        filename: `Triwiilow_Offer_Letter_${internIdStr}.pdf`,
        content: olResult.pdfBuffer,
        contentType: "application/pdf",
      },
    ];
  }

  const subject = params.isPasswordReset
    ? "Triwiilow Intern Portal — Password Reset Link"
    : "Congratulations! Your Triwiilow Offer Letter & Intern Portal Access";

  const onboardingContent = !params.isPasswordReset
    ? buildOnboardingEmailContent({
        candidateName: record.full_name,
        email: record.email,
        internId: internIdStr,
        domainName,
        durationDays: record.program_duration_days,
        startDateFormatted: formatOfferLetterDate(String(record.official_start_date).slice(0, 10)),
        endDateFormatted: formatOfferLetterDate(String(record.scheduled_end_date).slice(0, 10)),
        batchName: record.batch_name || "Standard Cohort",
        portalLoginUrl: loginUrl,
        activationUrl,
        signatoryName: settings.signatory_name,
        signatoryDesignation: settings.signatory_designation,
        companyName: settings.company_name,
        tagline: settings.tagline,
        supportEmail: settings.support_email,
      })
    : {
        html: buildActivationEmailHtml({
          fullName: record.full_name,
          email: record.email,
          internId: internIdStr,
          domainName,
          durationDays: record.program_duration_days,
          startDate: String(record.official_start_date).slice(0, 10),
          endDate: String(record.scheduled_end_date).slice(0, 10),
          activationUrl,
          loginUrl,
          isPasswordReset: true,
        }),
        text: `Reset your ${settings.company_name} Intern Portal password: ${activationUrl}`,
      };

  const emailResult = await sendTransactionalEmail({
    to: record.email,
    subject,
    template: params.isPasswordReset ? "intern_password_reset" : "intern_activation_welcome",
    from: `${settings.sender_display_name} <${settings.sender_email}>`,
    replyTo: settings.support_email,
    attachments,
    idempotencyKey: `auth-intern:${record.id}:${Date.now()}:${crypto.randomInt(100, 999)}`,
    payload: {
      intern_id: record.intern_id,
      authorized_intern_id: record.id,
      offer_letter_id: offerLetterId,
      purpose: params.isPasswordReset ? "password_reset" : "intern_activation",
    },
    html: onboardingContent.html,
    text: onboardingContent.text,
  });

  const emailSucceeded =
    emailResult.status === "sent" || emailResult.status === "accepted_by_provider";

  const nowIso = new Date().toISOString();
  const nextInvitationStatus = emailSucceeded
    ? "sent"
    : emailResult.status === "skipped_unconfigured" || emailResult.status === "skipped_test_env"
      ? "skipped_unconfigured"
      : "failed";

  const nextAuthStatus =
    record.authorization_status === "active"
      ? "active"
      : emailSucceeded
        ? "invited"
        : "approved";

  if (!params.isPasswordReset) {
    const { count: priorAttempts } = await admin
      .from("onboarding_email_events")
      .select("id", { count: "exact", head: true })
      .eq("authorized_intern_id", record.id);

    await admin.from("onboarding_email_events").insert({
      authorized_intern_id: record.id,
      offer_letter_id: offerLetterId,
      recipient_email: record.email,
      provider_name: emailResult.provider || "none",
      provider_message_id: emailResult.messageId ?? null,
      delivery_status: emailSucceeded ? "accepted_by_provider" : "failed",
      attempt_count: (priorAttempts ?? 0) + 1,
      failure_reason: emailSucceeded ? null : emailResult.error || "Email delivery failed.",
      attempted_at: nowIso,
    });

    if (offerLetterId && emailSucceeded) {
      await admin
        .from("offer_letters")
        .update({ document_status: "issued" })
        .eq("id", offerLetterId);
      await admin.from("offer_letter_events").insert({
        offer_letter_id: offerLetterId,
        authorized_intern_id: record.id,
        event_type: "email_accepted",
        actor_id: params.actorId,
        metadata: { provider: emailResult.provider, message_id: emailResult.messageId },
      });
    }
  }

  const { data: updatedIntern } = await admin
    .from("authorized_interns")
    .update({
      authorization_status: nextAuthStatus,
      invitation_status: nextInvitationStatus,
      invitation_sent_at: emailSucceeded ? nowIso : record.invitation_sent_at,
      approved_by: record.approved_by ?? params.actorId,
      approved_at: record.approved_at ?? nowIso,
    })
    .eq("id", record.id)
    .select("*")
    .single();

  await logInternActivity({
    authorizedInternId: record.id,
    userId,
    internId: record.intern_id,
    eventType: emailSucceeded
      ? params.isPasswordReset
        ? "password_reset_sent"
        : params.isResend
          ? "invitation_resent"
          : "invitation_sent"
      : "invitation_delivery_warning",
    title: emailSucceeded
      ? params.isPasswordReset
        ? "Password reset link sent"
        : params.isResend
          ? "Activation email & offer letter resent"
          : "Activation email & offer letter sent"
      : `Activation email not delivered (${emailResult.status})`,
    description: emailSucceeded
      ? `Accepted by ${emailResult.provider} for ${record.email}.`
      : emailResult.error || "Email provider unavailable or unconfigured.",
    actorId: params.actorId,
    actorType: "admin",
    metadata: {
      provider: emailResult.provider ?? null,
      email_status: emailResult.status,
      offer_letter_id: offerLetterId,
    },
  });

  await writeAuditLog({
    actorId: params.actorId,
    action: params.isPasswordReset
      ? "authorized_intern.password_reset_link"
      : params.isResend
        ? "authorized_intern.invite_resent"
        : "authorized_intern.invited",
    entityType: "authorized_intern",
    entityId: record.id,
    updatedValues: {
      invitation_status: nextInvitationStatus,
      authorization_status: nextAuthStatus,
      email_provider: emailResult.provider ?? null,
    },
  });

  return {
    intern: updatedIntern ?? record,
    emailResult,
    invitationStatus: nextInvitationStatus,
  };
}

export async function updateAuthorizedInternAction(params: {
  id: string;
  payload: PatchAuthorizedInternInput;
  actorId: string;
  origin: string;
}) {
  const admin = createAdminSupabaseClient();
  const { id, payload, actorId, origin } = params;

  const { data: existing } = await admin
    .from("authorized_interns")
    .select("*, domain:domains(id, name)")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    throw Object.assign(new Error("Authorized intern record not found."), { status: 404 });
  }

  const nowIso = new Date().toISOString();

  if (payload.action === "send_invite" || payload.action === "resend_invite") {
    return sendAuthorizedInternInvite({
      authorizedInternId: id,
      actorId,
      origin,
      isResend: payload.action === "resend_invite",
    });
  }

  if (payload.action === "reset_password") {
    return sendAuthorizedInternInvite({
      authorizedInternId: id,
      actorId,
      origin,
      isResend: true,
      isPasswordReset: true,
    });
  }

  if (payload.action === "verify_payment") {
    const nextPaymentStatus = payload.payment_status ?? "verified";
    const nextRequired = payload.payment_required ?? existing.payment_required;
    const isVerified = !nextRequired || nextPaymentStatus === "verified" || nextPaymentStatus === "waived";

    const { data: updated, error } = await admin
      .from("authorized_interns")
      .update({
        payment_required: nextRequired,
        payment_status: nextPaymentStatus,
        payment_amount: payload.payment_amount ?? existing.payment_amount,
        payment_currency: payload.payment_currency ?? existing.payment_currency,
        payment_method: payload.payment_method ?? existing.payment_method,
        payment_reference_id: payload.payment_reference_id ?? existing.payment_reference_id,
        payment_date: payload.payment_date
          ? new Date(payload.payment_date).toISOString()
          : existing.payment_date || nowIso,
        payment_verified_at: isVerified ? nowIso : null,
        payment_verified_by: isVerified ? actorId : null,
        authorization_status:
          existing.authorization_status === "pending_payment" && isVerified
            ? "draft"
            : existing.authorization_status,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);

    await admin.from("payment_records").insert({
      authorized_intern_id: id,
      payment_required: nextRequired,
      payment_status: nextPaymentStatus,
      amount: updated.payment_amount,
      currency: updated.payment_currency,
      payment_method: updated.payment_method,
      payment_reference_id: updated.payment_reference_id,
      payment_date: updated.payment_date,
      verified_by: isVerified ? actorId : null,
      verified_at: isVerified ? nowIso : null,
      notes: payload.payment_notes ?? payload.reason ?? null,
    });

    await logInternActivity({
      authorizedInternId: id,
      userId: existing.user_id,
      internId: existing.intern_id,
      eventType: isVerified ? "payment_verified" : "payment_updated",
      title: `Payment status updated to ${nextPaymentStatus}`,
      description: updated.payment_reference_id
        ? `Reference ${updated.payment_reference_id} • ${updated.payment_currency} ${updated.payment_amount}`
        : `${updated.payment_currency} ${updated.payment_amount}`,
      actorId,
      actorType: "admin",
    });

    await writeAuditLog({
      actorId,
      action: "authorized_intern.payment_updated",
      entityType: "authorized_intern",
      entityId: id,
      previousValues: { payment_status: existing.payment_status },
      updatedValues: { payment_status: nextPaymentStatus, payment_reference_id: updated.payment_reference_id },
      reason: payload.reason,
    });

    return { intern: updated };
  }

  if (payload.action === "approve") {
    const guard = canApproveAuthorizedIntern({
      payment_required: existing.payment_required,
      payment_status: existing.payment_status,
    });
    if (!guard.allowed) {
      throw Object.assign(new Error(guard.reason), { status: 400 });
    }

    const { data: updated, error } = await admin
      .from("authorized_interns")
      .update({
        authorization_status:
          existing.authorization_status === "active" || existing.authorization_status === "invited"
            ? existing.authorization_status
            : "approved",
        approved_by: actorId,
        approved_at: nowIso,
      })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);

    await logInternActivity({
      authorizedInternId: id,
      userId: existing.user_id,
      internId: existing.intern_id,
      eventType: "candidate_approved",
      title: "Candidate approved for onboarding",
      description: payload.reason || "Super Admin approved intern authorization.",
      actorId,
      actorType: "admin",
    });

    await writeAuditLog({
      actorId,
      action: "authorized_intern.approved",
      entityType: "authorized_intern",
      entityId: id,
      previousValues: { authorization_status: existing.authorization_status },
      updatedValues: { authorization_status: updated.authorization_status },
      reason: payload.reason,
    });

    return { intern: updated };
  }

  if (payload.action === "change_domain") {
    if (!payload.assigned_domain_id) {
      throw Object.assign(new Error("assigned_domain_id is required"), { status: 400 });
    }
    const { data: targetDomain } = await admin
      .from("domains")
      .select("id, name, is_active")
      .eq("id", payload.assigned_domain_id)
      .is("deleted_at", null)
      .maybeSingle();

    if (!targetDomain || targetDomain.is_active === false) {
      throw Object.assign(new Error("Target domain is missing or inactive."), { status: 400 });
    }

    const { data: updated, error } = await admin
      .from("authorized_interns")
      .update({ assigned_domain_id: targetDomain.id })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);

    const { data: enr } = await admin
      .from("enrollments")
      .update({ domain_id: targetDomain.id })
      .eq("authorized_intern_id", id)
      .select("id")
      .maybeSingle();

    if (existing.user_id) {
      await admin
        .from("intern_profiles")
        .update({ assigned_domain_id: targetDomain.id })
        .eq("user_id", existing.user_id);
    }

    await admin.from("domain_change_history").insert({
      authorized_intern_id: id,
      enrollment_id: enr?.id ?? null,
      previous_domain_id: existing.assigned_domain_id,
      new_domain_id: targetDomain.id,
      changed_by: actorId,
      reason: payload.reason || "Domain reassigned by administrator",
    });

    await logInternActivity({
      authorizedInternId: id,
      userId: existing.user_id,
      internId: existing.intern_id,
      eventType: "domain_changed",
      title: `Domain changed to ${targetDomain.name}`,
      description: `Previous domain: ${existing.domain?.name ?? "Unassigned"}. ${payload.reason ? `Reason: ${payload.reason}` : ""}`.trim(),
      actorId,
      actorType: "admin",
      metadata: {
        previous_domain_id: existing.assigned_domain_id,
        new_domain_id: targetDomain.id,
      },
    });

    await writeAuditLog({
      actorId,
      action: "authorized_intern.domain_changed",
      entityType: "authorized_intern",
      entityId: id,
      previousValues: { assigned_domain_id: existing.assigned_domain_id },
      updatedValues: { assigned_domain_id: targetDomain.id },
      reason: payload.reason,
    });

    return { intern: updated };
  }

  if (payload.action === "update_enrollment") {
    const nextStart = payload.official_start_date
      ? payload.official_start_date.slice(0, 10)
      : String(existing.official_start_date).slice(0, 10);
    const nextDuration = payload.program_duration_days ?? existing.program_duration_days;
    const nextEnd = payload.scheduled_end_date
      ? payload.scheduled_end_date.slice(0, 10)
      : computeScheduledEndDate(nextStart, nextDuration);

    const { data: updated, error } = await admin
      .from("authorized_interns")
      .update({
        official_start_date: nextStart,
        scheduled_end_date: nextEnd,
        program_duration_days: nextDuration,
        batch_name: payload.batch_name !== undefined ? payload.batch_name || null : existing.batch_name,
      })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);

    const enrollmentPatch: Record<string, unknown> = {
      official_start_date: `${nextStart}T00:00:00.000Z`,
      scheduled_end_date: `${nextEnd}T23:59:59.000Z`,
      program_duration_days: nextDuration,
      batch_name: updated.batch_name,
    };
    if (payload.enrollment_status) {
      enrollmentPatch.status = payload.enrollment_status;
    }

    await admin.from("enrollments").update(enrollmentPatch).eq("authorized_intern_id", id);

    await logInternActivity({
      authorizedInternId: id,
      userId: existing.user_id,
      internId: existing.intern_id,
      eventType: "enrollment_dates_updated",
      title: "Enrollment duration or dates updated",
      description: `${nextDuration} days (${nextStart} to ${nextEnd})${payload.enrollment_status ? ` • Status: ${payload.enrollment_status}` : ""}${payload.reason ? ` • Reason: ${payload.reason}` : ""}`,
      actorId,
      actorType: "admin",
    });

    await writeAuditLog({
      actorId,
      action: "authorized_intern.enrollment_updated",
      entityType: "authorized_intern",
      entityId: id,
      previousValues: {
        official_start_date: existing.official_start_date,
        scheduled_end_date: existing.scheduled_end_date,
        program_duration_days: existing.program_duration_days,
      },
      updatedValues: enrollmentPatch,
      reason: payload.reason,
    });

    return { intern: updated };
  }

  if (["suspend", "reactivate", "revoke", "archive"].includes(payload.action)) {
    const statusMap: Record<
      string,
      { authStatus: string; profileStatus: string; internProfileStatus: string; enrollmentStatus: string }
    > = {
      suspend: {
        authStatus: "suspended",
        profileStatus: "suspended",
        internProfileStatus: "suspended",
        enrollmentStatus: "suspended",
      },
      reactivate: {
        authStatus: existing.activated_at ? "active" : existing.approved_at ? "approved" : "draft",
        profileStatus: existing.activated_at ? "active" : "invited",
        internProfileStatus: existing.activated_at ? "active" : "pending_activation",
        enrollmentStatus: existing.activated_at ? "active" : "pending_activation",
      },
      revoke: {
        authStatus: "revoked",
        profileStatus: "suspended",
        internProfileStatus: "revoked",
        enrollmentStatus: "terminated",
      },
      archive: {
        authStatus: "archived",
        profileStatus: "suspended",
        internProfileStatus: "archived",
        enrollmentStatus: "withdrawn",
      },
    };

    const next = statusMap[payload.action];

    const { data: updated, error } = await admin
      .from("authorized_interns")
      .update({
        authorization_status: next.authStatus,
        suspended_at: payload.action === "suspend" ? nowIso : payload.action === "reactivate" ? null : existing.suspended_at,
        revoked_at: payload.action === "revoke" ? nowIso : existing.revoked_at,
        status_reason: payload.reason || null,
      })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);

    if (existing.user_id) {
      await admin
        .from("profiles")
        .update({ account_status: next.profileStatus })
        .eq("id", existing.user_id);

      await admin
        .from("intern_profiles")
        .update({
          status: next.internProfileStatus,
          suspended_at: payload.action === "suspend" ? nowIso : null,
          terminated_at: payload.action === "revoke" ? nowIso : null,
          suspension_reason: payload.reason || null,
        })
        .eq("user_id", existing.user_id);

      await createNotification({
        userId: existing.user_id,
        eventType: `intern_${payload.action}`,
        title: `Account Status: ${next.authStatus.toUpperCase()}`,
        message: payload.reason
          ? `Your portal access status changed to ${next.authStatus}: ${payload.reason}`
          : `Your portal access status changed to ${next.authStatus}.`,
        linkUrl: "/intern/dashboard",
      });
    }

    await admin
      .from("enrollments")
      .update({ status: next.enrollmentStatus })
      .eq("authorized_intern_id", id);

    // Revoke pending activation links on suspend/revoke/archive
    if (payload.action !== "reactivate") {
      await admin
        .from("account_invitations")
        .update({ used_at: nowIso })
        .eq("authorized_intern_id", id)
        .is("used_at", null);
    }

    await logInternActivity({
      authorizedInternId: id,
      userId: existing.user_id,
      internId: existing.intern_id,
      eventType: `account_${payload.action}`,
      title: `Account ${payload.action}d`,
      description: payload.reason || `Status set to ${next.authStatus}`,
      actorId,
      actorType: "admin",
    });

    await writeAuditLog({
      actorId,
      action: `authorized_intern.${payload.action}`,
      entityType: "authorized_intern",
      entityId: id,
      previousValues: { authorization_status: existing.authorization_status },
      updatedValues: { authorization_status: next.authStatus },
      reason: payload.reason,
    });

    return { intern: updated };
  }

  // Default: update_details
  const nextEmail = payload.email ? normalizeInternEmail(payload.email) : existing.email;
  if (nextEmail !== existing.email) {
    const { data: conflict } = await admin
      .from("authorized_interns")
      .select("id")
      .ilike("email", nextEmail)
      .neq("id", id)
      .maybeSingle();
    if (conflict) {
      throw Object.assign(new Error(`Email ${nextEmail} is already used by another authorized intern.`), {
        status: 409,
      });
    }
  }

  const { data: updated, error } = await admin
    .from("authorized_interns")
    .update({
      full_name: payload.full_name?.trim() || existing.full_name,
      email: nextEmail,
      phone: payload.phone !== undefined ? payload.phone.trim() || null : existing.phone,
      college_university:
        payload.college_university !== undefined
          ? payload.college_university.trim() || null
          : existing.college_university,
      course_degree:
        payload.course_degree !== undefined
          ? payload.course_degree.trim() || null
          : existing.course_degree,
      semester_year:
        payload.semester_year !== undefined
          ? payload.semester_year.trim() || null
          : existing.semester_year,
      google_form_reference_id:
        payload.google_form_reference_id !== undefined
          ? payload.google_form_reference_id.trim() || null
          : existing.google_form_reference_id,
      batch_name: payload.batch_name !== undefined ? payload.batch_name.trim() || null : existing.batch_name,
      admin_notes: payload.admin_notes !== undefined ? payload.admin_notes.trim() || null : existing.admin_notes,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  if (existing.user_id) {
    await admin
      .from("profiles")
      .update({
        full_name: updated.full_name,
        phone: updated.phone,
        college: updated.college_university,
        course: updated.course_degree,
        academic_year: updated.semester_year,
      })
      .eq("id", existing.user_id);
  }

  await logInternActivity({
    authorizedInternId: id,
    userId: existing.user_id,
    internId: existing.intern_id,
    eventType: "candidate_updated",
    title: "Candidate details updated",
    description: payload.reason || "Profile details edited by administrator.",
    actorId,
    actorType: "admin",
  });

  await writeAuditLog({
    actorId,
    action: "authorized_intern.updated",
    entityType: "authorized_intern",
    entityId: id,
    previousValues: { full_name: existing.full_name, email: existing.email },
    updatedValues: { full_name: updated.full_name, email: updated.email },
    reason: payload.reason,
  });

  return { intern: updated };
}
