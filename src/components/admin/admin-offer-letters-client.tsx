"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  Eye,
  FileText,
  Mail,
  RefreshCw,
  Search,
  Ban,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { formatDate } from "@/lib/utils";

export interface OfferLetterRow {
  id: string;
  reference_number: string;
  authorized_intern_id: string;
  intern_id: string;
  template_version: number;
  version_number: number;
  document_status: string;
  issue_date: string;
  created_at: string;
  intern?: {
    id: string;
    full_name: string;
    email: string;
    batch_name: string | null;
    official_start_date: string;
    scheduled_end_date: string;
    program_duration_days: number;
    domain?: { id: string; name: string } | null;
  } | null;
  latest_email?: {
    delivery_status: string;
    attempt_count: number;
    attempted_at: string;
    failure_reason: string | null;
  } | null;
}

export function AdminOfferLettersClient({
  letters,
  domains,
}: {
  letters: OfferLetterRow[];
  domains: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [domainFilter, setDomainFilter] = React.useState("all");
  const [docStatusFilter, setDocStatusFilter] = React.useState("all");
  const [emailStatusFilter, setEmailStatusFilter] = React.useState("all");
  const [previewId, setPreviewId] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return letters.filter((l) => {
      if (domainFilter !== "all" && l.intern?.domain?.id !== domainFilter) return false;
      if (docStatusFilter !== "all" && l.document_status !== docStatusFilter) return false;
      const eStatus = l.latest_email?.delivery_status ?? "not_sent";
      if (emailStatusFilter !== "all" && eStatus !== emailStatusFilter) return false;
      if (q) {
        const hay = `${l.reference_number} ${l.intern_id} ${l.intern?.full_name ?? ""} ${
          l.intern?.email ?? ""
        } ${l.intern?.batch_name ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [letters, query, domainFilter, docStatusFilter, emailStatusFilter]);

  const handleResend = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/offer-letters/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resend_email" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to resend email.");
        return;
      }
      if (data.emailResult?.status === "accepted_by_provider" || data.emailResult?.status === "sent") {
        toast.success("Onboarding email with Offer Letter PDF sent.");
      } else {
        toast.error(data.emailResult?.error || `Email status: ${data.emailResult?.status}`);
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleReissue = async (authorizedInternId: string, letterId: string) => {
    setBusyId(letterId);
    try {
      const res = await fetch("/api/admin/offer-letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorizedInternId,
          forceReissue: true,
          reason: "Reissued corrected offer letter",
        }),
      });
      if (!res.ok) {
        toast.error("Failed to reissue offer letter.");
        return;
      }
      toast.success("New Offer Letter version generated.");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleVoid = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/offer-letters/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "void", reason: "Voided by administrator" }),
      });
      if (!res.ok) {
        toast.error("Failed to void letter.");
        return;
      }
      toast.success("Offer letter voided.");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white">
          Offer Letters & Delivery Tracking
        </h1>
        <p className="mt-1 text-sm text-white/65">
          Preview, download, reissue, void, and monitor onboarding email delivery for issued offer letters.
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ref, Intern ID, name, email, batch..."
            className="w-full border border-white/15 bg-[#0B0E14] py-2 pr-3 pl-9 text-xs text-white"
          />
        </div>
        <select
          value={domainFilter}
          onChange={(e) => setDomainFilter(e.target.value)}
          className="border border-white/15 bg-[#0B0E14] px-3 py-2 text-xs text-white"
        >
          <option value="all">All Domains</option>
          {domains.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={docStatusFilter}
          onChange={(e) => setDocStatusFilter(e.target.value)}
          className="border border-white/15 bg-[#0B0E14] px-3 py-2 text-xs text-white"
        >
          <option value="all">All Document Statuses</option>
          <option value="generated">Generated</option>
          <option value="issued">Issued</option>
          <option value="superseded">Superseded</option>
          <option value="voided">Voided</option>
        </select>
        <select
          value={emailStatusFilter}
          onChange={(e) => setEmailStatusFilter(e.target.value)}
          className="border border-white/15 bg-[#0B0E14] px-3 py-2 text-xs text-white"
        >
          <option value="all">All Email Statuses</option>
          <option value="not_sent">Not Sent</option>
          <option value="accepted_by_provider">Accepted by Provider</option>
          <option value="delivered">Delivered</option>
          <option value="failed">Failed</option>
          <option value="bounced">Bounced</option>
        </select>
      </div>

      {/* Table */}
      <GeometricCard accentColor="#4285F4" surface="dark" cut={16} interactive={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-white/[0.03] text-[11px] uppercase text-white/60">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Domain & Schedule</th>
                <th className="px-4 py-3">Doc Status</th>
                <th className="px-4 py-3">Email Delivery</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-white/50">
                    <FileText className="mx-auto mb-2 h-6 w-6 opacity-50" />
                    No offer letters match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((l) => {
                  const eStatus = l.latest_email?.delivery_status ?? "not_sent";
                  return (
                    <tr key={l.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-white">{l.reference_number}</p>
                        <p className="text-[11px] text-white/55">
                          {l.intern_id} · v{l.version_number}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-white">{l.intern?.full_name ?? "—"}</p>
                        <p className="text-[11px] text-white/60">{l.intern?.email ?? "—"}</p>
                      </td>
                      <td className="px-4 py-3 text-white/75">
                        <p>{l.intern?.domain?.name ?? "—"}</p>
                        <p className="text-[11px] text-white/50">
                          {l.intern?.program_duration_days ?? 30}d · Issued {formatDate(l.issue_date)}
                        </p>
                      </td>
                      <td className="px-4 py-3 uppercase">
                        <span className="border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-bold text-white/85">
                          {l.document_status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                            eStatus === "delivered" || eStatus === "accepted_by_provider"
                              ? "bg-[#34A853]/20 text-[#34A853]"
                              : eStatus === "failed" || eStatus === "bounced"
                              ? "bg-[#EA4335]/20 text-[#EA4335]"
                              : "bg-white/10 text-white/70"
                          }`}
                        >
                          {eStatus.replaceAll("_", " ")}
                        </span>
                        {l.latest_email?.failure_reason && (
                          <p className="mt-1 max-w-[200px] truncate text-[10px] text-[#FCA5A5]" title={l.latest_email.failure_reason}>
                            {l.latest_email.failure_reason}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewId(l.id)}
                            className="border border-white/15 p-1.5 text-white/75 hover:text-white"
                            title="Preview PDF"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <a
                            href={`/api/admin/offer-letters/${l.id}/pdf`}
                            className="border border-white/15 p-1.5 text-white/75 hover:text-white"
                            title="Download PDF"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </a>
                          {l.document_status !== "voided" && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === l.id}
                                onClick={() => handleResend(l.id)}
                                className="border border-white/15 p-1.5 text-[#4285F4] hover:bg-[#4285F4]/10"
                                title="Send / Resend Email"
                              >
                                <Mail className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={busyId === l.id}
                                onClick={() => handleReissue(l.authorized_intern_id, l.id)}
                                className="border border-white/15 p-1.5 text-[#FBBC05] hover:bg-[#FBBC05]/10"
                                title="Reissue Corrected Letter"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={busyId === l.id}
                                onClick={() => handleVoid(l.id)}
                                className="border border-white/15 p-1.5 text-[#EA4335] hover:bg-[#EA4335]/10"
                                title="Void Letter"
                              >
                                <Ban className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </GeometricCard>

      {/* PDF Preview Modal */}
      {previewId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="flex h-[85vh] w-full max-w-4xl flex-col border border-white/15 bg-[#0F131D]">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="text-sm font-bold text-white">Offer Letter PDF Preview</span>
              <div className="flex items-center gap-2">
                <a
                  href={`/api/admin/offer-letters/${previewId}/pdf`}
                  className="bg-[#4285F4] px-3 py-1.5 text-xs font-bold text-white"
                >
                  Download PDF
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewId(null)}
                  className="p-1 text-white/70 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <iframe
              src={`/api/admin/offer-letters/${previewId}/pdf?inline=1`}
              title="Offer Letter PDF Preview"
              className="h-full w-full bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
