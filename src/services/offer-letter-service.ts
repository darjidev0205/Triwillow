import "server-only";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { brandConfig } from "@/config/brand";
import {
  formatOfferLetterDate,
  generateOfferLetterPdf,
  type OfferLetterPdfData,
} from "@/lib/pdf/offer-letter-pdf";

export interface CompanySettingsRecord {
  company_name: string;
  tagline: string;
  website: string;
  contact_email: string;
  support_email: string;
  sender_display_name: string;
  sender_email: string;
  signatory_name: string;
  signatory_designation: string;
  signature_storage_path: string | null;
  seal_storage_path: string | null;
  signature_enabled: boolean;
  seal_enabled: boolean;
  default_program_mode: string;
  email_provider: string;
}

export async function getCompanySettings(): Promise<CompanySettingsRecord> {
  const admin = createAdminSupabaseClient();
  const { data } = await admin
    .from("company_settings")
    .select("*")
    .eq("singleton_key", "default")
    .maybeSingle();

  return {
    company_name: data?.company_name || brandConfig.name,
    tagline: data?.tagline || brandConfig.tagline,
    website: data?.website || "https://triwillo.in",
    contact_email: data?.contact_email || "hello@triwillo.in",
    support_email: data?.support_email || "support@triwillo.in",
    sender_display_name: data?.sender_display_name || "Triwiilow — Internship Team",
    sender_email: data?.sender_email || "internships@triwillo.in",
    signatory_name: data?.signatory_name || "Dev",
    signatory_designation: data?.signatory_designation || "Head — Triwiilow",
    signature_storage_path: data?.signature_storage_path ?? null,
    seal_storage_path: data?.seal_storage_path ?? null,
    signature_enabled: Boolean(data?.signature_enabled),
    seal_enabled: Boolean(data?.seal_enabled),
    default_program_mode: data?.default_program_mode || "Remote / Online",
    email_provider: data?.email_provider || "resend",
  };
}

async function downloadCompanyAsset(storagePath: string | null): Promise<Uint8Array | null> {
  if (!storagePath) return null;
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin.storage.from("company-assets").download(storagePath);
  if (error || !data) return null;
  const ab = await data.arrayBuffer();
  return new Uint8Array(ab);
}

export async function generateOrGetOfferLetterForIntern(params: {
  authorizedInternId: string;
  actorId: string;
  forceReissue?: boolean;
  reason?: string;
}) {
  const admin = createAdminSupabaseClient();

  const [{ data: intern }, settings] = await Promise.all([
    admin
      .from("authorized_interns")
      .select("*, domain:domains(id, name, slug, accent_color)")
      .eq("id", params.authorizedInternId)
      .maybeSingle(),
    getCompanySettings(),
  ]);

  if (!intern) {
    throw Object.assign(new Error("Authorized intern record not found."), { status: 404 });
  }

  const domainObj = (Array.isArray(intern.domain) ? intern.domain[0] : intern.domain) as {
    id?: string;
    name?: string;
  } | null;

  const [{ data: enrollment }, { data: program }] = await Promise.all([
    admin
      .from("enrollments")
      .select("id, program_id, official_start_date, scheduled_end_date, program_duration_days, batch_name")
      .eq("authorized_intern_id", intern.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    domainObj?.id
      ? admin
          .from("programs")
          .select("id, title, credential_type")
          .eq("domain_id", domainObj.id)
          .is("deleted_at", null)
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  // Check if an active offer letter already exists and we are not reissuing
  const { data: existingLetter } = await admin
    .from("offer_letters")
    .select("*")
    .eq("authorized_intern_id", intern.id)
    .in("document_status", ["generated", "issued"])
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existingLetter && !params.forceReissue) {
    const pdfBuffer = await getOfferLetterPdfBuffer(existingLetter.id);
    return {
      offerLetter: existingLetter,
      pdfBuffer,
      reused: true,
    };
  }

  const programType: "supervised_internship" | "project_training" =
    program?.credential_type === "project_training"
      ? "project_training"
      : "supervised_internship";

  const { data: template } = await admin
    .from("offer_letter_templates")
    .select("*")
    .eq("program_type", programType)
    .eq("is_active", true)
    .eq("is_approved", true)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: refData, error: refErr } = await admin.rpc("generate_offer_letter_reference");
  if (refErr || !refData) {
    throw new Error(`Unable to generate offer letter reference: ${refErr?.message}`);
  }
  const referenceNumber = String(refData);
  const issueDateIso = new Date().toISOString().slice(0, 10);

  const startDateRaw = enrollment?.official_start_date || intern.official_start_date;
  const endDateRaw = enrollment?.scheduled_end_date || intern.scheduled_end_date;
  const durationDays = enrollment?.program_duration_days || intern.program_duration_days || 30;
  const domainName = domainObj?.name || "Assigned Program Track";
  const programTitle = program?.title || `${domainName} Program`;
  const batchName = enrollment?.batch_name || intern.batch_name || "Standard Cohort";
  const internIdStr = intern.intern_id || "PENDING";

  const terms: string[] = Array.isArray(template?.terms_items)
    ? (template.terms_items as string[])
    : [
        "Participants must complete the assigned program requirements within the prescribed duration.",
        "All project submissions must be original and satisfy the applicable evaluation requirements.",
        "Participants must maintain professional conduct, confidentiality, and responsible use of company resources.",
        "Portal credentials are confidential and must not be shared with another person.",
        "Completion credentials will be issued only after successful fulfillment of the applicable program and evaluation requirements.",
        "Payment or enrollment alone does not guarantee a completion certificate.",
        "Participation does not guarantee employment, permanent placement, or future hiring.",
        "Any applicable program fees, cancellation conditions and refund terms must match the terms disclosed to the candidate before enrollment.",
      ];

  const introParagraph = (
    template?.body_intro ||
    "We are pleased to offer you a position in the {{domain_name}} program at Triwiilow. This program is designed to develop practical knowledge and professional skills through structured projects, learning activities, and appropriate evaluation. Your program details are provided below."
  ).replaceAll("{{domain_name}}", domainName);

  const [sigBytes, sealBytes] = await Promise.all([
    settings.signature_enabled ? downloadCompanyAsset(settings.signature_storage_path) : Promise.resolve(null),
    settings.seal_enabled ? downloadCompanyAsset(settings.seal_storage_path) : Promise.resolve(null),
  ]);

  const pdfData: OfferLetterPdfData = {
    referenceNumber,
    issueDateFormatted: formatOfferLetterDate(issueDateIso),
    programType,
    heading: template?.heading,
    companyName: settings.company_name,
    tagline: settings.tagline,
    website: settings.website,
    contactEmail: settings.contact_email,
    candidateName: intern.full_name,
    candidateEmail: intern.email,
    internId: internIdStr,
    domainName,
    programTitle,
    durationDays,
    startDateFormatted: formatOfferLetterDate(startDateRaw),
    endDateFormatted: formatOfferLetterDate(endDateRaw),
    programMode: settings.default_program_mode,
    batchName,
    introParagraph,
    terms,
    closingText: template?.closing_text,
    signatoryName: settings.signatory_name,
    signatoryDesignation: settings.signatory_designation,
    signatureEnabled: settings.signature_enabled,
    signatureImageBytes: sigBytes,
    sealEnabled: settings.seal_enabled,
    sealImageBytes: sealBytes,
  };

  const pdfBuffer = await generateOfferLetterPdf(pdfData);
  const safeRef = referenceNumber.replaceAll("/", "-");
  const storagePath = `${internIdStr}/${safeRef}.pdf`;

  const { error: uploadErr } = await admin.storage
    .from("offer-letters")
    .upload(storagePath, pdfBuffer, {
      contentType: "application/pdf",
      upsert: true,
    });

  if (uploadErr) {
    throw new Error(`Failed to store offer letter PDF: ${uploadErr.message}`);
  }

  let nextVersion = 1;
  if (existingLetter && params.forceReissue) {
    nextVersion = (existingLetter.version_number ?? 1) + 1;
    await admin
      .from("offer_letters")
      .update({ document_status: "superseded" })
      .eq("id", existingLetter.id);
  }

  const { data: createdLetter, error: insErr } = await admin
    .from("offer_letters")
    .insert({
      reference_number: referenceNumber,
      authorized_intern_id: intern.id,
      enrollment_id: enrollment?.id ?? null,
      intern_id: internIdStr,
      template_id: template?.id ?? null,
      template_version: template?.version ?? 1,
      version_number: nextVersion,
      parent_letter_id: existingLetter?.id ?? null,
      document_status: "generated",
      candidate_snapshot: pdfData,
      terms_snapshot: terms,
      pdf_storage_path: storagePath,
      issue_date: issueDateIso,
      issued_by: params.actorId,
    })
    .select("*")
    .single();

  if (insErr || !createdLetter) {
    throw new Error(`Failed to persist offer letter record: ${insErr?.message}`);
  }

  await admin.from("offer_letter_versions").insert({
    offer_letter_id: createdLetter.id,
    version_number: nextVersion,
    reference_number: referenceNumber,
    candidate_snapshot: pdfData,
    terms_snapshot: terms,
    pdf_storage_path: storagePath,
    reason: params.reason || (params.forceReissue ? "Reissued corrected offer letter" : "Initial generation"),
    created_by: params.actorId,
  });

  await admin.from("offer_letter_events").insert({
    offer_letter_id: createdLetter.id,
    authorized_intern_id: intern.id,
    event_type: params.forceReissue ? "reissued" : "generated",
    actor_id: params.actorId,
    metadata: {
      reference_number: referenceNumber,
      version_number: nextVersion,
    },
  });

  return {
    offerLetter: createdLetter,
    pdfBuffer,
    reused: false,
  };
}

export async function getOfferLetterPdfBuffer(offerLetterId: string): Promise<Buffer> {
  const admin = createAdminSupabaseClient();
  const { data: letter } = await admin
    .from("offer_letters")
    .select("*")
    .eq("id", offerLetterId)
    .maybeSingle();

  if (!letter) {
    throw Object.assign(new Error("Offer letter not found."), { status: 404 });
  }

  if (letter.pdf_storage_path) {
    const { data, error } = await admin.storage
      .from("offer-letters")
      .download(letter.pdf_storage_path);
    if (!error && data) {
      const ab = await data.arrayBuffer();
      return Buffer.from(ab);
    }
  }

  // Fallback deterministic regeneration from stored snapshot
  const snap = letter.candidate_snapshot as unknown as OfferLetterPdfData;
  return generateOfferLetterPdf(snap);
}

export async function voidOfferLetter(offerLetterId: string, actorId: string, reason: string) {
  const admin = createAdminSupabaseClient();
  const { data: letter, error } = await admin
    .from("offer_letters")
    .update({
      document_status: "voided",
      void_reason: reason,
    })
    .eq("id", offerLetterId)
    .select("*")
    .single();

  if (error || !letter) {
    throw Object.assign(new Error("Failed to void offer letter."), { status: 400 });
  }

  await admin.from("offer_letter_events").insert({
    offer_letter_id: letter.id,
    authorized_intern_id: letter.authorized_intern_id,
    event_type: "voided",
    actor_id: actorId,
    metadata: { reason },
  });

  return letter;
}

export function buildOnboardingEmailContent(params: {
  candidateName: string;
  email: string;
  internId: string;
  domainName: string;
  durationDays: number;
  startDateFormatted: string;
  endDateFormatted: string;
  batchName: string;
  portalLoginUrl: string;
  activationUrl: string;
  tempPassword?: string | null;
  signatoryName: string;
  signatoryDesignation: string;
  companyName: string;
  tagline: string;
  supportEmail: string;
}) {
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;background:#F8F9FA;padding:32px 16px;color:#171717;">
      <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E7EB;border-radius:10px;overflow:hidden;">
        <div style="height:4px;background:linear-gradient(90deg,#EA4335 25%,#4285F4 25%,#4285F4 50%,#34A853 50%,#34A853 75%,#FBBC05 75%);"></div>
        <div style="padding:28px;">
          <p style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#666666;">
            ${params.companyName} &bull; ${params.tagline}
          </p>
          <h1 style="margin:0 0 16px;font-size:20px;font-weight:700;color:#171717;">
            Welcome to ${params.companyName}
          </h1>
          <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#374151;">
            Dear ${params.candidateName},
          </p>
          <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#374151;">
            Congratulations! We are pleased to welcome you to the <strong>${params.domainName}</strong> program at ${params.companyName}.
            Your official program offer or enrollment letter is attached to this email.
          </p>
          <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#374151;">
            Please review the attached document and complete your account setup to access the private intern portal.
          </p>

          <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:13px;">
            <tr><td style="padding:7px 10px;border:1px solid #E5E7EB;font-weight:600;background:#F9FAFB;">Intern ID</td><td style="padding:7px 10px;border:1px solid #E5E7EB;font-family:monospace;font-weight:700;">${params.internId}</td></tr>
            <tr><td style="padding:7px 10px;border:1px solid #E5E7EB;font-weight:600;background:#F9FAFB;">Registered Email</td><td style="padding:7px 10px;border:1px solid #E5E7EB;">${params.email}</td></tr>
            <tr><td style="padding:7px 10px;border:1px solid #E5E7EB;font-weight:600;background:#F9FAFB;">Domain</td><td style="padding:7px 10px;border:1px solid #E5E7EB;">${params.domainName}</td></tr>
            <tr><td style="padding:7px 10px;border:1px solid #E5E7EB;font-weight:600;background:#F9FAFB;">Duration</td><td style="padding:7px 10px;border:1px solid #E5E7EB;">${params.durationDays} Days</td></tr>
            <tr><td style="padding:7px 10px;border:1px solid #E5E7EB;font-weight:600;background:#F9FAFB;">Start Date</td><td style="padding:7px 10px;border:1px solid #E5E7EB;">${params.startDateFormatted}</td></tr>
            <tr><td style="padding:7px 10px;border:1px solid #E5E7EB;font-weight:600;background:#F9FAFB;">End Date</td><td style="padding:7px 10px;border:1px solid #E5E7EB;">${params.endDateFormatted}</td></tr>
            <tr><td style="padding:7px 10px;border:1px solid #E5E7EB;font-weight:600;background:#F9FAFB;">Batch</td><td style="padding:7px 10px;border:1px solid #E5E7EB;">${params.batchName}</td></tr>
          </table>

          <p style="margin:16px 0 8px;font-size:13px;color:#374151;">
            <strong>Intern Portal:</strong> <a href="${params.portalLoginUrl}" style="color:#4285F4;">${params.portalLoginUrl}</a>
          </p>

          ${
            params.tempPassword
              ? `<div style="margin:12px 0;padding:12px;border:1px solid #FDE68A;background:#FFFBEB;font-size:13px;">
                   <strong>Temporary Password (expires in 48 hours):</strong> <code style="font-family:monospace;">${params.tempPassword}</code><br/>
                   You will be required to change your password immediately after your first login.
                 </div>`
              : `<div style="margin:18px 0;">
                   <a href="${params.activationUrl}" style="display:inline-block;background:#4285F4;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;padding:12px 22px;border-radius:6px;">
                     Activate Account &amp; Set Password
                   </a>
                 </div>`
          }

          <p style="margin:12px 0;font-size:12.5px;line-height:1.5;color:#4B5563;">
            Please complete your password setup before accessing the dashboard. Your account credentials are confidential and must not be shared.
            For any assistance, contact <a href="mailto:${params.supportEmail}" style="color:#4285F4;">${params.supportEmail}</a>.
          </p>

          <p style="margin:20px 0 0;font-size:13px;color:#171717;">
            Best regards,<br/>
            <strong>${params.signatoryName}</strong><br/>
            ${params.signatoryDesignation}<br/>
            <span style="color:#666666;font-size:12px;">${params.tagline}</span>
          </p>
        </div>
      </div>
    </div>
  `;

  const text = [
    `Dear ${params.candidateName},`,
    "",
    `Congratulations! We are pleased to welcome you to the ${params.domainName} program at ${params.companyName}.`,
    "Your official program offer or enrollment letter is attached to this email.",
    "Please review the document and complete your account setup to access the private intern portal.",
    "",
    "Your Program Details:",
    `Intern ID: ${params.internId}`,
    `Registered Email: ${params.email}`,
    `Domain: ${params.domainName}`,
    `Duration: ${params.durationDays} Days`,
    `Start Date: ${params.startDateFormatted}`,
    `End Date: ${params.endDateFormatted}`,
    `Batch: ${params.batchName}`,
    "",
    `Intern Portal: ${params.portalLoginUrl}`,
    params.tempPassword
      ? `Temporary Password (change required on first login): ${params.tempPassword}`
      : `Secure Account Activation: ${params.activationUrl}`,
    "",
    "Please complete your password setup before accessing the dashboard.",
    "Your account credentials are confidential and must not be shared.",
    `For any assistance, contact ${params.supportEmail}.`,
    "",
    "Best regards,",
    params.signatoryName,
    params.signatoryDesignation,
    params.tagline,
  ].join("\n");

  return { html, text };
}
