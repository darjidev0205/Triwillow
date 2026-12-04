"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, FileCheck2, Search } from "lucide-react";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { formatDate } from "@/lib/utils";

export interface AdminReviewQueueRow {
  id: string;
  version_number: number;
  status: string;
  submitted_at: string;
  student: { full_name: string; email: string } | null;
  project: { code: string; title: string; difficulty: string } | null;
  domain: { id: string; name: string } | null;
  latest_score: number | null;
}

export function AdminReviewsDashboardClient({
  submissions,
  domains,
  avgTurnaroundHours,
}: {
  submissions: AdminReviewQueueRow[];
  domains: Array<{ id: string; name: string }>;
  avgTurnaroundHours: number | null;
}) {
  const [query, setQuery] = React.useState("");
  const [domainFilter, setDomainFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [difficultyFilter, setDifficultyFilter] = React.useState("all");

  const stats = React.useMemo(() => {
    const total = submissions.length;
    const pending = submissions.filter((s) =>
      ["submitted", "resubmitted"].includes(s.status)
    ).length;
    const underReview = submissions.filter((s) => s.status === "under_review").length;
    const revisionReq = submissions.filter((s) => s.status === "revision_required").length;
    const approved = submissions.filter((s) => s.status === "approved").length;
    const rejected = submissions.filter((s) => s.status === "rejected").length;
    return { total, pending, underReview, revisionReq, approved, rejected };
  }, [submissions]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return submissions.filter((s) => {
      if (domainFilter !== "all" && s.domain?.id !== domainFilter) return false;
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (difficultyFilter !== "all" && s.project?.difficulty !== difficultyFilter) return false;
      if (q) {
        const hay = `${s.student?.full_name ?? ""} ${s.student?.email ?? ""} ${
          s.project?.code ?? ""
        } ${s.project?.title ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [submissions, query, domainFilter, statusFilter, difficultyFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white">
          Project Reviews Queue
        </h1>
        <p className="mt-1 text-sm text-white/65">
          Evaluate intern submissions, assign rubric scores, request revisions, and track verified approvals.
        </p>
      </div>

      {/* Stats */}
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 lg:grid lg:grid-cols-6 lg:overflow-visible">
        {[
          { label: "Total Submitted", value: stats.total, color: "#4285F4" },
          { label: "Pending Queue", value: stats.pending, color: "#4285F4" },
          { label: "Under Review", value: stats.underReview, color: "#FBBC05" },
          { label: "Revision Req.", value: stats.revisionReq, color: "#FBBC05" },
          { label: "Approved", value: stats.approved, color: "#34A853" },
          {
            label: "Avg Turnaround",
            value: avgTurnaroundHours !== null ? `${avgTurnaroundHours}h` : "—",
            color: "#EA4335",
          },
        ].map((c) => (
          <div key={c.label} className="min-w-[155px] snap-start lg:min-w-0">
            <GeometricCard accentColor={c.color} surface="dark" cut={12} interactive={false}>
              <div className="p-4">
                <p className="text-[10px] font-bold uppercase text-white/60">{c.label}</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-white">{c.value}</p>
              </div>
            </GeometricCard>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="grid gap-3 border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Intern name, email, project..."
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
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-white/15 bg-[#0B0E14] px-3 py-2 text-xs text-white"
        >
          <option value="all">All Statuses</option>
          <option value="submitted">Submitted</option>
          <option value="resubmitted">Resubmitted</option>
          <option value="under_review">Under Review</option>
          <option value="revision_required">Revision Required</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className="border border-white/15 bg-[#0B0E14] px-3 py-2 text-xs text-white"
        >
          <option value="all">All Difficulties</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      {/* Table */}
      <GeometricCard accentColor="#4285F4" surface="dark" cut={16} interactive={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-white/[0.03] text-[11px] uppercase text-white/60">
              <tr>
                <th className="px-4 py-3">Intern</th>
                <th className="px-4 py-3">Project &amp; Domain</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-white/50">
                    <FileCheck2 className="mx-auto mb-2 h-6 w-6 opacity-50" />
                    No submissions match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{s.student?.full_name ?? "—"}</p>
                      <p className="text-[11px] text-white/55">{s.student?.email ?? "—"}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">
                        {s.project?.code} — {s.project?.title}
                      </p>
                      <p className="text-[11px] text-white/55">{s.domain?.name ?? "—"}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-white/80">v{s.version_number}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase text-white/85">
                        {s.status === "approved" ? (
                          <CheckCircle2 className="h-3 w-3 text-[#34A853]" />
                        ) : (
                          <Clock className="h-3 w-3 text-[#FBBC05]" />
                        )}
                        {s.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-white">
                      {s.latest_score !== null ? `${s.latest_score}/100` : "—"}
                    </td>
                    <td className="px-4 py-3 text-white/60">{formatDate(s.submitted_at)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/reviews/${s.id}`}
                        className="inline-flex items-center gap-1 bg-[#4285F4] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#3367D6]"
                      >
                        Review <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </GeometricCard>
    </div>
  );
}
