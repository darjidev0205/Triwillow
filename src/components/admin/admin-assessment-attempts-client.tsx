"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export function AdminAssessmentAttemptsClient() {
  const [attempts, setAttempts] = useState<Array<Record<string, unknown>>>([]);
  const [pendingReviews, setPendingReviews] = useState<Array<Record<string, unknown>>>([]);
  const [marksMap, setMarksMap] = useState<Record<string, number>>({});
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});

  async function load() {
    const res = await fetch("/api/admin/assessments/attempts");
    const data = await res.json();
    setAttempts(data.attempts || []);
    setPendingReviews(data.pendingReviews || []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function gradeReview(reviewId: string, maxMarks: number) {
    const awarded = marksMap[reviewId] ?? 0;
    const res = await fetch("/api/admin/assessments/attempts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        review_id: reviewId,
        awarded_marks: Math.min(maxMarks, Math.max(0, awarded)),
        reviewer_notes: notesMap[reviewId] || "",
      }),
    });
    if (res.ok) {
      toast.success("Subjective response graded.");
      void load();
    } else {
      toast.error("Failed to grade response.");
    }
  }

  return (
    <div className="space-y-6">
      <Link
        href="/admin/assessments"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Assessments
      </Link>

      <h1 className="font-display text-2xl font-extrabold text-white">
        Assessment Attempts &amp; Subjective Grading
      </h1>

      {pendingReviews.length > 0 && (
        <div className="border border-[#FBBC05]/30 bg-[#14151C] p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-[#FBBC05]">
            Pending Subjective / Practical Grading ({pendingReviews.length})
          </h2>
          {pendingReviews.map((rev) => {
            const q = rev.question as { prompt?: string; marks?: number } | null;
            const rid = String(rev.id);
            const maxM = Number(rev.max_marks || q?.marks || 10);
            return (
              <div key={rid} className="border border-white/10 bg-white/[0.02] p-4 text-xs space-y-3">
                <div className="font-semibold text-white">{q?.prompt}</div>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="number"
                    min={0}
                    max={maxM}
                    placeholder={`Marks (0–${maxM})`}
                    value={marksMap[rid] ?? ""}
                    onChange={(e) => setMarksMap((m) => ({ ...m, [rid]: Number(e.target.value) }))}
                    className="w-32 border border-white/15 bg-[#0C0D12] px-3 py-1.5 text-white"
                  />
                  <input
                    type="text"
                    placeholder="Reviewer notes..."
                    value={notesMap[rid] ?? ""}
                    onChange={(e) => setNotesMap((n) => ({ ...n, [rid]: e.target.value }))}
                    className="flex-1 min-w-[200px] border border-white/15 bg-[#0C0D12] px-3 py-1.5 text-white"
                  />
                  <button
                    type="button"
                    onClick={() => void gradeReview(rid, maxM)}
                    className="inline-flex items-center gap-1 bg-[#34A853] px-3 py-1.5 font-bold text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Submit Grade
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="overflow-x-auto border border-white/10 bg-[#14151C]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 bg-white/[0.03] text-[11px] uppercase text-white/55">
            <tr>
              <th className="px-3 py-3">Intern</th>
              <th className="px-3 py-3">Assessment</th>
              <th className="px-3 py-3">Attempt</th>
              <th className="px-3 py-3">Score</th>
              <th className="px-3 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {attempts.map((a) => {
              const intern = a.intern as { full_name?: string; intern_id?: string } | null;
              const assess = a.assessment as { title?: string } | null;
              const res = (Array.isArray(a.result) ? a.result[0] : a.result) as {
                percentage?: number;
                passed?: boolean;
              } | null;
              return (
                <tr key={String(a.id)}>
                  <td className="px-3 py-3">
                    <div className="font-semibold text-white">{intern?.full_name ?? "Intern"}</div>
                    <div className="font-mono text-[11px] text-white/50">{intern?.intern_id}</div>
                  </td>
                  <td className="px-3 py-3 text-white/85">{assess?.title ?? "Assessment"}</td>
                  <td className="px-3 py-3 text-white/70">#{String(a.attempt_number)}</td>
                  <td className="px-3 py-3">
                    {res ? (
                      <span className={res.passed ? "font-bold text-[#34A853]" : "text-[#EA4335]"}>
                        {res.percentage}% ({res.passed ? "Passed" : "Failed"})
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-3 py-3 capitalize text-white/70">
                    {String(a.status).replace(/_/g, " ")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
