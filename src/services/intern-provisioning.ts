import "server-only";
import crypto from "crypto";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { generateSecureToken, hashToken } from "@/lib/ids";
import { writeAuditLog, createNotification } from "@/lib/auth/session";
import { buildBrandedEmailHtml, sendTransactionalEmail } from "@/emails/send-email";
import { brandConfig } from "@/config/brand";
import { formatDate } from "@/lib/utils";

export async function provisionInternAccountIdempotent(params: {
  applicationId: string;
  actorId: string | null;
  paymentDate?: string | null;
}) {
  const admin = createAdminSupabaseClient();

  const { data: app, error: appErr } = await admin
    .from("applications")
    .select(
      "*, campaign:recruitment_campaigns(*), program:programs(*), domain:domains(id, name)"
    )
    .eq("id", params.applicationId)
    .single();

  if (appErr || !app) {
    throw new Error("Application not found for provisioning.");
  }

  if (!["paid", "waived"].includes(app.payment_status)) {
    throw new Error("Cannot provision intern account until payment or fee waiver is verified.");
  }

  const applicantEmail = (app.applicant_email || "").toLowerCase();
  if (!applicantEmail) {
    throw new Error("Application is missing a verified applicant email.");
  }

  // Idempotency check: if intern_profiles already exists for this application, return existing
  const { data: existingIntern } = await admin
    .from("intern_profiles")
    .select("*")
    .eq("application_id", app.id)
    .maybeSingle();

  if (existingIntern) {
    return {
      userId: existingIntern.user_id,
      internId: existingIntern.intern_id,
      alreadyProvisioned: true,
    };
  }

  // 1. Check if auth/profile already exists for applicantEmail
  const { data: existingProfile } = await admin
    .from("profiles")
    .select("id")
    .eq("email", applicantEmail)
    .maybeSingle();

  let userId = existingProfile?.id;
  const tempPasswordEnabled = process.env.ENABLE_TEMP_PASSWORD_ONBOARDING === "true";
  const initialRandomPassword = crypto.randomBytes(18).toString("base64url");

  if (!userId) {
    const { data: createdAuth, error: authErr } = await admin.auth.admin.createUser({
      email: applicantEmail,
      password: initialRandomPassword,
      email_confirm: true,
      user_metadata: {
        full_name: app.applicant_name || "Intern",
        phone: app.applicant_phone,
        college: app.college,
        course: app.course,
        academic_year: app.semester,
        consent_terms: true,
        consent_privacy: true,
      },
    });

    if (authErr || !createdAuth.user) {
      throw new Error(authErr?.message || "Could not provision auth account.");
    }
    userId = createdAuth.user.id;
  }

  await admin
    .from("profiles")
    .update({
      full_name: app.applicant_name || "Intern",
      phone: app.applicant_phone,
      college: app.college,
      course: app.course,
      academic_year: app.semester,
      github_url: app.github_url,
      linkedin_url: app.linkedin_url,
      account_type: "student",
      account_status: "active",
      email_verified_at: app.email_verified_at || new Date().toISOString(),
    })
    .eq("id", userId);

  // 2. Generate collision-safe Intern ID via DB sequence (TRW-YYYY-XXXXXX)
  let internId: string | null = null;
  const { data: existingInternByUser } = await admin
    .from("intern_profiles")
    .select("intern_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (existingInternByUser?.intern_id) {
    internId = existingInternByUser.intern_id;
  } else {
    const { data: genId, error: seqErr } = await admin.rpc("generate_intern_id", {
      target_year: new Date().getFullYear(),
    });
    if (seqErr || !genId) {
      throw new Error("Could not generate unique Intern ID.");
    }
    internId = String(genId);

    const { error: ipErr } = await admin.from("intern_profiles").insert({
      user_id: userId,
      intern_id: internId,
      campaign_id: app.campaign_id,
      application_id: app.id,
      account_status: "pending_activation",
      activation_required: true,
      must_change_password: true,
      temp_password_expires_at: tempPasswordEnabled
        ? new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString()
        : null,
    });
    if (ipErr) throw new Error(ipErr.message);
  }

  // 3. Ensure enrollment exists with configured start mode (fixed_batch vs individual_activation)
  const program = app.program as { id: string; title: string; duration_days: number; required_projects_count: number; active_version_id: string | null };
  const campaign = app.campaign as { start_mode?: string; program_start_date?: string | null; duration_days?: number } | null;

  const { data: existingEnrollment } = await admin
    .from("enrollments")
    .select("*")
    .eq("student_id", userId)
    .eq("program_id", program.id)
    .in("status", ["not_started", "active", "paused"])
    .maybeSingle();

  let enrollment = existingEnrollment;
  if (!enrollment && program.active_version_id) {
    const now = new Date();
    const startDate =
      campaign?.start_mode === "fixed_batch" && campaign.program_start_date
        ? new Date(campaign.program_start_date)
        : now;
    const durationDays = campaign?.duration_days ?? program.duration_days;
    const endDate = new Date(startDate.getTime() + durationDays * 24 * 60 * 60 * 1000);

    const { data: createdEnr, error: enrErr } = await admin
      .from("enrollments")
      .insert({
        student_id: userId,
        application_id: app.id,
        campaign_id: app.campaign_id,
        program_id: program.id,
        program_version_id: program.active_version_id,
        domain_id: app.domain_id,
        status: "active",
        payment_date: params.paymentDate || now.toISOString(),
        enrollment_created_at: now.toISOString(),
        official_start_date: startDate.toISOString(),
        scheduled_end_date: endDate.toISOString(),
        required_projects_count: program.required_projects_count,
      })
      .select("*")
      .single();

    if (enrErr) throw new Error(enrErr.message);
    enrollment = createdEnr;

    const { data: progProjects } = await admin
      .from("program_projects")
      .select("project_id, project_version_id, is_mandatory")
      .eq("program_version_id", program.active_version_id);

    if (progProjects && progProjects.length > 0) {
      await admin.from("enrollment_projects").insert(
        progProjects.map((pp) => ({
          enrollment_id: createdEnr.id,
          student_id: userId,
          project_id: pp.project_id,
          project_version_id: pp.project_version_id,
          is_mandatory: pp.is_mandatory,
          status: "available",
        }))
      );
    }
  }

  // 4. Create single-use expiring activation link (72h)
  const rawActivationToken = generateSecureToken(24);
  await admin.from("account_invitations").insert({
    user_id: userId,
    intern_id: internId,
    application_id: app.id,
    token_hash: hashToken(rawActivationToken),
    expires_at: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
  });

  // 5. Link application -> student & update status
  await admin
    .from("applications")
    .update({ student_id: userId, status: "account_created" })
    .eq("id", app.id);

  await admin.from("application_status_history").insert({
    application_id: app.id,
    previous_status: app.status,
    new_status: "account_created",
    changed_by: params.actorId,
    notes: `Provisioned Intern ID ${internId}`,
  });

  await writeAuditLog({
    actorId: params.actorId,
    action: "intern.account_provisioned",
    entityType: "intern_profile",
    entityId: userId,
    updatedValues: { intern_id: internId, application_id: app.id },
  });

  await createNotification({
    userId,
    eventType: "program_started",
    title: `Welcome to ${brandConfig.name} (${internId})`,
    message: `Your account is provisioned. Complete password setup to access ${program.title}.`,
    linkUrl: "/dashboard/projects",
  });

  // 6. Send branded Welcome & Activation Email (idempotent!)
  const internBaseUrl = brandConfig.urls.intern.replace(/\/$/, "");
  const activationUrl = `${internBaseUrl}/intern/activate?token=${rawActivationToken}`;
  const portalLoginUrl = `${internBaseUrl}/intern/login`;
  const domainName = (app.domain as { name?: string } | null)?.name ?? "Selected Domain";

  await sendTransactionalEmail({
    to: applicantEmail,
    template: "welcome",
    subject: `Welcome to ${brandConfig.name} — Your Program Access Is Ready`,
    idempotencyKey: `welcome_intern:${app.id}`,
    html: buildBrandedEmailHtml(
      `Welcome to ${brandConfig.name} — Your Program Access Is Ready`,
      `<p>Hi ${app.applicant_name || "Intern"},</p>
       <p>Your enrollment and private intern portal account have been provisioned.</p>
       <ul>
         <li><strong>Intern ID:</strong> ${internId}</li>
         <li><strong>Program:</strong> ${program.title}</li>
         <li><strong>Selected Domain:</strong> ${domainName}</li>
         <li><strong>Official Start Date:</strong> ${formatDate(enrollment?.official_start_date)}</li>
         <li><strong>Scheduled End Date:</strong> ${formatDate(enrollment?.scheduled_end_date)}</li>
         <li><strong>Portal URL:</strong> <a href="${portalLoginUrl}">${portalLoginUrl}</a></li>
       </ul>
       ${
         tempPasswordEnabled
           ? `<p><strong>Temporary Password (Expires in 72h):</strong> <code>${initialRandomPassword}</code> — You will be required to change this immediately on first login.</p>`
           : ""
       }
       <p style="margin-top:16px;">
         <a href="${activationUrl}" style="display:inline-block;padding:12px 20px;background:#EA4335;color:#fff;text-decoration:none;border-radius:8px;font-weight:700;">
           Activate Account & Set Password →
         </a>
       </p>
       <p style="font-size:12px;color:#666666;">This single-use activation link expires in 72 hours. After activating, sign in with your Intern ID (<strong>${internId}</strong>) and your chosen password.</p>`
    ),
    payload: { internId, applicationId: app.id },
  });

  return {
    userId,
    internId,
    activationUrl,
    alreadyProvisioned: false,
  };
}
