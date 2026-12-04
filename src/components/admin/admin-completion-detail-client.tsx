"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarPlus, CheckCircle2, FileText, ShieldAlert, XCircle } from "lucide-react";
import { toast } from "sonner";

export function AdminCompletionDetailClient({ enrollmentId }: { enrollmentId: string }) {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [reason, setReason] = useState("");
  const [addedDays, setAddedDays] = useState(7);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/admin/completions/${enrollmentId}`);
    const json = await res.json();
    setData(json);
    setLoading(false);
  }, [enrollmentId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function runAction(action: string, extra?: Record<string, unknown>) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/completions/${enrollmentId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason, notes: reason, ...extra }),
      });
      const out = await res.json();
      if (!res.ok) {
        toast.error(out.error || "Action failed");
        return;
      }
      toast.success(`Action "${action.replace(/_/g, " ")}" applied.`);
      setReason("");
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (loading || !data) {
    return (
      <div className="border border-white/10 bg-[#14151C] p-6 text-sm text-white/60">
        Loading completion review workspace...
      </div>
    );
  }

  const enrollment = data.enrollment as {
    id: string;
    official_start_date: string;
    scheduled_end_date: string;
    actual_completion_date: string | null;
    status: string;
    completion_status: string;
    domain?: { name?: string };
  };
  const authIntern = data.authIntern as {
    intern_id?: string;
    full_name?: string;
    email?: string;
  } | null;
  const report = data.report as {
    verifiedProgressPct: number;
    approvedProjectsCount: number;
    requiredProjectsCount: number;
    averageProjectScore: number | null;
    completionStatus: string;
    eligibleForCompletion: boolean;
    certificateEligible: boolean;
    checks: Array<{ key: string; label: string; met: boolean; applicable: boolean; detail: string }>;
  };
  const submissions = (data.submissions as Array<Record<string, unknown>>) || [];
  const results = (data.results as Array<Record<string, unknown>>) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/completions"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Completion Directory
        </Link>
        <a
          href={`/api/admin/completions/${enrollmentId}?format=pdf`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white hover:border-[#4285F4]"
        >
          <FileText className="h-4 w-4 text-[#4285F4]" />
          Preview Completion Report PDF
        </a>
      </div>

      {/* Candidate Header */}
      <div className="border border-white/10 bg-[#14151C] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white">
              {authIntern?.full_name ?? "Intern"}
            </h1>
            <p className="mt-1 text-xs text-white/65">
              <span className="font-mono text-white">{authIntern?.intern_id ?? "N/A"}</span> ·{" "}
              {authIntern?.email} · {enrollment.domain?.name}
            </p>
            <p className="mt-1 text-xs text-white/50">
              Start: {enrollment.official_start_date.slice(0, 10)} · Scheduled End:{" "}
              {enrollment.scheduled_end_date.slice(0, 10)}
              {enrollment.actual_completion_date
                ? ` · Completed: ${enrollment.actual_completion_date.slice(0, 10)}`
                : ""}
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-white/50">Verified Progress</div>
            <div className="font-display text-2xl font-extrabold text-[#4285F4]">
              {report?.verifiedProgressPct ?? 0}%
            </div>
            <div className="text-xs text-white/60">
              Avg Score: {report?.averageProjectScore ?? "—"}
            </div>
          </div>
        </div>
      </div>

      {/* Checklist & Admin Decision Controls */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="border border-white/10 bg-[#14151C] p-5">
          <h2 className="font-display text-base font-bold text-white">
            Eligibility Verification Checklist
          </h2>
          <div className="mt-4 space-y-2">
            {(report?.checks || [])
              .filter((c) => c.applicable)
              .map((c) => (
                <div
                  key={c.key}
                  className="flex items-center justify-between border border-white/10 bg-white/[0.02] px-3 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">{c.label}</div>
                    <div className="text-[11px] text-white/55">{c.detail}</div>
                  </div>
                  {c.met ? (
                    <CheckCircle2 className="h-4 w-4 text-[#34A853]" />
                  ) : (
                    <XCircle className="h-4 w-4 text-[#FBBC05]" />
                  )}
                </div>
              ))}
          </div>
        </div>

        <div className="border border-white/10 bg-[#14151C] p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-white">
            Administrator Completion Actions
          </h2>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Decision notes or mandatory reason (for override, hold, extension, or revocation)..."
            className="w-full border border-white/15 bg-[#0C0D12] p-3 text-xs text-white outline-none focus:border-[#4285F4]"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAction("approve")}
              className="bg-[#34A853] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              Approve Completion
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAction("clarification_requested")}
              className="border border-[#FBBC05]/50 bg-[#FBBC05]/10 px-3 py-2 text-xs font-semibold text-[#FBBC05]"
            >
              Request Clarification
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAction("on_hold")}
              className="border border-[#EA4335]/50 bg-[#EA4335]/10 px-3 py-2 text-xs font-semibold text-[#FCA5A5]"
            >
              Place On Hold
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAction("override_approved")}
              className="inline-flex items-center gap-1 border border-white/20 px-3 py-2 text-xs font-semibold text-white/80"
            >
              <ShieldAlert className="h-3.5 w-3.5 text-[#FBBC05]" />
              Override Approve
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAction("revoke")}
              className="border border-[#EA4335]/50 px-3 py-2 text-xs font-semibold text-[#EA4335]"
            >
              Revoke Completion
            </button>
          </div>

          <div className="border-t border-white/10 pt-4">
            <div className="text-xs font-semibold text-white">Extend Scheduled End Date</div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                type="number"
                min={1}
                max={180}
                value={addedDays}
                onChange={(e) => setAddedDays(Number(e.target.value))}
                className="w-24 border border-white/15 bg-[#0C0D12] px-3 py-1.5 text-xs text-white"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => void runAction("extend_deadline", { added_days: addedDays })}
                className="inline-flex items-center gap-1.5 bg-[#4285F4] px-3 py-1.5 text-xs font-bold text-white"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                Extend (+{addedDays}d)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Project & Assessment History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="border border-white/10 bg-[#14151C] p-5">
          <h3 className="font-display text-sm font-bold text-white">
            Project Submissions ({submissions.length})
          </h3>
          <div className="mt-3 space-y-2 text-xs">
            {submissions.map((s) => {
              const p = s.project as { title?: string } | null;
              return (
                <div
                  key={String(s.id)}
                  className="flex items-center justify-between border border-white/10 bg-white/[0.02] px-3 py-2"
                >
                  <span className="text-white">{p?.title ?? "Project"}</span>
                  <span className="capitalize text-white/70">
                    v{String(s.version_number)} · {String(s.status).replace(/_/g, " ")}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="border border-white/10 bg-[#14151C] p-5">
          <h3 className="font-display text-sm font-bold text-white">
            Final Assessment Results ({results.length})
          </h3>
          <div className="mt-3 space-y-2 text-xs">
            {results.length === 0 ? (
              <div className="text-white/50">No assessment attempts recorded.</div>
            ) : (
              results.map((r) => (
                <div
                  key={String(r.id)}
                  className="flex items-center justify-between border border-white/10 bg-white/[0.02] px-3 py-2"
                >
                  <span className="text-white">
                    {((r.assessment as { title?: string } | null)?.title) ?? "Assessment"}
                  </span>
                  <span className={r.passed ? "font-bold text-[#34A853]" : "text-[#EA4335]"}>
                    {String(r.percentage)}% ({r.passed ? "Passed" : "Not Passed"})
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
