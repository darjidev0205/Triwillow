"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Download, FileText, CreditCard, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

interface ApplicationRow {
  id: string;
  reference_id: string | null;
  status: string;
  payment_status: string;
  applicant_name: string | null;
  applicant_email: string | null;
  applicant_phone: string | null;
  college: string | null;
  course: string | null;
  motivation: string | null;
  experience_level: string | null;
  resume_storage_path: string | null;
  submitted_at: string | null;
  student: { full_name: string; email: string } | null;
  program: { title: string } | null;
  domain: { name: string } | null;
  campaign: { campaign_name: string } | null;
}

export function AdminApplicationsClient({ rows }: { rows: ApplicationRow[] }) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [domainFilter, setDomainFilter] = React.useState("all");
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [paymentLinkMap, setPaymentLinkMap] = React.useState<Record<string, string>>({});

  const domains = Array.from(
    new Set(rows.map((r) => r.domain?.name).filter((x): x is string => Boolean(x)))
  );

  const filtered = rows.filter((r) => {
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (domainFilter !== "all" && r.domain?.name !== domainFilter) return false;
    return true;
  });

  const runAction = async (
    applicationId: string,
    action: string,
    extra: Record<string, unknown> = {}
  ) => {
    setBusyId(applicationId);
    try {
      const res = await fetch("/api/admin/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ application_id: applicationId, action, ...extra }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Action failed.");
        return;
      }
      if (d.paymentUrl) {
        setPaymentLinkMap((p) => ({ ...p, [applicationId]: d.paymentUrl }));
        toast.success("Payment invitation sent!");
      } else if (d.internId) {
        toast.success(`Fee waived & Intern provisioned: ${d.internId}`);
      } else {
        toast.success(`Application updated: ${action}`);
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <div className="flex flex-wrap gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="approved">Approved</option>
            <option value="payment_pending">Payment Pending</option>
            <option value="payment_verified">Payment Verified</option>
            <option value="account_created">Account Created</option>
            <option value="waitlisted">Waitlisted</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs"
          >
            <option value="all">All Domains</option>
            {domains.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        <Button variant="outline" size="sm" asChild>
          <a href="/api/admin/applications?format=csv">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </a>
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No matching applications" description="Campaign applications appear here for review." />
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => {
            const name = app.applicant_name || app.student?.full_name || "Candidate";
            const email = app.applicant_email || app.student?.email || "—";
            return (
              <div key={app.id} className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {app.reference_id && (
                        <span className="font-mono text-xs font-bold text-[#4285F4]">
                          {app.reference_id}
                        </span>
                      )}
                      <span className="font-display text-base font-bold text-[#171717]">{name}</span>
                      <span className="text-xs text-[#666666]">({email})</span>
                      <Badge variant="neutral" className="capitalize">
                        {app.status.replace(/_/g, " ")}
                      </Badge>
                      <Badge variant={app.payment_status === "paid" || app.payment_status === "waived" ? "green" : "yellow"} className="capitalize">
                        Pay: {app.payment_status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-[#171717]">
                      {app.campaign?.campaign_name || app.program?.title} • {app.domain?.name}
                    </p>
                    <p className="mt-1 text-xs text-[#666666]">
                      {app.college || "—"} {app.course ? `• ${app.course}` : ""} • Applied {formatDate(app.submitted_at)}
                    </p>
                    {app.motivation && (
                      <p className="mt-2 text-xs leading-relaxed text-[#374151]">{app.motivation}</p>
                    )}
                  </div>

                  {app.resume_storage_path && (
                    <Button variant="outline" size="sm" asChild>
                      <a href={`/api/admin/applications/${app.id}/resume`} target="_blank" rel="noopener noreferrer">
                        <FileText className="h-3.5 w-3.5" /> View Resume PDF
                      </a>
                    </Button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[#E5E7EB] pt-3">
                  {["submitted", "under_review", "waitlisted"].includes(app.status) && (
                    <>
                      <Button variant="outline" size="sm" disabled={busyId === app.id} onClick={() => runAction(app.id, "shortlisted")}>
                        Shortlist
                      </Button>
                      <Button variant="blue" size="sm" disabled={busyId === app.id} onClick={() => runAction(app.id, "approved")}>
                        Approve
                      </Button>
                      <Button variant="outline" size="sm" disabled={busyId === app.id} onClick={() => runAction(app.id, "waitlisted")}>
                        Waitlist
                      </Button>
                      <Button variant="outline" size="sm" disabled={busyId === app.id} onClick={() => runAction(app.id, "rejected")}>
                        Reject
                      </Button>
                    </>
                  )}
                  {app.status === "shortlisted" && (
                    <>
                      <Button variant="blue" size="sm" disabled={busyId === app.id} onClick={() => runAction(app.id, "approved")}>
                        Approve
                      </Button>
                      <Button variant="outline" size="sm" disabled={busyId === app.id} onClick={() => runAction(app.id, "rejected")}>
                        Reject
                      </Button>
                    </>
                  )}
                  {["approved", "payment_pending"].includes(app.status) && (
                    <>
                      <Button variant="primary" size="sm" disabled={busyId === app.id} onClick={() => runAction(app.id, "send_payment_invite")}>
                        <CreditCard className="h-3.5 w-3.5" /> Send Payment Invite
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busyId === app.id}
                        onClick={() => {
                          const reason = window.prompt("Enter documented reason for fee waiver / zero-fee approval:");
                          if (reason && reason.trim().length >= 5) {
                            runAction(app.id, "approve_fee_waiver", { waiver_reason: reason.trim() });
                          }
                        }}
                      >
                        <Gift className="h-3.5 w-3.5" /> Approve Fee Waiver & Provision
                      </Button>
                    </>
                  )}
                </div>

                {paymentLinkMap[app.id] && (
                  <p className="rounded-lg bg-[#F8F9FA] p-2 font-mono text-[11px] text-[#1967d2]">
                    Payment Link: {paymentLinkMap[app.id]}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
