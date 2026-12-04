"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Search, ExternalLink } from "lucide-react";

interface CompletionRow {
  enrollment_id: string;
  intern_id: string;
  full_name: string;
  email: string;
  batch_name: string;
  domain_id: string;
  domain_name: string;
  required_projects_count: number;
  approved_projects_count: number;
  progress_percentage: number;
  average_project_score: number | null;
  assessment_result: string;
  official_start_date: string;
  scheduled_end_date: string;
  actual_completion_date: string | null;
  enrollment_status: string;
  completion_status: string;
  certificate_eligible: boolean;
}

export function AdminCompletionsClient() {
  const [rows, setRows] = useState<CompletionRow[]>([]);
  const [stats, setStats] = useState<Record<string, number>>({});
  const [domains, setDomains] = useState<Array<{ id: string; name: string }>>([]);
  const [search, setSearch] = useState("");
  const [domainId, setDomainId] = useState("");
  const [completionStatus, setCompletionStatus] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (domainId) params.set("domainId", domainId);
      if (completionStatus) params.set("completionStatus", completionStatus);

      const res = await fetch(`/api/admin/completions?${params.toString()}`);
      const data = await res.json();
      if (!active) return;
      setRows(data.rows || []);
      setStats(data.stats || {});
      setDomains(data.domains || []);
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [search, domainId, completionStatus]);

  const csvUrl = `/api/admin/completions?format=csv&search=${encodeURIComponent(search)}&domainId=${encodeURIComponent(domainId)}&completionStatus=${encodeURIComponent(completionStatus)}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">
            Program Completion Directory
          </h1>
          <p className="mt-1 text-xs text-white/60">
            Track verified progress, final assessments, completion approvals, and certificate eligibility.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/completion-settings"
            className="border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white hover:border-[#4285F4]"
          >
            Completion Rules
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

      {/* Live Stats Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {[
          { label: "Active", val: stats.totalActive ?? 0, color: "text-white" },
          { label: "100% Projects", val: stats.fullProjectProgress ?? 0, color: "text-[#4285F4]" },
          { label: "Assess. Pending", val: stats.assessmentPending ?? 0, color: "text-[#FBBC05]" },
          { label: "Assess. Failed", val: stats.assessmentFailed ?? 0, color: "text-[#EA4335]" },
          { label: "Awaiting Approval", val: stats.awaitingApproval ?? 0, color: "text-[#FBBC05]" },
          { label: "Completed", val: stats.completed ?? 0, color: "text-[#34A853]" },
          { label: "Cert. Eligible", val: stats.certificateEligible ?? 0, color: "text-[#34A853]" },
          { label: "Expired", val: stats.expired ?? 0, color: "text-[#EA4335]" },
        ].map((s) => (
          <div key={s.label} className="border border-white/10 bg-[#14151C] p-3">
            <div className="text-[10px] uppercase tracking-wider text-white/50">{s.label}</div>
            <div className={`mt-1 font-display text-xl font-extrabold ${s.color}`}>{s.val}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 border border-white/10 bg-[#14151C] p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-white/40" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Intern ID, name, or email..."
            className="w-full border border-white/15 bg-[#0C0D12] py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-[#4285F4]"
          />
        </div>
        <select
          value={domainId}
          onChange={(e) => setDomainId(e.target.value)}
          className="border border-white/15 bg-[#0C0D12] px-3 py-2 text-xs text-white"
        >
          <option value="">All Domains</option>
          {domains.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={completionStatus}
          onChange={(e) => setCompletionStatus(e.target.value)}
          className="border border-white/15 bg-[#0C0D12] px-3 py-2 text-xs text-white"
        >
          <option value="">All Statuses</option>
          <option value="in_progress">In Progress</option>
          <option value="project_requirements_completed">Project Requirements Completed</option>
          <option value="assessment_pending">Assessment Pending</option>
          <option value="assessment_failed">Assessment Failed</option>
          <option value="awaiting_final_approval">Awaiting Final Approval</option>
          <option value="certificate_eligible">Certificate Eligible</option>
          <option value="completion_under_review">Under Review / On Hold</option>
          <option value="completion_revoked">Revoked</option>
        </select>
      </div>

      {/* Directory Table */}
      <div className="overflow-x-auto border border-white/10 bg-[#14151C]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 bg-white/[0.03] text-[11px] uppercase text-white/55">
            <tr>
              <th className="px-3 py-3">Intern</th>
              <th className="px-3 py-3">Domain / Batch</th>
              <th className="px-3 py-3">Projects</th>
              <th className="px-3 py-3">Avg Score</th>
              <th className="px-3 py-3">Assessment</th>
              <th className="px-3 py-3">Dates</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-white/50">
                  Loading completion records...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-white/50">
                  No matching enrollments found.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.enrollment_id} className="hover:bg-white/[0.02]">
                  <td className="px-3 py-3">
                    <div className="font-semibold text-white">{r.full_name}</div>
                    <div className="font-mono text-[11px] text-white/55">{r.intern_id}</div>
                    <div className="text-[11px] text-white/45">{r.email}</div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="text-white/90">{r.domain_name}</div>
                    <div className="text-[11px] text-white/50">{r.batch_name}</div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-bold text-[#4285F4]">{r.progress_percentage}%</div>
                    <div className="text-[11px] text-white/55">
                      {r.approved_projects_count}/{r.required_projects_count} approved
                    </div>
                  </td>
                  <td className="px-3 py-3 text-white/80">
                    {r.average_project_score !== null ? `${r.average_project_score}/100` : "—"}
                  </td>
                  <td className="px-3 py-3 text-white/80">{r.assessment_result}</td>
                  <td className="px-3 py-3 text-[11px] text-white/60">
                    <div>Start: {r.official_start_date.slice(0, 10)}</div>
                    <div>End: {r.scheduled_end_date.slice(0, 10)}</div>
                    {r.actual_completion_date && (
                      <div className="text-[#34A853]">
                        Done: {r.actual_completion_date.slice(0, 10)}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase ${
                        r.certificate_eligible
                          ? "bg-[#34A853]/15 text-[#34A853]"
                          : r.completion_status === "awaiting_final_approval"
                          ? "bg-[#FBBC05]/15 text-[#FBBC05]"
                          : "bg-white/10 text-white/75"
                      }`}
                    >
                      {r.completion_status.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <Link
                      href={`/admin/completions/${r.enrollment_id}`}
                      className="inline-flex items-center gap-1 border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-white hover:border-[#4285F4]"
                    >
                      Review <ExternalLink className="h-3 w-3" />
                    </Link>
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
