"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, FileCheck2, Search } from "lucide-react";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { formatDate } from "@/lib/utils";

export interface InternSubmissionRow {
  id: string;
  project_id: string;
  version_number: number;
  status: string;
  submitted_at: string;
  project?: { id: string; code: string; title: string; difficulty: string } | null;
  reviews?: Array<{
    id: string;
    decision: string;
    total_score: number;
    feedback: string;
    reviewed_at: string;
  }>;
  attachments?: Array<{ id: string; file_name: string }>;
}

const STATUS_BADGE: Record<string, string> = {
  draft: "border-white/20 bg-white/5 text-white/70",
  submitted: "border-[#4285F4]/40 bg-[#4285F4]/15 text-[#60A5FA]",
  resubmitted: "border-[#4285F4]/40 bg-[#4285F4]/15 text-[#60A5FA]",
  under_review: "border-[#FBBC05]/40 bg-[#FBBC05]/15 text-[#FBBC05]",
  revision_required: "border-[#FBBC05]/40 bg-[#FBBC05]/15 text-[#FBBC05]",
  approved: "border-[#34A853]/40 bg-[#34A853]/15 text-[#34A853]",
  rejected: "border-[#EA4335]/40 bg-[#EA4335]/15 text-[#FCA5A5]",
  withdrawn: "border-white/15 bg-white/5 text-white/50",
};

export function InternSubmissionsClient({
  submissions,
}: {
  submissions: InternSubmissionRow[];
}) {
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [query, setQuery] = React.useState("");

  const stats = React.useMemo(() => {
    const pending = submissions.filter((s) =>
      ["submitted", "resubmitted", "under_review"].includes(s.status)
    ).length;
    const revisions = submissions.filter((s) => s.status === "revision_required").length;
    const approved = submissions.filter((s) => s.status === "approved").length;
    const rejected = submissions.filter((s) => s.status === "rejected").length;
    return { total: submissions.length, pending, revisions, approved, rejected };
  }, [submissions]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return submissions.filter((s) => {
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (q) {
        const hay = `${s.project?.code ?? ""} ${s.project?.title ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [submissions, statusFilter, query]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
          My Submissions
        </h1>
        <p className="mt-1 text-sm text-white/65">
          Track submission versions, reviewer feedback, evaluation scores, and resubmissions.
        </p>
      </div>

      {/* Horizontal swipe stats on mobile */}
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-5 sm:overflow-visible">
        {[
          { label: "Total", value: stats.total, color: "#4285F4" },
          { label: "Pending Review", value: stats.pending, color: "#FBBC05" },
          { label: "Revision Req.", value: stats.revisions, color: "#FBBC05" },
          { label: "Approved", value: stats.approved, color: "#34A853" },
          { label: "Rejected", value: stats.rejected, color: "#EA4335" },
        ].map((c) => (
          <div key={c.label} className="min-w-[150px] snap-start sm:min-w-0">
            <GeometricCard accentColor={c.color} surface="dark" cut={12} interactive={false}>
              <div className="p-4">
                <p className="text-[10px] font-bold uppercase text-white/60">{c.label}</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-white">{c.value}</p>
              </div>
            </GeometricCard>
          </div>
        ))}
      </div>

      <div className="grid gap-3 border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by project code or title..."
            className="w-full border border-white/15 bg-[#0B0E14] py-2 pr-3 pl-9 text-xs text-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-white/15 bg-[#0B0E14] px-3 py-2 text-xs text-white"
        >
          <option value="all">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="submitted">Submitted</option>
          <option value="under_review">Under Review</option>
          <option value="revision_required">Revision Required</option>
          <option value="resubmitted">Resubmitted</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="border border-dashed border-white/15 p-10 text-center">
          <FileCheck2 className="mx-auto h-8 w-8 text-white/35" />
          <p className="mt-2 text-sm font-semibold text-white">No submissions found</p>
          <p className="mt-1 text-xs text-white/55">
            Start a project from your domain library and submit your deliverables for evaluation.
          </p>
          <Link
            href="/intern/projects"
            className="mt-4 inline-flex items-center gap-1 bg-[#4285F4] px-4 py-2 text-xs font-bold text-white"
          >
            Explore Projects <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((s) => {
            const latestReview = s.reviews?.[0];
            return (
              <GeometricCard key={s.id} accentColor="#4285F4" surface="dark" cut={14} interactive={false}>
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-white/75">
                        {s.project?.code} · v{s.version_number}
                      </span>
                      <span
                        className={`border px-2 py-0.5 text-[10px] font-bold uppercase ${
                          STATUS_BADGE[s.status] ?? "border-white/20 text-white/70"
                        }`}
                      >
                        {s.status.replace("_", " ")}
                      </span>
                      {latestReview && (
                        <span className="border border-[#34A853]/40 bg-[#34A853]/15 px-2 py-0.5 text-[10px] font-bold text-[#34A853]">
                          Score: {latestReview.total_score}/100
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-base font-bold text-white">
                      {s.project?.title ?? "Project Submission"}
                    </h3>
                    <p className="text-xs text-white/55">
                      Submitted: {formatDate(s.submitted_at)} · Attachments: {s.attachments?.length ?? 0}
                    </p>
                    {latestReview?.feedback && (
                      <p className="mt-2 border-l-2 border-[#FBBC05] pl-3 text-xs text-white/80">
                        <strong>Feedback:</strong> {latestReview.feedback}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <Link
                      href={`/intern/projects/${s.project_id}/submit`}
                      className="bg-[#4285F4] px-4 py-2 text-xs font-bold text-white hover:bg-[#3367D6]"
                    >
                      {s.status === "revision_required" || s.status === "draft"
                        ? "Edit / Resubmit"
                        : "View Submission"}
                    </Link>
                  </div>
                </div>
              </GeometricCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
