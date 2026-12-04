import { NextResponse } from "next/server";

export const runtime = "nodejs";
import { getAuthenticatedContext, hasPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getCompanySettings } from "@/services/offer-letter-service";
import {
  buildBrandedEmailHtml,
  getActiveEmailProvider,
  isBrevoHttpConfigured,
  isBrevoSmtpConfigured,
  isGmailSmtpConfigured,
  isResendConfigured,
  sendTransactionalEmail,
} from "@/emails/send-email";
import { formatOfferLetterDate, generateOfferLetterPdf } from "@/lib/pdf/offer-letter-pdf";

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!hasPermission(ctx, "settings.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const settings = await getCompanySettings();
  return NextResponse.json({
    settings,
    providerStatus: {
      activeProvider: getActiveEmailProvider(),
      gmailSmtpConfigured: isGmailSmtpConfigured(),
      resendConfigured: isResendConfigured(),
      brevoHttpConfigured: isBrevoHttpConfigured(),
      brevoSmtpConfigured: isBrevoSmtpConfigured(),
      emailFrom: process.env.EMAIL_FROM || `${settings.sender_display_name} <${settings.sender_email}>`,
    },
  });
}

export async function PATCH(req: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!hasPermission(ctx, "settings.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const allowed = [
    "company_name",
    "tagline",
    "website",
    "contact_email",
    "support_email",
    "sender_display_name",
    "sender_email",
    "signatory_name",
    "signatory_designation",
    "signature_enabled",
    "seal_enabled",
    "default_program_mode",
    "email_provider",
  ];

  const updates: Record<string, unknown> = { updated_by: ctx.userId };
  for (const key of allowed) {
    if (key in body) updates[key] = body[key];
  }

  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("company_settings")
    .update(updates)
    .eq("singleton_key", "default")
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ settings: data });
}

export async function POST(req: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!hasPermission(ctx, "settings.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData();
    const assetType = String(formData.get("assetType") || "signature");
    const file = formData.get("file") as File | null;
    if (!file) return NextResponse.json({ error: "Missing file" }, { status: 400 });

    const buf = Buffer.from(await file.arrayBuffer());
    const ext = file.type.includes("png") ? "png" : "jpg";
    const path = `${assetType}-${Date.now()}.${ext}`;
    const admin = createAdminSupabaseClient();
    const { error: upErr } = await admin.storage
      .from("company-assets")
      .upload(path, buf, { contentType: file.type, upsert: true });

    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

    const col = assetType === "seal" ? "seal_storage_path" : "signature_storage_path";
    await admin
      .from("company_settings")
      .update({ [col]: path, updated_by: ctx.userId })
      .eq("singleton_key", "default");

    return NextResponse.json({ uploaded: true, path });
  }

  const body = await req.json().catch(() => null);
  const action = body?.action;
  const settings = await getCompanySettings();

  if (action === "sample_pdf") {
    const pdfBuffer = await generateOfferLetterPdf({
      referenceNumber: `TRW/OL/${new Date().getUTCFullYear()}/000000`,
      issueDateFormatted: formatOfferLetterDate(new Date()),
      programType: "supervised_internship",
      companyName: settings.company_name,
      tagline: settings.tagline,
      website: settings.website,
      contactEmail: settings.contact_email,
      candidateName: "Sample Candidate Name",
      candidateEmail: "candidate@example.com",
      internId: `TRW-${new Date().getUTCFullYear()}-0000`,
      domainName: "Full Stack Web Development",
      programTitle: "Full Stack Web Development Program",
      durationDays: 45,
      startDateFormatted: formatOfferLetterDate(new Date()),
      endDateFormatted: formatOfferLetterDate(new Date(Date.now() + 45 * 86400000)),
      programMode: settings.default_program_mode,
      batchName: "Sample Cohort",
      terms: [
        "Participants must complete the assigned program requirements within the prescribed duration.",
        "All project submissions must be original and satisfy the applicable evaluation requirements.",
        "Portal credentials are confidential and must not be shared with another person.",
        "Completion credentials will be issued only after successful fulfillment of the applicable program and evaluation requirements.",
      ],
      signatoryName: settings.signatory_name,
      signatoryDesignation: settings.signatory_designation,
      signatureEnabled: settings.signature_enabled,
      sealEnabled: settings.seal_enabled,
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="Triwiilow_Sample_Offer_Letter.pdf"',
      },
    });
  }

  if (action === "test_email") {
    const to = String(body?.to || ctx.email).trim();
    const res = await sendTransactionalEmail({
      to,
      template: "admin_test_email",
      subject: `${settings.company_name} — Email Configuration Test`,
      from: `${settings.sender_display_name} <${settings.sender_email}>`,
      replyTo: settings.support_email,
      html: buildBrandedEmailHtml(
        "Email Delivery Test",
        `<p>This is a configuration verification email from <strong>${settings.company_name}</strong>.</p>`
      ),
      text: `This is a configuration verification email from ${settings.company_name}.`,
    });
    return NextResponse.json(res);
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
