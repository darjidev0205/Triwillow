import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { CheckCircle2, XCircle, AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { brandConfig } from "@/config/brand";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/primitives";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { checkRateLimit, getClientIpHash } from "@/lib/rate-limit";

export const metadata: Metadata = {
  title: "Certificate Verification Result",
  description: "Verify the authenticity and status of an issued credential.",
};

export default async function VerifyCertificateDetailPage({
  params,
}: {
  params: Promise<{ verificationId: string }>;
}) {
  const { verificationId } = await params;
  const cleanId = decodeURIComponent(verificationId).trim().toUpperCase();
  const hdrs = await headers();
  const ipHash = getClientIpHash(hdrs);
  const rl = checkRateLimit(`verify:${ipHash}`, 60, 60000);

  let cert: {
    id: string;
    verification_id: string;
    certificate_reference: string | null;
    student_full_name: string;
    domain_name: string | null;
    program_name: string;
    credential_type: string;
    official_start_date: string;
    actual_completion_date: string;
    issue_date: string | null;
    status: string;
    revocation_reason: string | null;
    superseded_by_certificate_id: string | null;
    student?: { consent_certificate_public_name?: boolean } | null;
  } | null = null;
  let replacementVerificationId: string | null = null;

  if (rl.allowed && isSupabaseAdminConfigured()) {
    const admin = createAdminSupabaseClient();
    const { data } = await admin
      .from("certificates")
      .select(
        "id, verification_id, certificate_reference, student_full_name, domain_name, program_name, credential_type, official_start_date, actual_completion_date, issue_date, status, revocation_reason, superseded_by_certificate_id, student:profiles(consent_certificate_public_name)"
      )
      .or(`verification_id.eq.${cleanId},certificate_reference.eq.${cleanId}`)
      .maybeSingle();

    if (data && ["issued", "reissued", "revoked", "superseded"].includes(data.status)) {
      cert = {
        ...data,
        student: data.student as unknown as { consent_certificate_public_name?: boolean } | null,
      };
      if (data.status === "superseded" && data.superseded_by_certificate_id) {
        const { data: rep } = await admin
          .from("certificates")
          .select("verification_id")
          .eq("id", data.superseded_by_certificate_id)
          .maybeSingle();
        replacementVerificationId = rep?.verification_id ?? null;
      }
    }

    const outcome = !cert
      ? "not_found"
      : cert.status === "revoked"
      ? "revoked"
      : cert.status === "superseded"
      ? "superseded"
      : "valid";

    await admin.from("certificate_verification_events").insert({
      certificate_id: cert?.id ?? null,
      verification_identifier: cleanId,
      outcome,
      ip_hash: ipHash,
      user_agent: hdrs.get("user-agent")?.slice(0, 200) ?? null,
    });
  }

  const isRevoked = cert?.status === "revoked";
  const isSuperseded = cert?.status === "superseded";
  const isValid = Boolean(cert && !isRevoked && !isSuperseded);
  const showName = cert?.student?.consent_certificate_public_name !== false;

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0E14]">
      <PublicNavbar />
      <main data-nav-theme="dark" className="flex flex-1 items-center justify-center px-4 pt-32 pb-20">
        <div className="w-full max-w-xl">
          <GeometricCard
            accentColor={isValid ? "#34A853" : isRevoked ? "#EA4335" : "#FBBC05"}
            surface="light"
            cut={26}
            interactive={false}
            innerClassName="p-8 sm:p-10"
          >
            <Link
              href="/verify"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#666666] hover:text-[#171717]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Verify Another ID
            </Link>

            {!rl.allowed ? (
              <div className="mt-6 text-center">
                <AlertTriangle className="mx-auto h-12 w-12 text-[#FBBC05]" />
                <h1 className="mt-3 font-display text-2xl font-extrabold text-[#171717]">
                  Temporarily Unavailable
                </h1>
                <p className="mt-2 text-sm text-[#666666]">
                  Too many verification requests. Please wait a moment before trying again.
                </p>
              </div>
            ) : !cert ? (
              <div className="mt-6 text-center">
                <AlertTriangle className="mx-auto h-12 w-12 text-[#FBBC05]" />
                <Badge variant="yellow" className="mt-4">
                  Status: Not Found
                </Badge>
                <h1 className="mt-3 font-display text-2xl font-extrabold text-[#171717]">
                  Credential Not Found
                </h1>
                <p className="mt-2 text-sm text-[#666666]">
                  No issued certificate matches verification ID{" "}
                  <span className="font-mono font-bold text-[#171717]">{cleanId}</span>.
                </p>
              </div>
            ) : (
              <div className="mt-6">
                <div className="flex items-center gap-3">
                  {isValid ? (
                    <CheckCircle2 className="h-10 w-10 text-[#34A853]" />
                  ) : isSuperseded ? (
                    <RefreshCw className="h-10 w-10 text-[#FBBC05]" />
                  ) : (
                    <XCircle className="h-10 w-10 text-[#EA4335]" />
                  )}
                  <div>
                    <Badge variant={isValid ? "green" : isSuperseded ? "yellow" : "red"}>
                      Status: {isValid ? "Valid" : isSuperseded ? "Superseded" : "Revoked"}
                    </Badge>
                    <h1 className="mt-1 font-display text-xl font-extrabold text-[#171717]">
                      {isValid
                        ? "Verified Triwiilow Credential"
                        : isSuperseded
                        ? "Superseded Credential Version"
                        : "Revoked Credential"}
                    </h1>
                  </div>
                </div>

                {isSuperseded && replacementVerificationId && (
                  <div className="mt-4 border border-[#FBBC05]/40 bg-[#FBBC05]/10 p-3 text-xs text-[#171717]">
                    This certificate version has been replaced by an updated version.{" "}
                    <Link
                      href={`/verify/${replacementVerificationId}`}
                      className="font-bold text-[#4285F4] underline"
                    >
                      View Current Valid Version →
                    </Link>
                  </div>
                )}

                {isRevoked && cert.revocation_reason && (
                  <div className="mt-4 border border-[#EA4335]/30 bg-[#EA4335]/10 p-3 text-xs text-[#991B1B]">
                    Revocation Reason: {cert.revocation_reason}
                  </div>
                )}

                <dl className="mt-6 divide-y divide-[#E5E7EB] text-xs">
                  <div className="flex justify-between py-2.5">
                    <dt className="text-[#666666]">Certificate Reference</dt>
                    <dd className="font-mono font-bold text-[#171717]">
                      {cert.certificate_reference || cert.verification_id}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-[#666666]">Candidate Name</dt>
                    <dd className="font-semibold text-[#171717]">
                      {showName ? cert.student_full_name : "Withheld per privacy preference"}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-[#666666]">Domain / Program</dt>
                    <dd className="font-semibold text-[#171717]">
                      {cert.domain_name || cert.program_name}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-[#666666]">Credential Type</dt>
                    <dd className="text-[#171717]">
                      {cert.credential_type === "supervised_internship"
                        ? "Supervised Internship"
                        : "Project-Based Training"}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-[#666666]">Program Dates</dt>
                    <dd className="text-[#171717]">
                      {formatDate(cert.official_start_date)} – {formatDate(cert.actual_completion_date)}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-[#666666]">Date of Issue</dt>
                    <dd className="text-[#171717]">
                      {cert.issue_date ? formatDate(cert.issue_date) : "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-[#666666]">Issuing Organization</dt>
                    <dd className="font-semibold text-[#171717]">{brandConfig.name}</dd>
                  </div>
                </dl>

                <div className="mt-6 flex justify-end">
                  <TriwiilowButton href="/verify" variant="outline" size="sm">
                    Verify Another Credential
                  </TriwiilowButton>
                </div>
              </div>
            )}
          </GeometricCard>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
