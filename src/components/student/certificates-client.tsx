"use client";

import * as React from "react";
import { toast } from "sonner";
import { Award, CheckCircle2, Copy, Download, Lock, ExternalLink } from "lucide-react";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import QRCode from "qrcode";

interface CertificateItem {
  id: string;
  verification_id: string;
  program_name: string;
  student_full_name: string;
  credential_type: string;
  official_start_date: string;
  actual_completion_date: string;
  issue_date: string | null;
  status: string;
}

interface EnrollmentSummary {
  id: string;
  approved_projects_count: number;
  required_projects_count: number;
  certificate_eligible: boolean;
  admin_restriction: boolean;
  program?: { title: string } | null;
}

export function StudentCertificatesClient({
  certificates,
  enrollments,
  appUrl,
}: {
  certificates: CertificateItem[];
  enrollments: EnrollmentSummary[];
  appUrl: string;
}) {
  const [qrMap, setQrMap] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    certificates
      .filter((c) => c.status === "issued" || c.status === "reissued")
      .forEach(async (cert) => {
        const verifyUrl = `${appUrl}/verify/${cert.verification_id}`;
        const dataUrl = await QRCode.toDataURL(verifyUrl, { width: 140, margin: 1 });
        setQrMap((prev) => ({ ...prev, [cert.id]: dataUrl }));
      });
  }, [certificates, appUrl]);

  const copyLink = async (verificationId: string) => {
    const url = `${window.location.origin}/verify/${verificationId}`;
    await navigator.clipboard.writeText(url);
    toast.success("Verification link copied!");
  };

  if (enrollments.length === 0 && certificates.length === 0) {
    return (
      <EmptyState
        icon={<Award className="h-5 w-5" />}
        title="No certificates yet"
        description="Complete the required approved projects in an active program to unlock your credential."
      />
    );
  }

  return (
    <div className="space-y-8">
      {/* Issued / Pending Certificates */}
      {certificates.length > 0 && (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold text-[#171717]">Your Credentials</h2>
          <div className="grid gap-5 md:grid-cols-2">
            {certificates.map((cert) => {
              const isIssued = cert.status === "issued" || cert.status === "reissued";
              return (
                <div
                  key={cert.id}
                  className="rounded-2xl border border-[#E5E7EB] bg-white p-6"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Badge
                        variant={
                          isIssued ? "green" : cert.status === "revoked" ? "red" : "yellow"
                        }
                        className="capitalize"
                      >
                        {cert.status.replace(/_/g, " ")}
                      </Badge>
                      <h3 className="mt-3 font-display text-xl font-bold text-[#171717]">
                        {cert.program_name}
                      </h3>
                      <p className="mt-1 text-xs text-[#666666]">
                        Recipient: <strong className="text-[#171717]">{cert.student_full_name}</strong>
                      </p>
                      <p className="mt-1 font-mono text-xs text-[#4285F4]">
                        ID: {cert.verification_id}
                      </p>
                      <p className="mt-1 text-xs text-[#666666]">
                        Issued: {formatDate(cert.issue_date)}
                      </p>
                    </div>
                    {isIssued && qrMap[cert.id] && (
                      <img
                        src={qrMap[cert.id]}
                        alt={`QR verification code for ${cert.verification_id}`}
                        className="h-24 w-24 rounded-lg border border-[#E5E7EB] p-1"
                      />
                    )}
                  </div>

                  {isIssued && (
                    <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E5E7EB] pt-4">
                      <Button variant="primary" size="sm" asChild>
                        <a href={`/api/certificates/${cert.id}/pdf`} target="_blank" rel="noopener noreferrer">
                          <Download className="h-3.5 w-3.5" /> Download PDF
                        </a>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyLink(cert.verification_id)}
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy Verify Link
                      </Button>
                      <Button variant="outline" size="sm" asChild>
                        <a href={`/verify/${cert.verification_id}`} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3.5 w-3.5" /> Public Verify
                        </a>
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Eligibility & Locked Preview for Enrollments */}
      <div className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[#171717]">
          Eligibility & Locked Previews
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {enrollments.map((enr) => {
            const remaining = Math.max(0, enr.required_projects_count - enr.approved_projects_count);
            return (
              <div
                key={enr.id}
                className="rounded-2xl border border-dashed border-[#E5E7EB] bg-[#F8F9FA] p-6"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-[#171717]">
                  {enr.certificate_eligible ? (
                    <CheckCircle2 className="h-4 w-4 text-[#34A853]" />
                  ) : (
                    <Lock className="h-4 w-4 text-[#666666]" />
                  )}
                  {enr.program?.title || "Program"}
                </div>
                <p className="mt-2 text-sm text-[#666666]">
                  Approved Projects:{" "}
                  <strong className="text-[#171717]">
                    {enr.approved_projects_count} / {enr.required_projects_count}
                  </strong>
                </p>
                {enr.admin_restriction ? (
                  <p className="mt-2 text-xs font-semibold text-[#EA4335]">
                    Administrative hold active. Contact support for clarification.
                  </p>
                ) : enr.certificate_eligible ? (
                  <p className="mt-2 text-xs font-semibold text-[#34A853]">
                    All completion conditions met! Eligible for certificate issuance.
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-[#666666]">
                    Complete {remaining} more approved project{remaining === 1 ? "" : "s"} to unlock
                    certificate eligibility.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
