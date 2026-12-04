"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Search,
  Download,
  Plus,
  Send,
  CheckCircle2,
  ArrowUpDown,
  ExternalLink,
} from "lucide-react";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { formatDate } from "@/lib/utils";

export interface AuthorizedInternListItem {
  id: string;
  intern_id: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  assigned_domain_id: string | null;
  domain_name: string;
  domain_color: string;
  batch_name: string | null;
  program_duration_days: number;
  official_start_date: string;
  scheduled_end_date: string;
  authorization_status: string;
  payment_required: boolean;
  payment_status: string;
  invitation_status: string;
  activated_at: string | null;
  last_login_at: string | null;
  created_at: string;
}

const AUTH_STATUS_STYLE: Record<string, { bg: string; text: string }> = {
  active: { bg: "rgba(52,168,83,0.16)", text: "#34A853" },
  invited: { bg: "rgba(66,133,244,0.16)", text: "#60A5FA" },
  approved: { bg: "rgba(66,133,244,0.16)", text: "#60A5FA" },
  pending_payment: { bg: "rgba(251,188,5,0.16)", text: "#FBBC05" },
  draft: { bg: "rgba(156,163,175,0.16)", text: "#9CA3AF" },
  suspended: { bg: "rgba(234,67,53,0.16)", text: "#EA4335" },
  revoked: { bg: "rgba(234,67,53,0.16)", text: "#EA4335" },
  archived: { bg: "rgba(107,114,128,0.16)", text: "#9CA3AF" },
};

export function AdminInternsClient({
  interns,
  domains,
  canManage,
}: {
  interns: AuthorizedInternListItem[];
  domains: { id: string; name: string }[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [domainFilter, setDomainFilter] = React.useState("all");
  const [paymentFilter, setPaymentFilter] = React.useState("all");
  const [sortBy, setSortBy] = React.useState<"newest" | "name" | "start_date">("newest");
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = interns.filter((i) => {
      if (statusFilter !== "all" && i.authorization_status !== statusFilter) return false;
      if (domainFilter !== "all" && i.assigned_domain_id !== domainFilter) return false;
      if (paymentFilter !== "all" && i.payment_status !== paymentFilter) return false;
      if (!q) return true;
      return (
        i.full_name.toLowerCase().includes(q) ||
        i.email.toLowerCase().includes(q) ||
        (i.intern_id ?? "").toLowerCase().includes(q) ||
        (i.batch_name ?? "").toLowerCase().includes(q) ||
        i.domain_name.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "name") return a.full_name.localeCompare(b.full_name);
      if (sortBy === "start_date") return b.official_start_date.localeCompare(a.official_start_date);
      return b.created_at.localeCompare(a.created_at);
    });
  }, [interns, search, statusFilter, domainFilter, paymentFilter, sortBy]);

  const handleQuickAction = async (id: string, action: "approve" | "send_invite") => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/authorized-interns/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Action failed.");
        return;
      }
      if (action === "send_invite") {
        if (data.emailResult?.status === "sent") {
          toast.success("Activation invite email dispatched.");
        } else {
          toast.warning(
            `Candidate provisioned, but email status is "${data.invitationStatus}". Configure Brevo/Resend SMTP to send live emails.`
          );
        }
      } else {
        toast.success("Intern approved.");
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center border border-[#34A853]/35 bg-[#34A853]/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#34A853]">
            Private Invite-Only Registry
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-white">
            Authorized Interns Directory
          </h1>
          <p className="mt-1 text-sm text-white/60">
            Manage approved candidates, manual payment verification, activation links, and portal access.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <TriwiilowButton
            href="/api/admin/authorized-interns?format=csv"
            variant="outline"
            size="compact"
            tone="dark"
          >
            <Download className="h-4 w-4" /> Export CSV
          </TriwiilowButton>
          {canManage && (
            <TriwiilowButton
              href="/admin/interns/new"
              variant="primary"
              size="compact"
              arrow="right"
            >
              <Plus className="h-4 w-4" /> Authorize New Intern
            </TriwiilowButton>
          )}
        </div>
      </div>

      {/* Filters */}
      <GeometricCard accentColor="#4285F4" surface="dark" cut={14} interactive={false}>
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, Intern ID, domain, or batch..."
              className="h-10 w-full border border-white/15 bg-[#0B0E14] pl-9 pr-3 text-sm text-white placeholder:text-white/35 focus:border-[#4285F4] focus:outline-none"
            />
          </div>

          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="h-10 border border-white/15 bg-[#0B0E14] px-3 text-xs text-white focus:border-[#4285F4] focus:outline-none"
          >
            <option value="all">All Domains ({domains.length})</option>
            {domains.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 border border-white/15 bg-[#0B0E14] px-3 text-xs text-white focus:border-[#4285F4] focus:outline-none"
          >
            <option value="all">All Auth Statuses</option>
            <option value="draft">Draft</option>
            <option value="pending_payment">Pending Payment</option>
            <option value="approved">Approved</option>
            <option value="invited">Invited</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="revoked">Revoked</option>
            <option value="archived">Archived</option>
          </select>

          <div className="flex gap-2">
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="h-10 w-full border border-white/15 bg-[#0B0E14] px-3 text-xs text-white focus:border-[#4285F4] focus:outline-none"
            >
              <option value="all">All Payments</option>
              <option value="verified">Verified</option>
              <option value="pending">Pending</option>
              <option value="waived">Fee Waived</option>
              <option value="not_required">Not Required</option>
              <option value="refunded">Refunded</option>
            </select>
            <button
              type="button"
              onClick={() =>
                setSortBy((s) => (s === "newest" ? "name" : s === "name" ? "start_date" : "newest"))
              }
              title={`Sorting by: ${sortBy}`}
              className="flex h-10 shrink-0 items-center gap-1 border border-white/15 bg-[#0B0E14] px-3 text-xs text-white/75 hover:text-white"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </GeometricCard>

      {/* Table */}
      <GeometricCard accentColor="#34A853" surface="dark" cut={18} interactive={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-[#080B10] text-[11px] font-bold uppercase tracking-wider text-white/55">
              <tr>
                <th className="px-4 py-3.5">Intern ID & Candidate</th>
                <th className="px-4 py-3.5">Domain & Duration</th>
                <th className="px-4 py-3.5">Payment</th>
                <th className="px-4 py-3.5">Auth & Invite Status</th>
                <th className="px-4 py-3.5">Dates / Last Login</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.map((item) => {
                const st = AUTH_STATUS_STYLE[item.authorization_status] ?? AUTH_STATUS_STYLE.draft;
                const canSendInvite =
                  canManage &&
                  ["approved", "draft"].includes(item.authorization_status) &&
                  (!item.payment_required ||
                    ["verified", "waived"].includes(item.payment_status));

                return (
                  <tr key={item.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/admin/interns/${item.id}`}
                        className="font-mono text-xs font-bold text-[#4285F4] hover:underline"
                      >
                        {item.intern_id ?? "PENDING-ID"}
                      </Link>
                      <p className="mt-0.5 font-semibold text-white">{item.full_name}</p>
                      <p className="text-xs text-white/55">{item.email}</p>
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold"
                        style={{
                          backgroundColor: `${item.domain_color}22`,
                          color: item.domain_color,
                        }}
                      >
                        {item.domain_name}
                      </span>
                      <p className="mt-1 text-xs text-white/55">
                        {item.program_duration_days} days
                        {item.batch_name ? ` • ${item.batch_name}` : ""}
                      </p>
                    </td>

                    <td className="px-4 py-3.5">
                      <span className="inline-flex border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] font-semibold uppercase text-white/85">
                        {item.payment_status.replace("_", " ")}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className="inline-flex px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider"
                        style={{ backgroundColor: st.bg, color: st.text }}
                      >
                        {item.authorization_status.replace("_", " ")}
                      </span>
                      <p className="mt-1 text-[11px] text-white/50">
                        Invite: {item.invitation_status.replace("_", " ")}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 text-xs text-white/65">
                      <p>
                        {formatDate(item.official_start_date)} → {formatDate(item.scheduled_end_date)}
                      </p>
                      <p className="mt-1 text-[11px] text-white/45">
                        {item.last_login_at
                          ? `Last login: ${formatDate(item.last_login_at)}`
                          : item.activated_at
                            ? "Activated (no login yet)"
                            : "Not activated yet"}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {canManage && item.authorization_status === "draft" && (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleQuickAction(item.id, "approve")}
                            className="inline-flex items-center gap-1 border border-[#34A853]/40 bg-[#34A853]/15 px-2.5 py-1 text-xs font-semibold text-[#34A853] hover:bg-[#34A853]/25 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                        )}
                        {canSendInvite && (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleQuickAction(item.id, "send_invite")}
                            className="inline-flex items-center gap-1 border border-[#4285F4]/40 bg-[#4285F4]/15 px-2.5 py-1 text-xs font-semibold text-[#60A5FA] hover:bg-[#4285F4]/25 disabled:opacity-50"
                          >
                            <Send className="h-3.5 w-3.5" /> Invite
                          </button>
                        )}
                        <Link
                          href={`/admin/interns/${item.id}`}
                          className="inline-flex items-center gap-1 border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/10"
                        >
                          Manage <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm text-white/50">
                    No authorized interns matched your search filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </GeometricCard>
    </div>
  );
}
