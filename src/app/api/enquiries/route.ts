import { NextResponse } from "next/server";
import { enquirySchema } from "@/validators/enquiry";
import { checkRateLimit, getClientIpHash } from "@/lib/rate-limit";
import { generateEnquiryReferenceId } from "@/lib/ids";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { buildBrandedEmailHtml, sendTransactionalEmail } from "@/emails/send-email";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const ipHash = getClientIpHash(request.headers);
  const limit = checkRateLimit(`enquiry:${ipHash}`, 5, 10 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many enquiry requests. Please wait a few minutes before trying again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const formData = await request.formData();
    const rawPayload = {
      full_name: String(formData.get("full_name") ?? ""),
      company_name: String(formData.get("company_name") ?? ""),
      email: String(formData.get("email") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      service_name: String(formData.get("service_name") ?? ""),
      project_description: String(formData.get("project_description") ?? ""),
      estimated_budget: String(formData.get("estimated_budget") ?? ""),
      expected_timeline: String(formData.get("expected_timeline") ?? ""),
      preferred_contact_method: String(formData.get("preferred_contact_method") ?? "email"),
      website_url_hp: String(formData.get("website_url_hp") ?? ""),
    };

    const parsed = enquirySchema.safeParse(rawPayload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid enquiry input." },
        { status: 400 }
      );
    }

    const attachmentFile = formData.get("attachment");
    if (attachmentFile instanceof File && attachmentFile.size > 0) {
      if (attachmentFile.size > MAX_ATTACHMENT_BYTES) {
        return NextResponse.json(
          { error: "Attachment exceeds the 5 MB limit." },
          { status: 400 }
        );
      }
      if (!ALLOWED_MIME_TYPES.has(attachmentFile.type)) {
        return NextResponse.json(
          { error: "Only PDF, PNG, JPG, and DOCX attachments are accepted." },
          { status: 400 }
        );
      }
    }

    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json(
        {
          error:
            "Database service is not configured yet. Please configure Supabase environment variables to persist enquiries.",
        },
        { status: 503 }
      );
    }

    const admin = createAdminSupabaseClient();
    const referenceId = generateEnquiryReferenceId();

    let attachmentPath: string | null = null;
    if (attachmentFile instanceof File && attachmentFile.size > 0) {
      const safeName = attachmentFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${referenceId}/${Date.now()}-${safeName}`;
      const buffer = Buffer.from(await attachmentFile.arrayBuffer());
      const { error: uploadErr } = await admin.storage
        .from("enquiry-attachments")
        .upload(path, buffer, {
          contentType: attachmentFile.type,
          upsert: false,
        });
      if (!uploadErr) {
        attachmentPath = path;
      }
    }

    // Match optional service_id
    const { data: matchedService } = await admin
      .from("services")
      .select("id")
      .ilike("title", parsed.data.service_name)
      .maybeSingle();

    // Upsert client record
    const { data: clientRow } = await admin
      .from("clients")
      .upsert(
        {
          full_name: parsed.data.full_name,
          company_name: parsed.data.company_name || null,
          email: parsed.data.email.toLowerCase(),
          phone: parsed.data.phone,
          status: "lead",
        },
        { onConflict: "email" }
      )
      .select("id")
      .single();

    const { error: insertErr } = await admin.from("service_enquiries").insert({
      reference_id: referenceId,
      client_id: clientRow?.id ?? null,
      full_name: parsed.data.full_name,
      company_name: parsed.data.company_name || null,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone,
      service_id: matchedService?.id ?? null,
      service_name: parsed.data.service_name,
      project_description: parsed.data.project_description,
      estimated_budget: parsed.data.estimated_budget,
      expected_timeline: parsed.data.expected_timeline,
      preferred_contact_method: parsed.data.preferred_contact_method,
      attachment_path: attachmentPath,
      status: "new",
      source_ip_hash: ipHash,
    });

    if (insertErr) {
      return NextResponse.json(
        { error: "Could not save enquiry. Please try again." },
        { status: 500 }
      );
    }

    // Send confirmation email via Resend when configured
    const emailResult = await sendTransactionalEmail({
      to: parsed.data.email,
      template: "enquiry_confirmation",
      subject: `Enquiry Received (${referenceId}) — ${parsed.data.service_name}`,
      idempotencyKey: `enquiry:${referenceId}`,
      html: buildBrandedEmailHtml(
        "We Received Your Project Enquiry",
        `<p>Hi ${parsed.data.full_name},</p>
         <p>Thank you for reaching out regarding <strong>${parsed.data.service_name}</strong>.</p>
         <p>Your reference ID is <strong>${referenceId}</strong>. Our team will review your requirements and reach out via <strong>${parsed.data.preferred_contact_method}</strong>.</p>`
      ),
      payload: { referenceId, serviceName: parsed.data.service_name },
    });

    return NextResponse.json(
      {
        referenceId,
        emailStatus: emailResult.status,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
