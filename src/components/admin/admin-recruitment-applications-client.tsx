"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CreditCard, Download, Search, UserPlus } from "lucide-react";
import { toast } from "sonner";

interface AppRow {
  id: string;
  reference_id: string | null;
  applicant_name: string | null;
  applicant_email: string | null;
  phone: string | null;
  college: string | null;
  preferred_domain: string | null;
  domain_id: string | null;
  status: string;
  payment_status: string;
  assigned_batch: string | null;
  created_at: string;
  campaign?: { name?: string; fee_paise?: number } | null;
  domain?: { name?: string } | null;
}

export function AdminRecruitmentApplicationsClient() {
  const [apps, setApps] = useState<AppRow[]>([]);
  const [domains, setDomains] = useState<Array<{ id: string; name: string }>>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeApp, setActiveApp] = useState<AppRow | null>(null);
  const [utrRef, setUtrRef] = useState("");
  const [amountInr, setAmountInr] = useState(0);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    const res = await fetch(`/api/admin/recruitment/applications?${params.toString()}`);
    const data = await res.json();
    setApps(data.applications || []);
    setDomains(data.domains || []);
  }, [search, status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function runAppAction(action: string, appId: string, extra?: Record<string, unknown>) {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/recruitment/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, application_id: appId, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Action failed");
        return;
      }
      toast.success(`Updated: ${action.replace(/_/g, " ")}`);
      await load();
      setActiveApp(null);
    } finally {
      setBusy(false);
    }
  }

  async function runBulk(bulkOp: string) {
    if (selectedIds.length === 0) return;
    if (
      !window.confirm(
        `Execute "${bulkOp.replace(/_/g, " ")}" on ${selectedIds.length} selected application(s)?`
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/recruitment/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bulk_action",
          bulk_op: bulkOp,
          application_ids: selectedIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Bulk action failed");
        return;
      }
      const okCount = (data.results || []).filter((r: { ok: boolean }) => r.ok).length;
      toast.success(`Bulk operation completed: ${okCount}/${selectedIds.length} succeeded.`);
      setSelectedIds([]);
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">
            Candidate Applications
          </h1>
          <p className="mt-1 text-xs text-white/60">
            Screen candidates, send Razorpay/UPI payment invitations, verify payments, and provision accounts.
          </p>
        </div>
        <a
          href={`/api/admin/recruitment/applications?format=csv&search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}`}
          className="inline-flex items-center gap-1.5 bg-[#34A853] px-3 py-2 text-xs font-bold text-white"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </a>
      </div>

      {/* Filters & Bulk Toolbar */}
      <div className="flex flex-wrap items-center gap-3 border border-white/10 bg-[#14151C] p-4 text-xs">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-white/40" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by email, name, reference, phone, or domain..."
            className="w-full border border-white/15 bg-[#0C0D12] py-2 pl-9 pr-3 text-white"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
        >
          <option value="">All Statuses</option>
          <option value="new_application">New Application</option>
          <option value="shortlisted">Shortlisted</option>
          <option value="approved">Approved</option>
          <option value="payment_pending">Payment Pending</option>
          <option value="payment_verified">Payment Verified</option>
          <option value="intern_account_created">Intern Account Created</option>
          <option value="waitlisted">Waitlisted</option>
          <option value="rejected">Rejected</option>
        </select>

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void runBulk("shortlist")}
              className="border border-[#4285F4] px-3 py-1.5 font-semibold text-[#4285F4]"
            >
              Shortlist ({selectedIds.length})
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runBulk("approve")}
              className="border border-[#34A853] px-3 py-1.5 font-semibold text-[#34A853]"
            >
              Approve ({selectedIds.length})
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runBulk("provision")}
              className="bg-[#34A853] px-3 py-1.5 font-bold text-white"
            >
              Bulk Provision ({selectedIds.length})
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto border border-white/10 bg-[#14151C]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 bg-white/[0.03] text-[11px] uppercase text-white/55">
            <tr>
              <th className="px-3 py-3">
                <input
                  type="checkbox"
                  checked={apps.length > 0 && selectedIds.length === apps.length}
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? apps.map((a) => a.id) : [])
                  }
                />
              </th>
              <th className="px-3 py-3">Reference</th>
              <th className="px-3 py-3">Candidate</th>
              <th className="px-3 py-3">Domain / Campaign</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Payment</th>
              <th className="px-3 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {apps.map((a) => (
              <tr key={a.id} className="hover:bg-white/[0.02]">
                <td className="px-3 py-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(a.id)}
                    onChange={(e) =>
                      setSelectedIds((prev) =>
                        e.target.checked ? [...prev, a.id] : prev.filter((id) => id !== a.id)
                      )
                    }
                  />
                </td>
                <td className="px-3 py-3 font-mono text-white/80">
                  {a.reference_id || a.id.slice(0, 8)}
                </td>
                <td className="px-3 py-3">
                  <div className="font-semibold text-white">{a.applicant_name || "Candidate"}</div>
                  <div className="text-[11px] text-white/55">{a.applicant_email}</div>
                </td>
                <td className="px-3 py-3">
                  <div className="text-white/90">
                    {a.domain?.name || a.preferred_domain || "Unassigned"}
                  </div>
                  <div className="text-[11px] text-white/50">{a.campaign?.name || "—"}</div>
                </td>
                <td className="px-3 py-3 uppercase text-[10px] font-bold text-[#4285F4]">
                  {a.status.replace(/_/g, " ")}
                </td>
                <td className="px-3 py-3 uppercase text-[10px] text-white/75">
                  {a.payment_status.replace(/_/g, " ")}
                </td>
                <td className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveApp(a);
                      setAmountInr((a.campaign?.fee_paise ?? 0) / 100);
                    }}
                    className="border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-white hover:border-[#4285F4]"
                  >
                    Screen
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Screening Modal */}
      {activeApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-xl border border-white/15 bg-[#14151C] p-6 space-y-4 text-xs">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  {activeApp.applicant_name}
                </h2>
                <p className="text-white/60">
                  {activeApp.applicant_email} · {activeApp.phone || "No phone"} ·{" "}
                  {activeApp.college || "No college"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveApp(null)}
                className="text-white/55 hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void runAppAction("shortlist", activeApp.id)}
                className="border border-[#4285F4] px-3 py-1.5 font-semibold text-[#4285F4]"
              >
                Shortlist
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void runAppAction("approve", activeApp.id, {
                    domain_id: activeApp.domain_id || domains[0]?.id,
                  })
                }
                className="inline-flex items-center gap-1 bg-[#34A853] px-3 py-1.5 font-bold text-white"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Approve
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void runAppAction("send_payment_invite", activeApp.id)}
                className="inline-flex items-center gap-1 bg-[#4285F4] px-3 py-1.5 font-bold text-white"
              >
                <CreditCard className="h-3.5 w-3.5" />
                Send Payment Invite
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void runAppAction("provision", activeApp.id)}
                className="inline-flex items-center gap-1 bg-[#FBBC05] px-3 py-1.5 font-bold text-[#171717]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Provision Intern &amp; Offer Letter
              </button>
            </div>

            <div className="border-t border-white/10 pt-4 space-y-2">
              <div className="font-semibold text-white">Manual UPI / Bank Verification</div>
              <div className="flex flex-wrap gap-2">
                <input
                  value={utrRef}
                  onChange={(e) => setUtrRef(e.target.value)}
                  placeholder="UTR / Transaction Reference"
                  className="flex-1 border border-white/15 bg-[#0C0D12] px-3 py-1.5 text-white"
                />
                <input
                  type="number"
                  value={amountInr}
                  onChange={(e) => setAmountInr(Number(e.target.value))}
                  placeholder="INR"
                  className="w-24 border border-white/15 bg-[#0C0D12] px-3 py-1.5 text-white"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void runAppAction("verify_manual_payment", activeApp.id, {
                      utr_reference: utrRef,
                      amount_paise: Math.round(amountInr * 100),
                      method: "manual_upi",
                    })
                  }
                  className="bg-[#34A853] px-3 py-1.5 font-bold text-white"
                >
                  Verify UPI
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
