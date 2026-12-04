"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label } from "@/components/ui/input";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

interface RubricItem {
  id: string;
  criterion_key: string;
  criterion_label: string;
  max_points: number;
}

interface ReviewQueueItem {
  id: string;
  version_number: number;
  status: string;
  github_url: string | null;
  live_url: string | null;
  drive_url: string | null;
  video_url: string | null;
  description: string;
  submitted_at: string;
  student: { full_name: string; email: string } | null;
  project: { code: string; title: string } | null;
  passing_score: number;
  attachments: { id: string; file_name: string }[];
}

export function AdminReviewsClient({
  queue,
  rubrics,
  canOverride,
}: {
  queue: ReviewQueueItem[];
  rubrics: RubricItem[];
  canOverride: boolean;
}) {
  const router = useRouter();
  const [activeId, setActiveId] = React.useState<string | null>(queue[0]?.id ?? null);
  const [scores, setScores] = React.useState<Record<string, number>>(() =>
    Object.fromEntries(rubrics.map((r) => [r.criterion_key, Math.round(r.max_points * 0.8)]))
  );
  const [decision, setDecision] = React.useState<"approved" | "revision_required" | "rejected">("approved");
  const [feedback, setFeedback] = React.useState("");
  const [overrideGuard, setOverrideGuard] = React.useState(false);
  const [overrideReason, setOverrideReason] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const active = queue.find((q) => q.id === activeId) ?? null;
  const totalScore = rubrics.reduce((sum, r) => sum + (scores[r.criterion_key] ?? 0), 0);

  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submission_id: active.id,
          decision,
          feedback,
          rubric_scores: rubrics.map((r) => ({
            criterion_key: r.criterion_key,
            criterion_label: r.criterion_label,
            max_points: r.max_points,
            awarded_points: scores[r.criterion_key] ?? 0,
          })),
          override_passing_guard: overrideGuard,
          override_reason: overrideReason,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Could not submit review.");
        return;
      }
      toast.success(`Review saved! Updated student progress: ${d.progress?.progress_pct ?? 0}%`);
      setFeedback("");
      setOverrideGuard(false);
      setOverrideReason("");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  if (queue.length === 0) {
    return (
      <EmptyState
        icon={<ShieldCheck className="h-5 w-5" />}
        title="Review queue is empty"
        description="No pending submissions require evaluation right now."
      />
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-4">
        {queue.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveId(item.id)}
            className={`w-full rounded-2xl border p-4 text-left transition cursor-pointer ${
              item.id === activeId
                ? "border-[#EA4335] bg-white shadow-xs"
                : "border-[#E5E7EB] bg-white/70 hover:bg-white"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-[#4285F4]">
                {item.project?.code} • v{item.version_number}
              </span>
              <Badge variant="yellow" className="capitalize">
                {item.status.replace(/_/g, " ")}
              </Badge>
            </div>
            <p className="mt-1.5 text-sm font-bold text-[#171717]">{item.project?.title}</p>
            <p className="mt-0.5 text-xs text-[#666666]">
              {item.student?.full_name} • {formatDate(item.submitted_at)}
            </p>
          </button>
        ))}
      </div>

      {active && (
        <form
          onSubmit={handleReview}
          className="space-y-5 rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-8"
        >
          <div className="border-b border-[#E5E7EB] pb-4">
            <h2 className="font-display text-xl font-bold text-[#171717]">
              Evaluate: {active.project?.title} (v{active.version_number})
            </h2>
            <p className="text-xs text-[#666666]">
              Student: {active.student?.full_name} ({active.student?.email}) • Passing Score:{" "}
              {active.passing_score}/100
            </p>
            <p className="mt-3 text-sm text-[#374151]">{active.description}</p>
            <div className="mt-3 flex flex-wrap gap-3 text-xs">
              {active.github_url && (
                <a href={active.github_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#4285F4] hover:underline">
                  GitHub <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {active.live_url && (
                <a href={active.live_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#34A853] hover:underline">
                  Live Site <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {active.video_url && (
                <a href={active.video_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#EA4335] hover:underline">
                  Demo Video <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {active.attachments.map((att) => (
                <a
                  key={att.id}
                  href={`/api/student/submissions/${active.id}/attachments/${att.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#171717] underline"
                >
                  {att.file_name}
                </a>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#171717]">Rubric Scoring</h3>
              <span className="font-mono text-sm font-extrabold text-[#4285F4]">
                Total: {totalScore} / 100
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {rubrics.map((r) => (
                <div key={r.id} className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>{r.criterion_label}</span>
                    <span className="text-[#666666]">Max {r.max_points}</span>
                  </div>
                  <Input
                    type="number"
                    min={0}
                    max={r.max_points}
                    value={scores[r.criterion_key] ?? 0}
                    onChange={(e) =>
                      setScores((p) => ({
                        ...p,
                        [r.criterion_key]: Math.min(r.max_points, Math.max(0, Number(e.target.value))),
                      }))
                    }
                    className="mt-2 h-9"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Review Decision *</Label>
              <select
                value={decision}
                onChange={(e) => setDecision(e.target.value as "approved" | "revision_required" | "rejected")}
                className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
              >
                <option value="approved">Approve Project</option>
                <option value="revision_required">Request Revision</option>
                <option value="rejected">Reject Submission</option>
              </select>
            </div>

            {decision === "approved" && totalScore < active.passing_score && canOverride && (
              <div className="space-y-1.5 rounded-xl border border-[#FBBC05]/40 bg-[#FBBC05]/10 p-3">
                <label className="flex items-center gap-2 text-xs font-bold text-[#9a6700]">
                  <input
                    type="checkbox"
                    checked={overrideGuard}
                    onChange={(e) => setOverrideGuard(e.target.checked)}
                  />
                  Override Passing Score ({active.passing_score})
                </label>
                {overrideGuard && (
                  <Input
                    placeholder="Documented override reason (min 10 chars)"
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                  />
                )}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Mentor Feedback *</Label>
            <Textarea
              required
              minLength={10}
              placeholder="Provide detailed feedback on code quality, architecture, UX, and next steps..."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
            />
          </div>

          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? "Submitting Evaluation..." : "Submit Evaluation"}
          </Button>
        </form>
      )}
    </div>
  );
}
