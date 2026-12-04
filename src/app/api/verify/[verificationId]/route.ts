import { NextResponse } from "next/server";
import { checkRateLimit, getClientIpHash } from "@/lib/rate-limit";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { brandConfig } from "@/config/brand";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ verificationId: string }> }
) {
  const ipHash = getClientIpHash(request.headers);
  const limit = checkRateLimit(`verify:${ipHash}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many verification lookups. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ status: "not_found" }, { status: 404 });
  }

  const { verificationId } = await params;
  const cleanId = verificationId.trim().toUpperCase();
  const admin = createAdminSupabaseClient();

  const { data: cert } = await admin
    .from("certificates")
    .select(
      "id, verification_id, student_full_name, program_name, credential_type, issue_date, status, revocation_reason, student:profiles(consent_certificate_public_name)"
    )
    .eq("verification_id", cleanId)
    .maybeSingle();

  if (!cert || !["issued", "reissued", "revoked"].includes(cert.status)) {
    return NextResponse.json({ verificationStatus: "not_found" }, { status: 404 });
  }

  const consentName =
    (cert.student as { consent_certificate_public_name?: boolean } | null)
      ?.consent_certificate_public_name ?? true;

  await admin.from("certificate_events").insert({
    certificate_id: cert.id,
    event_type: "verified_lookup",
    metadata: { ip_hash: ipHash },
  });

  // Return strictly necessary public fields — never expose email, phone, college, or scores
  return NextResponse.json({
    verificationStatus: cert.status === "revoked" ? "revoked" : "valid",
    verificationId: cert.verification_id,
    studentName: consentName ? cert.student_full_name : "Name Hidden by Recipient Preference",
    programName: cert.program_name,
    credentialType:
      cert.credential_type === "supervised_internship"
        ? "Supervised Internship Certificate"
        : "Project-Based Training Completion Certificate",
    issueDate: cert.issue_date,
    issuingOrganization: brandConfig.legalName,
    revocationReason: cert.status === "revoked" ? cert.revocation_reason : undefined,
  });
}
