"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { formatDate } from "@/lib/utils";

interface Props {
  submission: {
    id: string;
    version_number: number;
    status: string;
    project_title: string | null;
    description: string;
    technologies_used: string[];
    learning_outcomes: string | null;
    challenges_faced: string | null;
    github_url: string | null;
    live_url: string | null;
    video_url: string | null;
    drive_url: string | null;
    figma_url: string | null;
    notes: string | null;
    submitted_at: string;
  };
  student: { full_name: string; email: string };
  internId: string | null;
  domainName: string;
  project: { code: string; title: string; difficulty: string };
  passingScore: number;
  rubrics: Array<{
    criterion_key: string;
    criterion_label: string;
    description: string | null;
    max_points: number;
  }>;
  attachments: Array<{
    id: string;
    file_name: string;
    file_kind: string;
    file_size_bytes: number;
    signed_url: string | null;
  }>;
  history: Array<{
    id: string;
    version_number: number;
    status: string;
    submitted_at: string;
    reviews: Array<{
      id: string;
      decision: string;
      total_score: number;
      feedback: string;
      reviewed_at: string;
    }>;
  }>;
  canOverride: boolean;
}

export function AdminReviewWorkspaceClient({
  submission,
  student,
  internId,
  domainName,
  project,
  passingScore,
  rubrics,
  attachments,
  history,
  canOverride,
}: Props) {
  const router = useRouter();
  const [scores, setScores] = React.useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const r of rubrics) init[r.criterion_key] = Math.round(r.max_points * 0.8);
    return init;
  });
  const [feedback, setFeedback] = React.useState("");
  const [overrideGuard, setOverrideGuard] = React.useState(false);
  const [overrideReason, setOverrideReason] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const totalScore = rubrics.reduce((s, r) => s + (scores[r.criterion_key] ?? 0), 0);

  const handleStartReview = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/reviews/${submission.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start_review" }),
      });
      if (res.ok) {
        toast.success("Marked as Under Review.");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDecision = async (decision: "approved" | "revision_required" | "rejected") => {
    if (!feedback.trim() || feedback.trim().length < 5) {
      toast.error("Please enter meaningful feedback for the intern.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submission_id: submission.id,
          decision,
          feedback: feedback.trim(),
          override_passing_guard: overrideGuard,
          override_reason: overrideReason.trim() || undefined,
          rubric_scores: rubrics.map((r) => ({
            criterion_key: r.criterion_key,
            criterion_label: r.criterion_label,
            max_points: r.max_points,
            awarded_points: scores[r.criterion_key] ?? 0,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to submit review.");
        return;
      }
      toast.success(`Submission ${decision.replace("_", " ")} (${totalScore}/100).`);
      router.push("/admin/reviews");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const links = [
    { label: "GitHub Repository", url: submission.github_url },
    { label: "Live Deployment", url: submission.live_url },
    { label: "Figma Prototype", url: submission.figma_url },
    { label: "Google Drive", url: submission.drive_url },
    { label: "Demo Video", url: submission.video_url },
  ].filter((l) => Boolean(l.url));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/reviews"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase text-white/70 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Review Queue
        </Link>

        {["submitted", "resubmitted"].includes(submission.status) && (
          <button
            type="button"
            disabled={busy}
            onClick={handleStartReview}
            className="inline-flex items-center gap-1.5 bg-[#FBBC05] px-4 py-2 text-xs font-bold uppercase text-[#171717]"
          >
            <Play className="h-3.5 w-3.5" /> Start Evaluation
          </button>
        )}
      </div>

      {/* Header */}
      <GeometricCard accentColor="#4285F4" surface="dark" cut={18} interactive={false}>
        <div className="p-6">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono font-bold text-white/80">{project.code}</span>
            <span className="bg-white/10 px-2 py-0.5 text-white">{domainName}</span>
            <span className="bg-white/10 px-2 py-0.5 font-mono text-white/80">
              v{submission.version_number}
            </span>
            <span className="bg-[#4285F4]/20 px-2 py-0.5 font-bold uppercase text-[#60A5FA]">
              {submission.status.replace("_", " ")}
            </span>
          </div>
          <h1 className="mt-3 font-display text-2xl font-extrabold text-white">
            {submission.project_title || project.title}
          </h1>
          <p className="mt-1 text-xs text-white/65">
            Candidate: <strong className="text-white">{student.full_name}</strong> ({student.email}
            {internId ? ` · ${internId}` : ""}) · Submitted {formatDate(submission.submitted_at)}
          </p>
        </div>
      </GeometricCard>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Deliverables & History */}
        <div className="space-y-6 lg:col-span-2">
          <GeometricCard accentColor="#4285F4" surface="dark" cut={16} interactive={false}>
            <div className="space-y-4 p-6">
              <h2 className="font-display text-base font-bold text-white">Submission Details</h2>
              <p className="whitespace-pre-wrap text-sm text-white/80">{submission.description}</p>

              {submission.learning_outcomes && (
                <div>
                  <h3 className="text-xs font-bold uppercase text-[#34A853]">Learning Outcomes</h3>
                  <p className="mt-1 text-xs text-white/75">{submission.learning_outcomes}</p>
                </div>
              )}

              {submission.challenges_faced && (
                <div>
                  <h3 className="text-xs font-bold uppercase text-[#FBBC05]">Challenges Faced</h3>
                  <p className="mt-1 text-xs text-white/75">{submission.challenges_faced}</p>
                </div>
              )}

              {/* External Links */}
              {links.length > 0 && (
                <div className="border-t border-white/10 pt-4">
                  <div className="mb-2 flex items-center gap-2 text-[11px] text-[#FBBC05]">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    External links are provided by the intern—verify safely before running any code.
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {links.map((l) => (
                      <a
                        key={l.label}
                        href={l.url!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-white hover:border-[#4285F4]"
                      >
                        {l.label} <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Signed Private Attachments */}
              {attachments.length > 0 && (
                <div className="border-t border-white/10 pt-4">
                  <h3 className="text-xs font-bold uppercase text-white/70">
                    Uploaded Attachments ({attachments.length})
                  </h3>
                  <ul className="mt-2 space-y-2 text-xs">
                    {attachments.map((a) => (
                      <li
                        key={a.id}
                        className="flex items-center justify-between border border-white/10 bg-[#0B0E14] px-3 py-2"
                      >
                        <span className="text-white/85">
                          {a.file_name} ({Math.ceil(a.file_size_bytes / 1024)} KB)
                        </span>
                        {a.signed_url && (
                          <a
                            href={a.signed_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-[#4285F4] hover:underline"
                          >
                            <Download className="h-3.5 w-3.5" /> Download
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </GeometricCard>

          {/* Version History */}
          <GeometricCard accentColor="#FBBC05" surface="dark" cut={16} interactive={false}>
            <div className="p-6">
              <h2 className="font-display text-base font-bold text-white">
                Submission Version History ({history.length})
              </h2>
              <div className="mt-3 space-y-3">
                {history.map((h) => (
                  <div key={h.id} className="border border-white/10 bg-white/[0.02] p-3 text-xs">
                    <div className="flex justify-between font-bold text-white">
                      <span>
                        Version {h.version_number} ({h.status.replace("_", " ")})
                      </span>
                      <span className="text-white/50">{formatDate(h.submitted_at)}</span>
                    </div>
                    {h.reviews.map((r) => (
                      <p key={r.id} className="mt-1.5 text-white/75">
                        <strong>{r.decision.toUpperCase()}</strong> ({r.total_score}/100): {r.feedback}
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </GeometricCard>
        </div>

        {/* Right Column: Rubric Scoring & Decision */}
        <GeometricCard accentColor="#34A853" surface="dark" cut={16} interactive={false}>
          <div className="space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-white">Evaluation Rubric</h2>
              <span className="font-mono text-lg font-extrabold text-[#34A853]">
                {totalScore} / 100
              </span>
            </div>
            <p className="text-[11px] text-white/55">Passing score: {passingScore}/100</p>

            <div className="space-y-3">
              {rubrics.map((r) => (
                <div key={r.criterion_key} className="border border-white/10 bg-white/[0.02] p-3">
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span>{r.criterion_label}</span>
                    <span>
                      <input
                        type="number"
                        min={0}
                        max={r.max_points}
                        value={scores[r.criterion_key] ?? 0}
                        onChange={(e) =>
                          setScores((prev) => ({
                            ...prev,
                            [r.criterion_key]: Math.max(
                              0,
                              Math.min(r.max_points, Number(e.target.value) || 0)
                            ),
                          }))
                        }
                        className="w-14 border border-white/20 bg-[#0B0E14] px-2 py-1 text-right font-mono text-xs text-white"
                      />{" "}
                      / {r.max_points}
                    </span>
                  </div>
                  {r.description && (
                    <p className="mt-1 text-[11px] text-white/50">{r.description}</p>
                  )}
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-white/70">
                Reviewer Feedback *
              </label>
              <textarea
                rows={4}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Provide clear strengths, required fixes, or rationale..."
                className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] p-3 text-xs text-white"
              />
            </div>

            {canOverride && totalScore < passingScore && (
              <div className="space-y-2 border border-[#FBBC05]/40 bg-[#FBBC05]/10 p-3 text-xs">
                <label className="inline-flex items-center gap-2 font-bold text-[#FBBC05]">
                  <input
                    type="checkbox"
                    checked={overrideGuard}
                    onChange={(e) => setOverrideGuard(e.target.checked)}
                  />
                  Override Passing Score Guard
                </label>
                {overrideGuard && (
                  <input
                    type="text"
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    placeholder="Documented override reason (min 10 chars)"
                    className="w-full border border-white/15 bg-[#0B0E14] px-2.5 py-1.5 text-xs text-white"
                  />
                )}
              </div>
            )}

            <div className="grid gap-2 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDecision("approved")}
                className="inline-flex w-full items-center justify-center gap-2 bg-[#34A853] px-4 py-2.5 text-xs font-bold uppercase text-white hover:bg-[#2B8A44] disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Approve Project
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDecision("revision_required")}
                className="inline-flex w-full items-center justify-center gap-2 bg-[#FBBC05] px-4 py-2.5 text-xs font-bold uppercase text-[#171717] hover:bg-[#E5AA04] disabled:opacity-60"
              >
                <RotateCcw className="h-4 w-4" /> Request Revision
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDecision("rejected")}
                className="inline-flex w-full items-center justify-center gap-2 bg-[#EA4335] px-4 py-2.5 text-xs font-bold uppercase text-white hover:bg-[#C53929] disabled:opacity-60"
              >
                <XCircle className="h-4 w-4" /> Reject Project
              </button>
            </div>
          </div>
        </GeometricCard>
      </div>
    </div>
  );
}
