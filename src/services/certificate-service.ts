import "server-only";
import crypto from "crypto";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { generateVerificationId } from "@/lib/ids";
import { createNotification, writeAuditLog } from "@/lib/auth/session";
import { buildBrandedEmailHtml, sendTransactionalEmail } from "@/emails/send-email";
import { generateCertificatePdfBuffer } from "@/lib/certificate-pdf";
import { evaluateProgramCompletionEligibility } from "@/services/phase4-completion-service";
import { getCompanySettings } from "@/services/offer-letter-service";
import { formatOfferLetterDate } from "@/lib/pdf/offer-letter-pdf";

export { generateCertificatePdfBuffer } from "@/lib/certificate-pdf";

export function resolveVerificationBaseUrl(options?: { allowLocalhostInProd?: boolean }): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000");

  const normalized = raw.replace(/\/$/, "");
  const isProd = process.env.NODE_ENV === "production" && !options?.allowLocalhostInProd;
  if (isProd && /localhost|127\.0\.0\.1/i.test(normalized)) {
    throw new Error(
      "Production certificate issuance blocked: NEXT_PUBLIC_APP_URL cannot be localhost in production."
    );
  }
  return normalized;
}

async function downloadCompanyAsset(storagePath: string | null): Promise<Uint8Array | null> {
  if (!storagePath) return null;
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin.storage.from("company-assets").download(storagePath);
  if (error || !data) return null;
  return new Uint8Array(await data.arrayBuffer());
}

export async function issueCertificateIdempotent(params: {
  enrollmentId: string;
  actorId: string | null;
  mode?: "automatic" | "manual";
  reason?: string;
  forceReissue?: boolean;
  attachPdfToEmail?: boolean;
  allowLocalhostInProd?: boolean;
}) {
  const admin = createAdminSupabaseClient();
  const triggerMode = params.forceReissue ? "reissue" : params.mode ?? "manual";

  // 1. Check existing active certificate for idempotency
  const { data: existing } = await admin
    .from("certificates")
    .select("*")
    .eq("enrollment_id", params.enrollmentId)
    .in("status", ["issued", "reissued"])
    .maybeSingle();

  if (existing && !params.forceReissue) {
    return { certificate: existing, created: false };
  }

  // 2. Revalidate eligibility via Phase 4 centralized engine
  const report = await evaluateProgramCompletionEligibility(params.enrollmentId, params.actorId);
  if (!report) {
    throw new Error("Enrollment not found.");
  }

  const { data: completion } = await admin
    .from("program_completions")
    .select("*")
    .eq("enrollment_id", params.enrollmentId)
    .maybeSingle();

  if (
    !completion ||
    completion.completion_status === "completion_revoked" ||
    !report.certificateEligible
  ) {
    throw new Error(
      "Enrollment is not eligible for certificate issuance. All Phase 4 completion requirements must be verified first."
    );
  }

  // 3. Validate verification base URL (blocks localhost in production)
  const verificationBaseUrl = resolveVerificationBaseUrl({
    allowLocalhostInProd: params.allowLocalhostInProd,
  });

  // 4. Load enrollment, intern, domain, program, template, and company settings
  const [{ data: enrollment }, { data: authIntern }, settings] = await Promise.all([
    admin
      .from("enrollments")
      .select("*, student:profiles(full_name, email), domain:domains(name), program:programs(title, credential_type, duration_days)")
      .eq("id", params.enrollmentId)
      .single(),
    admin
      .from("authorized_interns")
      .select("id, intern_id, full_name, email")
      .eq("user_id", report.studentId)
      .maybeSingle(),
    getCompanySettings(),
  ]);

  if (!enrollment) throw new Error("Enrollment record missing.");

  const student = enrollment.student as { full_name: string; email: string };
  const domainObj = (Array.isArray(enrollment.domain) ? enrollment.domain[0] : enrollment.domain) as {
    name?: string;
  } | null;
  const program = enrollment.program as {
    title: string;
    credential_type: "project_training" | "supervised_internship";
    duration_days?: number;
  };

  const credentialType = report.snapshot.credential_type || program.credential_type;
  const { data: template } = await admin
    .from("certificate_templates")
    .select("*")
    .eq("credential_type", credentialType)
    .eq("is_active", true)
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!template) {
    throw new Error(`No approved published certificate template found for ${credentialType}.`);
  }

  if (template.require_signature_asset && !settings.signature_storage_path) {
    throw new Error("Approved signature image is required by this template before issuance.");
  }

  // 5. Create idempotent issuance job
  const idempotencyKey = `${params.enrollmentId}:${triggerMode}:v${existing ? (existing.version_number || 1) + 1 : 1}`;
  const { data: job } = await admin
    .from("certificate_issuance_jobs")
    .upsert(
      {
        enrollment_id: params.enrollmentId,
        idempotency_key: idempotencyKey,
        trigger_mode: triggerMode,
        status: "processing",
        triggered_by: params.actorId,
      },
      { onConflict: "idempotency_key" }
    )
    .select("*")
    .single();

  const issueYear = new Date().getUTCFullYear();
  const { data: certRefData, error: refErr } = await admin.rpc("next_certificate_reference", {
    p_year: issueYear,
  });
  if (refErr || !certRefData) {
    throw new Error("Failed to allocate unique certificate reference.");
  }

  const certificateReference = String(certRefData);
  const verificationId = generateVerificationId();
  const nowIso = new Date().toISOString();
  const nextVersion = existing ? (existing.version_number || 1) + 1 : 1;
  const durationLabel = `${enrollment.program_duration_days || program.duration_days || 30} Days`;

  // 6. Insert initial generation_pending record (or new row for reissue)
  let certRow;
  if (existing && params.forceReissue) {
    const { data: reissued, error: insErr } = await admin
      .from("certificates")
      .insert({
        verification_id: verificationId,
        certificate_reference: certificateReference,
        enrollment_id: enrollment.id,
        student_id: enrollment.student_id,
        program_id: enrollment.program_id,
        template_id: template.id,
        intern_id: authIntern?.intern_id ?? null,
        student_full_name: authIntern?.full_name ?? student.full_name,
        domain_name: domainObj?.name ?? "Assigned Domain",
        program_name: program.title,
        duration_label: durationLabel,
        credential_type: credentialType,
        official_start_date: enrollment.official_start_date,
        scheduled_end_date: enrollment.scheduled_end_date,
        actual_completion_date: completion.actual_completion_date || nowIso,
        issue_date: nowIso,
        signatory_name: template.signatory_name || settings.signatory_name || "Dev",
        signatory_title: template.signatory_title || settings.signatory_designation || "Head — Triwiilow",
        template_version: template.version || "v1.0",
        issuance_mode: triggerMode,
        version_number: nextVersion,
        status: "generation_pending",
        issued_by: params.actorId,
      })
      .select("*")
      .single();
    if (insErr || !reissued) throw new Error(insErr?.message || "Failed to initialize certificate.");
    certRow = reissued;
  } else {
    const { data: created, error: upErr } = await admin
      .from("certificates")
      .upsert(
        {
          verification_id: verificationId,
          certificate_reference: certificateReference,
          enrollment_id: enrollment.id,
          student_id: enrollment.student_id,
          program_id: enrollment.program_id,
          template_id: template.id,
          intern_id: authIntern?.intern_id ?? null,
          student_full_name: authIntern?.full_name ?? student.full_name,
          domain_name: domainObj?.name ?? "Assigned Domain",
          program_name: program.title,
          duration_label: durationLabel,
          credential_type: credentialType,
          official_start_date: enrollment.official_start_date,
          scheduled_end_date: enrollment.scheduled_end_date,
          actual_completion_date: completion.actual_completion_date || nowIso,
          issue_date: nowIso,
          signatory_name: template.signatory_name || settings.signatory_name || "Dev",
          signatory_title: template.signatory_title || settings.signatory_designation || "Head — Triwiilow",
          template_version: template.version || "v1.0",
          issuance_mode: triggerMode,
          version_number: nextVersion,
          status: "generation_pending",
          issued_by: params.actorId,
        },
        { onConflict: "enrollment_id" }
      )
      .select("*")
      .single();
    if (upErr || !created) throw new Error(upErr?.message || "Failed to initialize certificate.");
    certRow = created;
  }

  // 7. Render PDF & upload to private 'certificates' bucket
  let pdfBuffer: Buffer;
  try {
    const [sigBytes, sealBytes] = await Promise.all([
      settings.signature_enabled ? downloadCompanyAsset(settings.signature_storage_path) : null,
      template.seal_enabled && settings.seal_enabled
        ? downloadCompanyAsset(settings.seal_storage_path)
        : null,
    ]);

    pdfBuffer = await generateCertificatePdfBuffer({
      verification_id: certRow.verification_id,
      certificate_reference: certRow.certificate_reference,
      student_full_name: certRow.student_full_name,
      intern_id: certRow.intern_id,
      domain_name: certRow.domain_name,
      program_name: certRow.program_name,
      duration_label: certRow.duration_label,
      credential_type: certRow.credential_type,
      heading_text: template.heading_text,
      body_wording: template.body_wording,
      official_start_date: certRow.official_start_date,
      scheduled_end_date: certRow.scheduled_end_date,
      actual_completion_date: certRow.actual_completion_date,
      issue_date: certRow.issue_date,
      signatory_name: certRow.signatory_name,
      signatory_title: certRow.signatory_title,
      status: "issued",
      verificationBaseUrl,
      signatureImageBytes: sigBytes,
      sealImageBytes: sealBytes,
    });

    const storagePath = `certificates/${enrollment.id}/${certRow.id}/v${nextVersion}.pdf`;
    const { error: uploadErr } = await admin.storage
      .from("certificates")
      .upload(storagePath, pdfBuffer, {
        contentType: "application/pdf",
        upsert: true,
      });

    if (uploadErr) {
      throw new Error(`Private storage upload failed: ${uploadErr.message}`);
    }

    const checksum = crypto.createHash("sha256").update(pdfBuffer).digest("hex");
    const finalStatus = params.forceReissue ? "reissued" : "issued";

    const { data: finalized } = await admin
      .from("certificates")
      .update({
        storage_path: storagePath,
        file_size_bytes: pdfBuffer.length,
        file_checksum: checksum,
        generated_at: nowIso,
        status: finalStatus,
      })
      .eq("id", certRow.id)
      .select("*")
      .single();

    certRow = finalized ?? certRow;

    if (existing && params.forceReissue) {
      await admin
        .from("certificates")
        .update({
          status: "superseded",
          superseded_by_certificate_id: certRow.id,
        })
        .eq("id", existing.id);
    }

    if (job?.id) {
      await admin
        .from("certificate_issuance_jobs")
        .update({ status: "succeeded", certificate_id: certRow.id })
        .eq("id", job.id);
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "PDF generation failed";
    await Promise.all([
      admin.from("certificates").update({ status: "generation_failed" }).eq("id", certRow.id),
      job?.id
        ? admin
            .from("certificate_issuance_jobs")
            .update({ status: "failed", certificate_id: certRow.id, error_message: msg })
            .eq("id", job.id)
        : Promise.resolve(),
    ]);
    throw err;
  }

  // 8. Record version, history, enrollment milestone, notifications & audit logs
  await Promise.all([
    admin.from("certificate_versions").upsert(
      {
        certificate_id: certRow.id,
        version_number: nextVersion,
        student_full_name: certRow.student_full_name,
        program_name: certRow.program_name,
        domain_name: certRow.domain_name,
        duration_label: certRow.duration_label,
        official_start_date: certRow.official_start_date,
        scheduled_end_date: certRow.scheduled_end_date,
        actual_completion_date: certRow.actual_completion_date,
        issue_date: certRow.issue_date,
        signatory_name: certRow.signatory_name,
        signatory_title: certRow.signatory_title,
        template_version: certRow.template_version,
        storage_path: certRow.storage_path,
        file_size_bytes: certRow.file_size_bytes,
        file_checksum: certRow.file_checksum,
        status: certRow.status,
        reason: params.reason || "Official certificate issuance",
        changed_by: params.actorId,
      },
      { onConflict: "certificate_id,version_number" }
    ),
    admin.from("certificate_status_history").insert({
      certificate_id: certRow.id,
      previous_status: "generation_pending",
      new_status: certRow.status,
      changed_by: params.actorId,
      reason: params.reason || "Issued after verified completion",
    }),
    admin.from("certificate_events").insert({
      certificate_id: certRow.id,
      event_type: params.forceReissue ? "reissued" : "issued",
      actor_id: params.actorId,
      reason: params.reason || "Issued after verified completion",
    }),
    admin
      .from("enrollments")
      .update({
        completion_status: "certificate_issued",
        certificate_issue_date: nowIso,
      })
      .eq("id", enrollment.id),
    createNotification({
      userId: enrollment.student_id,
      eventType: "certificate_issued",
      title: "Your Triwiilow Certificate Is Ready!",
      message: `Certificate ${certRow.certificate_reference} has been issued and is ready in your portal.`,
      linkUrl: "/intern/certificates",
    }),
    writeAuditLog({
      actorId: params.actorId,
      action: params.forceReissue ? "certificate.reissued" : "certificate.issued",
      entityType: "certificate",
      entityId: certRow.id,
      updatedValues: {
        certificate_reference: certRow.certificate_reference,
        verification_id: certRow.verification_id,
        version_number: nextVersion,
      },
      reason: params.reason ?? null,
    }),
  ]);

  // 9. Send branded Gmail SMTP email (failure does NOT invalidate issued certificate)
  const recipientEmail = authIntern?.email ?? student.email;
  const recipientName = authIntern?.full_name ?? student.full_name;
  const verifyUrl = `${verificationBaseUrl}/verify/${certRow.verification_id}`;
  const portalUrl = `${verificationBaseUrl}/intern/certificates`;

  try {
    const emailRes = await sendTransactionalEmail({
      to: recipientEmail,
      template: "certificate_issued",
      subject: "Congratulations! Your Triwiilow Certificate Is Ready",
      idempotencyKey: `cert-issued:${certRow.id}:v${nextVersion}`,
      attachments: params.attachPdfToEmail
        ? [
            {
              filename: `${certRow.certificate_reference}.pdf`,
              content: pdfBuffer,
              contentType: "application/pdf",
            },
          ]
        : undefined,
      html: buildBrandedEmailHtml(
        "Congratulations! Your Triwiilow Certificate Is Ready",
        `<p>Dear ${recipientName},</p>
         <p>Congratulations on successfully completing your <strong>${certRow.domain_name}</strong> program at Triwiilow.</p>
         <p>Your completion has been verified, and your official certificate is now available.</p>
         <p><strong>Intern ID:</strong> ${certRow.intern_id ?? "N/A"}<br/>
         <strong>Program:</strong> ${certRow.program_name}<br/>
         <strong>Certificate ID:</strong> ${certRow.certificate_reference}<br/>
         <strong>Completion Date:</strong> ${formatOfferLetterDate(certRow.actual_completion_date)}</p>
         <p>You can access your certificate through the private Triwiilow Intern Portal:</p>
         <p><strong>Download Certificate:</strong> <a href="${portalUrl}" style="color:#4285F4;">${portalUrl}</a><br/>
         <strong>Verify Certificate:</strong> <a href="${verifyUrl}" style="color:#34A853;">${verifyUrl}</a></p>
         <p style="margin-top:20px;">Best regards,<br/><strong>Dev</strong><br/>Head — Triwiilow<br/><em>Build. Learn. Create. Grow.</em></p>`
      ),
    });

    const accepted =
      emailRes.status === "sent" || emailRes.status === "accepted_by_provider";
    await admin
      .from("certificates")
      .update({
        email_sent_at: accepted ? new Date().toISOString() : null,
        email_status: accepted ? "smtp_accepted" : emailRes.status,
      })
      .eq("id", certRow.id);
  } catch {
    await admin
      .from("certificates")
      .update({ email_status: "failed" })
      .eq("id", certRow.id);
  }

  return { certificate: certRow, created: true };
}


export async function correctAndReissueCertificate(params: {
  certificateId: string;
  actorId: string;
  reason: string;
  studentFullName?: string;
  programName?: string;
  domainName?: string;
  officialStartDate?: string;
  scheduledEndDate?: string;
  signatoryName?: string;
  signatoryTitle?: string;
}) {
  const admin = createAdminSupabaseClient();
  if (!params.reason.trim()) {
    throw new Error("A documented reason is required for certificate correction/reissuance.");
  }

  const { data: cert } = await admin
    .from("certificates")
    .select("*")
    .eq("id", params.certificateId)
    .maybeSingle();

  if (!cert) throw new Error("Certificate not found.");

  // Update authorized profile/enrollment snapshot only if explicitly corrected, then reissue new version
  if (params.studentFullName?.trim()) {
    await admin
      .from("authorized_interns")
      .update({ full_name: params.studentFullName.trim() })
      .eq("user_id", cert.student_id);
  }
  if (params.officialStartDate || params.scheduledEndDate) {
    await admin
      .from("enrollments")
      .update({
        ...(params.officialStartDate ? { official_start_date: params.officialStartDate } : {}),
        ...(params.scheduledEndDate ? { scheduled_end_date: params.scheduledEndDate } : {}),
      })
      .eq("id", cert.enrollment_id);
  }

  return issueCertificateIdempotent({
    enrollmentId: cert.enrollment_id,
    actorId: params.actorId,
    forceReissue: true,
    reason: params.reason.trim(),
  });
}

export async function revokeCertificate(params: {
  certificateId: string;
  actorId: string;
  reason: string;
}) {
  const admin = createAdminSupabaseClient();
  if (!params.reason.trim()) {
    throw new Error("Revocation reason is required.");
  }

  const { data: cert } = await admin
    .from("certificates")
    .select("*")
    .eq("id", params.certificateId)
    .maybeSingle();

  if (!cert) throw new Error("Certificate not found.");

  const nowIso = new Date().toISOString();
  await Promise.all([
    admin
      .from("certificates")
      .update({
        status: "revoked",
        revoked_at: nowIso,
        revocation_reason: params.reason.trim(),
      })
      .eq("id", cert.id),
    admin.from("certificate_revocations").insert({
      certificate_id: cert.id,
      revoked_by: params.actorId,
      reason: params.reason.trim(),
      revoked_at: nowIso,
    }),
    admin.from("certificate_status_history").insert({
      certificate_id: cert.id,
      previous_status: cert.status,
      new_status: "revoked",
      changed_by: params.actorId,
      reason: params.reason.trim(),
    }),
    admin.from("certificate_events").insert({
      certificate_id: cert.id,
      event_type: "revoked",
      actor_id: params.actorId,
      reason: params.reason.trim(),
    }),
    createNotification({
      userId: cert.student_id,
      eventType: "certificate_revoked",
      title: "Certificate Revoked",
      message: `Certificate ${cert.certificate_reference || cert.verification_id} was revoked. Reason: ${params.reason.trim()}`,
      linkUrl: "/intern/certificates",
    }),
    writeAuditLog({
      actorId: params.actorId,
      action: "certificate.revoked",
      entityType: "certificate",
      entityId: cert.id,
      reason: params.reason.trim(),
    }),
  ]);

  return { revoked: true, certificateId: cert.id };
}
