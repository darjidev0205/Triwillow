import Link from "next/link";
import QRCode from "qrcode";
import { Award, CheckCircle2, Clock, Download, ExternalLink, Eye, Lock, ShieldAlert } from "lucide-react";
import { requireActiveInternContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { resolveInternWorkspaceContext } from "@/services/phase2-intern-workspace";
import { evaluateProgramCompletionEligibility } from "@/services/phase4-completion-service";
import { InternPortalShell } from "@/components/intern/intern-portal-shell";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { CopyLinkButton } from "@/components/intern/copy-link-button";
import { getCanonicalAppUrl } from "@/lib/app-url";

export default async function InternCertificatesPage() {
  const ctx = await requireActiveInternContext();
  const wsCtx = await resolveInternWorkspaceContext(ctx.userId);
  const admin = createAdminSupabaseClient();

  const [report, { data: completion }, { data: issuedCert }] = wsCtx?.enrollment.id
    ? await Promise.all([
        evaluateProgramCompletionEligibility(wsCtx.enrollment.id),
        admin
          .from("program_completions")
          .select("*")
          .eq("enrollment_id", wsCtx.enrollment.id)
          .maybeSingle(),
        admin
          .from("certificates")
          .select("*")
          .eq("enrollment_id", wsCtx.enrollment.id)
          .in("status", ["issued", "reissued", "revoked"])
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ])
    : [null, { data: null }, { data: null }];

  const certificateEligible = Boolean(
    report?.certificateEligible ||
      (completion && completion.completion_status !== "completion_revoked")
  );
  const hasRestriction = wsCtx?.enrollment.admin_restriction ?? false;
  const applicableChecks = (report?.checks ?? []).filter((c) => c.applicable);

  const isIssued = Boolean(issuedCert && ["issued", "reissued"].includes(issuedCert.status));
  const isRevoked = issuedCert?.status === "revoked";
  const baseUrl = getCanonicalAppUrl({ allowLocalhostInProd: true });
  const verifyUrl = issuedCert ? `${baseUrl}/verify/${issuedCert.verification_id}` : "";
  const qrDataUrl =
    isIssued && verifyUrl
      ? await QRCode.toDataURL(verifyUrl, { width: 160, margin: 1 })
      : null;

  return (
    <InternPortalShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
              My Certificates
            </h1>
            <p className="mt-1 text-sm text-white/65">
              Verified program completion certificates &amp; recruiter verification links.
            </p>
          </div>
          <Link
            href="/intern/completion"
            className="border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white hover:border-[#4285F4]/60"
          >
            View Completion Dashboard →
          </Link>
        </div>

        {isIssued && issuedCert ? (
          <GeometricCard accentColor="#34A853" surface="dark" cut={20} interactive={false}>
            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 bg-[#34A853]/15 px-3 py-1 text-xs font-bold text-[#34A853]">
                    <CheckCircle2 className="h-4 w-4" />
                    Official Certificate Issued
                  </span>
                  <h2 className="mt-3 font-display text-2xl font-extrabold text-white">
                    {issuedCert.program_name}
                  </h2>
                  <p className="mt-1 text-xs text-white/65">
                    {issuedCert.domain_name || wsCtx?.domain.name} · Certificate ID:{" "}
                    <span className="font-mono font-bold text-white">
                      {issuedCert.certificate_reference || issuedCert.verification_id}
                    </span>
                  </p>
                </div>

                {qrDataUrl && (
                  <div className="border border-white/15 bg-white p-2 text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={qrDataUrl} alt="Verification QR" className="h-24 w-24" />
                    <div className="mt-1 text-[10px] font-bold text-[#171717]">Scan to Verify</div>
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3 text-xs">
                <div className="border border-white/10 bg-white/[0.02] p-3">
                  <div className="text-white/50">Candidate Name</div>
                  <div className="mt-1 font-semibold text-white">{issuedCert.student_full_name}</div>
                </div>
                <div className="border border-white/10 bg-white/[0.02] p-3">
                  <div className="text-white/50">Actual Completion Date</div>
                  <div className="mt-1 font-semibold text-white">
                    {String(issuedCert.actual_completion_date).slice(0, 10)}
                  </div>
                </div>
                <div className="border border-white/10 bg-white/[0.02] p-3">
                  <div className="text-white/50">Issue Date</div>
                  <div className="mt-1 font-semibold text-white">
                    {issuedCert.issue_date ? String(issuedCert.issue_date).slice(0, 10) : "—"}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href={`/api/intern/certificates/${issuedCert.id}/download?preview=1`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 border border-white/20 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-white hover:border-[#4285F4]"
                >
                  <Eye className="h-4 w-4 text-[#4285F4]" />
                  View Certificate
                </a>
                <a
                  href={`/api/intern/certificates/${issuedCert.id}/download`}
                  className="inline-flex items-center gap-2 bg-[#34A853] px-4 py-2 text-xs font-bold text-white hover:bg-[#2A8A43]"
                >
                  <Download className="h-4 w-4" />
                  Download PDF
                </a>
                <CopyLinkButton url={verifyUrl} />
                <Link
                  href={`/verify/${issuedCert.verification_id}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 border border-white/15 px-3 py-2 text-xs font-semibold text-white/80 hover:text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Public Verification Page
                </Link>
              </div>
            </div>
          </GeometricCard>
        ) : (
          <GeometricCard
            accentColor={isRevoked ? "#EA4335" : certificateEligible ? "#34A853" : "#FBBC05"}
            surface="dark"
            cut={20}
            interactive={false}
          >
            <div className="p-6 sm:p-8">
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center border ${
                    certificateEligible && !isRevoked
                      ? "border-[#34A853]/40 bg-[#34A853]/15 text-[#34A853]"
                      : "border-[#FBBC05]/40 bg-[#FBBC05]/15 text-[#FBBC05]"
                  }`}
                >
                  {certificateEligible && !isRevoked ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <Lock className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    {isRevoked
                      ? "Certificate Revoked"
                      : certificateEligible
                      ? "Congratulations! Your program completion has been verified. You are eligible for your completion certificate."
                      : "Certificate Locked — Complete Remaining Requirements"}
                  </h2>
                  <p className="mt-1 text-xs text-white/60">
                    Verified Progress: {report?.verifiedProgressPct ?? 0}% ·{" "}
                    {wsCtx?.domain.name ?? "Assigned Domain"}
                  </p>
                </div>
              </div>

              {isRevoked && issuedCert?.revocation_reason && (
                <div className="mt-4 border border-[#EA4335]/40 bg-[#EA4335]/10 p-3 text-xs text-[#FCA5A5]">
                  Reason: {issuedCert.revocation_reason}
                </div>
              )}

              {certificateEligible && !isRevoked ? (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-[#34A853]/30 bg-[#34A853]/10 p-4 text-xs">
                  <div className="flex items-center gap-2 text-[#86EFAC]">
                    <Clock className="h-4 w-4" />
                    <span className="font-semibold">
                      Eligibility Confirmed · Certificate generation pending.
                    </span>
                  </div>
                  <a
                    href="/api/intern/completion/report"
                    target="_blank"
                    rel="noreferrer"
                    className="border border-white/20 bg-white/[0.06] px-3 py-1.5 font-semibold text-white hover:border-[#4285F4]"
                  >
                    Download Completion Summary PDF
                  </a>
                </div>
              ) : (
                <div className="mt-6 space-y-3">
                  {applicableChecks.map((c) => (
                    <div
                      key={c.key}
                      className="flex items-center justify-between border border-white/10 bg-white/[0.02] px-4 py-3 text-xs"
                    >
                      <div>
                        <div className="text-white/90">{c.label}</div>
                        <div className="text-[11px] text-white/50">{c.detail}</div>
                      </div>
                      {c.met ? (
                        <span className="inline-flex items-center gap-1 font-bold text-[#34A853]">
                          <CheckCircle2 className="h-4 w-4" /> Met
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#FBBC05]">
                          <Lock className="h-3.5 w-3.5" /> Pending
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {hasRestriction && (
                <div className="mt-4 flex items-center gap-2 border border-[#EA4335]/40 bg-[#EA4335]/10 p-3 text-xs text-[#FCA5A5]">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>
                    Administrative restriction: {wsCtx?.enrollment.restriction_reason || "Contact support."}
                  </span>
                </div>
              )}

              <div className="mt-6 flex items-center gap-2 text-xs text-white/50">
                <Award className="h-4 w-4 text-[#FBBC05]" />
                <span>Certificates are issued only after full program completion verification.</span>
              </div>
            </div>
          </GeometricCard>
        )}
      </div>
    </InternPortalShell>
  );
}
