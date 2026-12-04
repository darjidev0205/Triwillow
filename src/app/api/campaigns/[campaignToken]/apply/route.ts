import { NextResponse } from "next/server";
import { campaignApplySchema } from "@/validators/campaign";
import { consumeVerifiedOtpProof } from "@/lib/otp";
import { generateApplicationReferenceId } from "@/lib/ids";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { checkRateLimit, getClientIpHash } from "@/lib/rate-limit";
import { buildBrandedEmailHtml, sendTransactionalEmail } from "@/emails/send-email";

const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ campaignToken: string }> }
) {
  const ipHash = getClientIpHash(request.headers);
  const limit = checkRateLimit(`campaign_apply:${ipHash}`, 8, 10 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many application requests. Please wait a few minutes." },
      { status: 429 }
    );
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Database service is not configured yet." },
      { status: 503 }
    );
  }

  const { campaignToken } = await params;
  const admin = createAdminSupabaseClient();

  const { data: campaign } = await admin
    .from("recruitment_campaigns")
    .select("*, program:programs(id, title)")
    .eq("campaign_token", campaignToken)
    .maybeSingle();

  if (!campaign) {
    return NextResponse.json({ error: "Invalid campaign link." }, { status: 404 });
  }

  const now = Date.now();
  if (
    campaign.status !== "active" ||
    new Date(campaign.opens_at).getTime() > now ||
    new Date(campaign.closes_at).getTime() < now
  ) {
    return NextResponse.json(
      { error: "This application campaign is closed, paused, or expired." },
      { status: 403 }
    );
  }

  try {
    const formData = await request.formData();
    const raw = {
      full_name: String(formData.get("full_name") ?? ""),
      email: String(formData.get("email") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      college: String(formData.get("college") ?? ""),
      course: String(formData.get("course") ?? ""),
      semester: String(formData.get("semester") ?? ""),
      graduation_year: String(formData.get("graduation_year") ?? ""),
      domain_id: String(formData.get("domain_id") ?? ""),
      technical_skills: String(formData.get("technical_skills") ?? ""),
      experience_level: String(formData.get("experience_level") ?? "beginner"),
      linkedin_url: String(formData.get("linkedin_url") ?? ""),
      github_url: String(formData.get("github_url") ?? ""),
      motivation: String(formData.get("motivation") ?? ""),
      consent_terms: formData.get("consent_terms") === "true",
      consent_privacy: formData.get("consent_privacy") === "true",
    };

    const parsed = campaignApplySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid application details." },
        { status: 400 }
      );
    }

    const cleanEmail = parsed.data.email.toLowerCase();
    const otpVerified = await consumeVerifiedOtpProof(cleanEmail, "apply");
    if (!otpVerified) {
      return NextResponse.json(
        { error: "Email OTP verification is required before submitting your application." },
        { status: 403 }
      );
    }

    // Verify seat limit if configured
    if (campaign.max_seats) {
      const { count } = await admin
        .from("applications")
        .select("id", { count: "exact", head: true })
        .eq("campaign_id", campaign.id)
        .not("status", "in", "(rejected,withdrawn)");
      if ((count ?? 0) >= campaign.max_seats) {
        return NextResponse.json(
          { error: "Maximum seats for this campaign have been reached." },
          { status: 409 }
        );
      }
    }

    // Prevent duplicate active applications in this campaign
    const { data: existingApp } = await admin
      .from("applications")
      .select("id, reference_id")
      .eq("campaign_id", campaign.id)
      .ilike("applicant_email", cleanEmail)
      .not("status", "in", "(rejected,withdrawn)")
      .maybeSingle();

    if (existingApp) {
      return NextResponse.json(
        {
          error: `An active application (${existingApp.reference_id || existingApp.id}) already exists for this email in this campaign.`,
        },
        { status: 409 }
      );
    }

    // Verify selected domain belongs to this campaign (if restricted)
    const allowedDomains = Array.isArray(campaign.available_domain_ids)
      ? (campaign.available_domain_ids as string[])
      : [];
    if (allowedDomains.length > 0 && !allowedDomains.includes(parsed.data.domain_id)) {
      return NextResponse.json(
        { error: "Selected domain is not part of this campaign." },
        { status: 400 }
      );
    }

    // Validate & upload resume PDF to private bucket
    const resumeFile = formData.get("resume");
    let resumePath: string | null = null;
    if (resumeFile instanceof File && resumeFile.size > 0) {
      if (resumeFile.size > MAX_RESUME_BYTES) {
        return NextResponse.json({ error: "Resume PDF exceeds 5 MB limit." }, { status: 400 });
      }
      if (resumeFile.type !== "application/pdf") {
        return NextResponse.json({ error: "Resume must be a PDF file." }, { status: 400 });
      }
      const buf = Buffer.from(await resumeFile.arrayBuffer());
      if (buf.length < 4 || buf.subarray(0, 4).toString("ascii") !== "%PDF") {
        return NextResponse.json({ error: "Invalid PDF file signature." }, { status: 400 });
      }

      const safeName = resumeFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${campaign.id}/${Date.now()}-${safeName}`;
      const { error: upErr } = await admin.storage
        .from("resumes")
        .upload(storagePath, buf, { contentType: "application/pdf", upsert: false });

      if (upErr) {
        return NextResponse.json({ error: "Could not store resume securely." }, { status: 500 });
      }
      resumePath = storagePath;
    }

    const referenceId = generateApplicationReferenceId();
    const skillsList = parsed.data.technical_skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    // Note: Do NOT create an active intern account at the application stage.
    const { data: application, error: appErr } = await admin
      .from("applications")
      .insert({
        reference_id: referenceId,
        campaign_id: campaign.id,
        student_id: null,
        program_id: campaign.program_id,
        domain_id: parsed.data.domain_id,
        status: "submitted",
        applicant_name: parsed.data.full_name,
        applicant_email: cleanEmail,
        applicant_phone: parsed.data.phone,
        college: parsed.data.college,
        course: parsed.data.course,
        semester: parsed.data.semester,
        graduation_year: parsed.data.graduation_year,
        technical_skills: skillsList,
        experience_level: parsed.data.experience_level,
        linkedin_url: parsed.data.linkedin_url || null,
        github_url: parsed.data.github_url || null,
        portfolio_link: parsed.data.github_url || parsed.data.linkedin_url || null,
        resume_storage_path: resumePath,
        motivation: parsed.data.motivation,
        email_verified_at: new Date().toISOString(),
        submitted_at: new Date().toISOString(),
      })
      .select("*")
      .single();

    if (appErr || !application) {
      return NextResponse.json(
        { error: appErr?.message || "Could not submit application." },
        { status: 500 }
      );
    }

    await admin.from("application_status_history").insert({
      application_id: application.id,
      previous_status: null,
      new_status: "submitted",
      notes: "Submitted via verified campaign application link",
    });

    await sendTransactionalEmail({
      to: cleanEmail,
      template: "application_confirmation",
      subject: `Application Received (${referenceId}) — ${campaign.campaign_name}`,
      idempotencyKey: `campaign_app:${application.id}`,
      html: buildBrandedEmailHtml(
        "Application Received",
        `<p>Hi ${parsed.data.full_name},</p>
         <p>We received your application for <strong>${campaign.campaign_name}</strong>.</p>
         <p><strong>Application Reference ID:</strong> ${referenceId}</p>
         <p>Our review team will evaluate your submission and notify you by email regarding next steps.</p>`
      ),
    });

    return NextResponse.json({ referenceId, applicationId: application.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid application request." }, { status: 400 });
  }
}
