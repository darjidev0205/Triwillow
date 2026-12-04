"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Award, Download, ExternalLink, Eye, RefreshCw, Search, ShieldAlert } from "lucide-react";
import { toast } from "sonner";

interface EligibleItem {
  enrollment_id: string;
  intern_id: string;
  full_name: string;
  email: string;
  domain_name: string;
  program_title: string;
  actual_completion_date: string | null;
}

interface CertRow {
  id: string;
  certificate_reference: string | null;
  verification_id: string;
  intern_id: string | null;
  student_full_name: string;
  email: string;
  domain_name: string | null;
  program_name: string;
  actual_completion_date: string;
  issue_date: string | null;
  status: string;
  intern_download_count: number;
  last_intern_download_at: string | null;
  email_status: string;
}

export function AdminCertificatesPhase5Client({ canManage }: { canManage: boolean }) {
  const [stats, setStats] = useState<Record<string, number>>({});
  const [awaiting, setAwaiting] = useState<EligibleItem[]>([]);
  const [certs, setCerts] = useState<CertRow[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);
    const res = await fetch(`/api/admin/certificates?${params.toString()}`);
    const data = await res.json();
    setStats(data.stats || {});
    setAwaiting(data.awaitingIssuance || []);
    setCerts(data.certificates || []);
    setLoading(false);
  }, [search, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  async function issueCertificate(enrollmentId: string) {
    setBusyId(enrollmentId);
    try {
      const res = await fetch("/api/admin/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "issue", enrollment_id: enrollmentId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to issue certificate");
        return;
      }
      toast.success(
        `Certificate ${data.certificate.certificate_reference || data.certificate.verification_id} issued.`
      );
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function reissueCertificate(certId: string) {
    const reason = window.prompt("Enter reason for certificate correction / reissuance:");
    if (!reason?.trim()) return;
    setBusyId(certId);
    try {
      const res = await fetch("/api/admin/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reissue", certificate_id: certId, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Reissuance failed");
        return;
      }
      toast.success("Certificate reissued as new version.");
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function revokeCertificate(certId: string) {
    const reason = window.prompt("Enter mandatory revocation reason:");
    if (!reason?.trim()) return;
    setBusyId(certId);
    try {
      const res = await fetch("/api/admin/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "revoke", certificate_id: certId, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Revocation failed");
        return;
      }
      toast.success("Certificate revoked.");
      await load();
    } finally {
      setBusyId(null);
    }
  }

  const csvUrl = `/api/admin/certificates?format=csv&search=${encodeURIComponent(search)}&status=${encodeURIComponent(statusFilter)}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">
            Certificate Governance &amp; Automation
          </h1>
          <p className="mt-1 text-xs text-white/60">
            Issue verified certificates, manage templates, track intern downloads, and govern revocations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/certificates/templates"
            className="border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white hover:border-[#4285F4]"
          >
            Manage Templates
          </Link>
          <a
            href={csvUrl}
            className="inline-flex items-center gap-1.5 bg-[#34A853] px-3 py-2 text-xs font-bold text-white"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
        </div>
      </div>

      {/* Live Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {[
          { label: "Eligible", val: stats.totalEligible ?? 0, color: "text-white" },
          { label: "Awaiting Issue", val: stats.awaitingIssuance ?? 0, color: "text-[#FBBC05]" },
          { label: "Issued", val: stats.issued ?? 0, color: "text-[#34A853]" },
          { label: "Reissued", val: stats.reissued ?? 0, color: "text-[#4285F4]" },
          { label: "Revoked", val: stats.revoked ?? 0, color: "text-[#EA4335]" },
          { label: "Gen. Failed", val: stats.generationFailed ?? 0, color: "text-[#EA4335]" },
          { label: "Intern DLs", val: stats.totalInternDownloads ?? 0, color: "text-[#4285F4]" },
          { label: "Email Failed", val: stats.emailFailures ?? 0, color: "text-[#EA4335]" },
        ].map((s) => (
          <div key={s.label} className="border border-white/10 bg-[#14151C] p-3">
            <div className="text-[10px] uppercase tracking-wider text-white/50">{s.label}</div>
            <div className={`mt-1 font-display text-xl font-extrabold ${s.color}`}>{s.val}</div>
          </div>
        ))}
      </div>

      {/* Awaiting Issuance Queue */}
      {awaiting.length > 0 && (
        <div className="border border-[#FBBC05]/30 bg-[#14151C] p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-[#FBBC05]">
            Eligible Interns Awaiting Certificate Issuance ({awaiting.length})
          </h2>
          <div className="space-y-2">
            {awaiting.map((e) => (
              <div
                key={e.enrollment_id}
                className="flex flex-wrap items-center justify-between gap-3 border border-white/10 bg-white/[0.02] p-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-white">
                    {e.full_name} <span className="font-mono text-white/60">({e.intern_id})</span>
                  </div>
                  <div className="text-white/55">
                    {e.email} · {e.domain_name} · Completed:{" "}
                    {e.actual_completion_date ? e.actual_completion_date.slice(0, 10) : "Verified"}
                  </div>
                </div>
                {canManage && (
                  <button
                    type="button"
                    disabled={busyId === e.enrollment_id}
                    onClick={() => void issueCertificate(e.enrollment_id)}
                    className="inline-flex items-center gap-1.5 bg-[#34A853] px-3 py-1.5 font-bold text-white disabled:opacity-50"
                  >
                    <Award className="h-3.5 w-3.5" />
                    {busyId === e.enrollment_id ? "Generating PDF..." : "Generate & Issue"}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-wrap gap-3 border border-white/10 bg-[#14151C] p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-white/40" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Certificate ID, Intern ID, name, or email..."
            className="w-full border border-white/15 bg-[#0C0D12] py-2 pl-9 pr-3 text-xs text-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-white/15 bg-[#0C0D12] px-3 py-2 text-xs text-white"
        >
          <option value="">All Statuses</option>
          <option value="issued">Issued</option>
          <option value="reissued">Reissued</option>
          <option value="superseded">Superseded</option>
          <option value="revoked">Revoked</option>
          <option value="generation_failed">Generation Failed</option>
        </select>
      </div>

      {/* Certificates Directory */}
      <div className="overflow-x-auto border border-white/10 bg-[#14151C]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 bg-white/[0.03] text-[11px] uppercase text-white/55">
            <tr>
              <th className="px-3 py-3">Certificate Ref</th>
              <th className="px-3 py-3">Candidate</th>
              <th className="px-3 py-3">Domain / Program</th>
              <th className="px-3 py-3">Issued</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Intern DLs</th>
              <th className="px-3 py-3">Email</th>
              <th className="px-3 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-white/50">
                  Loading certificates...
                </td>
              </tr>
            ) : certs.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-white/50">
                  No certificates found.
                </td>
              </tr>
            ) : (
              certs.map((c) => (
                <tr key={c.id} className="hover:bg-white/[0.02]">
                  <td className="px-3 py-3 font-mono font-bold text-white">
                    {c.certificate_reference || c.verification_id}
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-semibold text-white">{c.student_full_name}</div>
                    <div className="text-[11px] text-white/50">
                      {c.intern_id} · {c.email}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-white/80">{c.domain_name || c.program_name}</td>
                  <td className="px-3 py-3 text-white/60">
                    {c.issue_date ? c.issue_date.slice(0, 10) : "—"}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                        c.status === "issued" || c.status === "reissued"
                          ? "bg-[#34A853]/15 text-[#34A853]"
                          : c.status === "revoked" || c.status === "generation_failed"
                          ? "bg-[#EA4335]/15 text-[#EA4335]"
                          : "bg-white/10 text-white/60"
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-white/80">
                    {c.intern_download_count || 0}
                  </td>
                  <td className="px-3 py-3 text-[11px] text-white/60">{c.email_status}</td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {["issued", "reissued"].includes(c.status) && (
                        <>
                          <a
                            href={`/api/intern/certificates/${c.id}/download?preview=1`}
                            target="_blank"
                            rel="noreferrer"
                            className="border border-white/15 p-1.5 text-white hover:border-[#4285F4]"
                            title="Preview PDF"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </a>
                          <Link
                            href={`/verify/${c.verification_id}`}
                            target="_blank"
                            className="border border-white/15 p-1.5 text-white hover:border-[#34A853]"
                            title="Public Verification"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          {canManage && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === c.id}
                                onClick={() => void reissueCertificate(c.id)}
                                className="border border-white/15 p-1.5 text-[#4285F4] hover:border-[#4285F4]"
                                title="Correct & Reissue"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={busyId === c.id}
                                onClick={() => void revokeCertificate(c.id)}
                                className="border border-white/15 p-1.5 text-[#EA4335] hover:border-[#EA4335]"
                                title="Revoke"
                              >
                                <ShieldAlert className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
