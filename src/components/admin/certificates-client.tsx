"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Award, Download, RefreshCw, Ban, Edit3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

interface EligibleEnrollment {
  id: string;
  student: { full_name: string; email: string } | null;
  program: { title: string } | null;
  approved_projects_count: number;
  required_projects_count: number;
}

interface CertRow {
  id: string;
  verification_id: string;
  student_full_name: string;
  program_name: string;
  credential_type: string;
  issue_date: string | null;
  status: string;
  signatory_name: string;
}

export function AdminCertificatesClient({
  eligible,
  certificates,
  canManage,
}: {
  eligible: EligibleEnrollment[];
  certificates: CertRow[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [editingCert, setEditingCert] = React.useState<CertRow | null>(null);
  const [correctedName, setCorrectedName] = React.useState("");
  const [signatoryName, setSignatoryName] = React.useState("");
  const [reason, setReason] = React.useState("");

  const runAction = async (payload: Record<string, unknown>, successMsg: string) => {
    const res = await fetch("/api/admin/certificates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error(d.error || "Action failed");
      return;
    }
    toast.success(successMsg);
    setEditingCert(null);
    setReason("");
    router.refresh();
  };

  return (
    <div className="space-y-8">
      {/* Eligible Enrollments */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[#171717]">
          Eligible for Certificate Issuance ({eligible.length})
        </h2>
        {eligible.length === 0 ? (
          <EmptyState
            icon={<Award className="h-5 w-5" />}
            title="No pending eligible enrollments"
            description="Students who complete all required projects without an issued certificate appear here."
          />
        ) : (
          <div className="space-y-3">
            {eligible.map((enr) => (
              <div
                key={enr.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#34A853]/30 bg-white p-5"
              >
                <div>
                  <p className="font-display text-base font-bold text-[#171717]">
                    {enr.student?.full_name}{" "}
                    <span className="text-xs font-normal text-[#666666]">({enr.student?.email})</span>
                  </p>
                  <p className="text-xs text-[#4285F4]">{enr.program?.title}</p>
                  <p className="mt-1 text-xs text-[#34A853]">
                    Completed {enr.approved_projects_count}/{enr.required_projects_count} required projects
                  </p>
                </div>
                {canManage && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      runAction(
                        { action: "issue", enrollment_id: enr.id, reason: "Approved by Certificate Manager" },
                        "Certificate issued!"
                      )
                    }
                  >
                    Approve & Issue Certificate
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Correction Modal / Inline Form */}
      {editingCert && canManage && (
        <div className="rounded-2xl border border-[#4285F4]/40 bg-white p-6">
          <h3 className="font-display text-lg font-bold text-[#171717]">
            Correct / Reissue Credential ({editingCert.verification_id})
          </h3>
          <p className="mt-1 text-xs text-[#666666]">
            Creates a new version record and preserves full audit history.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Input
              placeholder="Student Full Name"
              value={correctedName}
              onChange={(e) => setCorrectedName(e.target.value)}
            />
            <Input
              placeholder="Signatory Name"
              value={signatoryName}
              onChange={(e) => setSignatoryName(e.target.value)}
            />
            <Input
              placeholder="Documented Reason (required)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <div className="mt-4 flex gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                runAction(
                  {
                    action: "correct",
                    certificate_id: editingCert.id,
                    student_full_name: correctedName,
                    signatory_name: signatoryName,
                    reason,
                  },
                  "Certificate corrected & versioned!"
                )
              }
            >
              Save Versioned Correction
            </Button>
            <Button variant="outline" size="sm" onClick={() => setEditingCert(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Issued / Revoked Records */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[#171717]">
          Certificate Registry ({certificates.length})
        </h2>
        {certificates.length === 0 ? (
          <p className="text-sm text-[#666666]">No certificates issued yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-xs uppercase text-[#666666]">
                <tr>
                  <th className="px-4 py-3">Verification ID</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Program</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Issued</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {certificates.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#4285F4]">
                      {c.verification_id}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#171717]">{c.student_full_name}</td>
                    <td className="px-4 py-3 text-xs text-[#666666]">{c.program_name}</td>
                    <td className="px-4 py-3">
                      <Badge variant={c.status === "revoked" ? "red" : "green"} className="capitalize">
                        {c.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#666666]">{formatDate(c.issue_date)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <Button variant="outline" size="sm" asChild>
                          <a href={`/api/certificates/${c.id}/pdf`} target="_blank" rel="noopener noreferrer">
                            <Download className="h-3.5 w-3.5" />
                          </a>
                        </Button>
                        {canManage && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingCert(c);
                                setCorrectedName(c.student_full_name);
                                setSignatoryName(c.signatory_name);
                              }}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                            {c.status === "revoked" ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  runAction(
                                    { action: "reissue", certificate_id: c.id, reason: "Reissued after administrative clearance" },
                                    "Certificate reissued!"
                                  )
                                }
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const revReason = window.prompt("Enter revocation reason (min 5 chars):");
                                  if (revReason && revReason.trim().length >= 5) {
                                    runAction(
                                      { action: "revoke", certificate_id: c.id, reason: revReason.trim() },
                                      "Certificate revoked."
                                    );
                                  }
                                }}
                              >
                                <Ban className="h-3.5 w-3.5 text-[#EA4335]" />
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
