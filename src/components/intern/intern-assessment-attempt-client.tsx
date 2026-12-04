"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, CheckCircle2, ChevronLeft, ChevronRight, Clock, Send } from "lucide-react";
import { toast } from "sonner";

interface QuestionItem {
  id: string;
  question_type: "mcq" | "multi_select" | "true_false" | "short_answer" | "practical";
  prompt: string;
  marks: number;
  options: Array<{ option_key: string; option_text: string }>;
}

interface ResponseState {
  selected_option_keys: string[];
  text_response: string;
  marked_for_review: boolean;
}

export function InternAssessmentAttemptClient({
  assessmentId,
  attemptId,
}: {
  assessmentId: string;
  attemptId: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("Final Assessment");
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [responses, setResponses] = useState<Record<string, ResponseState>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`/api/intern/assessments/attempts/${attemptId}`);
        const data = await res.json();
        if (!res.ok) {
          toast.error(data.error || "Failed to load attempt");
          router.replace(`/intern/assessment/${assessmentId}`);
          return;
        }
        if (data.attempt.status !== "in_progress") {
          router.replace(`/intern/assessment/results/${attemptId}`);
          return;
        }
        if (!active) return;
        setTitle(data.assessment?.title || "Final Assessment");
        setQuestions(data.questions || []);
        setRemainingSeconds(data.attempt.remaining_seconds || 0);
        const map: Record<string, ResponseState> = {};
        for (const r of data.responses || []) {
          map[r.question_id] = {
            selected_option_keys: Array.isArray(r.selected_option_keys)
              ? r.selected_option_keys
              : [],
            text_response: r.text_response || "",
            marked_for_review: Boolean(r.marked_for_review),
          };
        }
        setResponses(map);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [attemptId, assessmentId, router]);

  const handleSubmit = useCallback(async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/intern/assessments/attempts/${attemptId}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Submission failed");
        return;
      }
      toast.success("Assessment submitted!");
      router.replace(`/intern/assessment/results/${attemptId}`);
    } catch {
      toast.error("Network error submitting assessment.");
    } finally {
      setSubmitting(false);
    }
  }, [attemptId, router]);

  useEffect(() => {
    if (loading || remainingSeconds <= 0) return;
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          void handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, remainingSeconds, handleSubmit]);

  async function persistResponse(qId: string, nextState: ResponseState) {
    setResponses((prev) => ({ ...prev, [qId]: nextState }));
    setSaving(true);
    try {
      const res = await fetch(`/api/intern/assessments/attempts/${attemptId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question_id: qId,
          selected_option_keys: nextState.selected_option_keys,
          text_response: nextState.text_response,
          marked_for_review: nextState.marked_for_review,
        }),
      });
      if (res.status === 409) {
        router.replace(`/intern/assessment/results/${attemptId}`);
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="border border-white/10 bg-[#14151C] p-6 text-sm text-white/70">
        Loading assessment questions...
      </div>
    );
  }

  const currentQ = questions[currentIdx];
  if (!currentQ) {
    return (
      <div className="border border-white/10 bg-[#14151C] p-6 text-sm text-white/70">
        No questions found for this attempt.
      </div>
    );
  }

  const state: ResponseState = responses[currentQ.id] ?? {
    selected_option_keys: [],
    text_response: "",
    marked_for_review: false,
  };

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const answeredCount = questions.filter((q) => {
    const r = responses[q.id];
    return r && (r.selected_option_keys.length > 0 || r.text_response.trim().length > 0);
  }).length;

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-white/10 bg-[#14151C] p-4">
        <div>
          <h1 className="font-display text-lg font-bold text-white">{title}</h1>
          <p className="text-xs text-white/60">
            Question {currentIdx + 1} of {questions.length} · Answered {answeredCount}/
            {questions.length} {saving ? "· Saving..." : "· Saved"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div
            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs font-bold ${
              remainingSeconds < 120
                ? "border-[#EA4335]/50 bg-[#EA4335]/15 text-[#FCA5A5]"
                : "border-[#4285F4]/40 bg-[#4285F4]/10 text-[#93C5FD]"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
          </div>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 bg-[#34A853] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#2A8A43]"
          >
            <Send className="h-3.5 w-3.5" />
            Submit
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
        {/* Question Card */}
        <div className="border border-white/10 bg-[#14151C] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 text-xs text-white/55">
            <span className="uppercase tracking-wider">
              {currentQ.question_type.replace(/_/g, " ")} · {currentQ.marks} Marks
            </span>
            <button
              type="button"
              onClick={() =>
                void persistResponse(currentQ.id, {
                  ...state,
                  marked_for_review: !state.marked_for_review,
                })
              }
              className={`inline-flex items-center gap-1 border px-2.5 py-1 text-[11px] font-semibold ${
                state.marked_for_review
                  ? "border-[#FBBC05]/60 bg-[#FBBC05]/15 text-[#FBBC05]"
                  : "border-white/15 text-white/60 hover:text-white"
              }`}
            >
              <Bookmark className="h-3 w-3" />
              {state.marked_for_review ? "Marked for Review" : "Mark for Review"}
            </button>
          </div>

          <h2 className="mt-4 text-base font-semibold leading-relaxed text-white">
            {currentQ.prompt}
          </h2>

          <div className="mt-5 space-y-2.5">
            {currentQ.question_type === "short_answer" || currentQ.question_type === "practical" ? (
              <textarea
                rows={6}
                value={state.text_response}
                onChange={(e) =>
                  setResponses((prev) => ({
                    ...prev,
                    [currentQ.id]: { ...state, text_response: e.target.value },
                  }))
                }
                onBlur={() => void persistResponse(currentQ.id, state)}
                placeholder="Write your detailed answer or practical explanation here..."
                className="w-full border border-white/15 bg-[#0C0D12] p-3 text-sm text-white outline-none focus:border-[#4285F4]"
              />
            ) : (
              currentQ.options.map((opt) => {
                const selected = state.selected_option_keys.includes(opt.option_key);
                const isMulti = currentQ.question_type === "multi_select";

                return (
                  <button
                    key={opt.option_key}
                    type="button"
                    onClick={() => {
                      const nextKeys = isMulti
                        ? selected
                          ? state.selected_option_keys.filter((k) => k !== opt.option_key)
                          : [...state.selected_option_keys, opt.option_key]
                        : [opt.option_key];
                      void persistResponse(currentQ.id, {
                        ...state,
                        selected_option_keys: nextKeys,
                      });
                    }}
                    className={`flex w-full items-center gap-3 border px-4 py-3 text-left text-sm transition ${
                      selected
                        ? "border-[#4285F4] bg-[#4285F4]/15 text-white"
                        : "border-white/10 bg-white/[0.02] text-white/80 hover:border-white/25"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center border text-xs font-bold ${
                        selected
                          ? "border-[#4285F4] bg-[#4285F4] text-white"
                          : "border-white/20 text-white/60"
                      }`}
                    >
                      {opt.option_key}
                    </span>
                    <span>{opt.option_text}</span>
                  </button>
                );
              })
            )}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 border border-white/15 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>
            {currentIdx < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                className="inline-flex items-center gap-1 bg-[#4285F4] px-4 py-2 text-xs font-bold text-white"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="inline-flex items-center gap-1 bg-[#34A853] px-4 py-2 text-xs font-bold text-white"
              >
                <CheckCircle2 className="h-4 w-4" />
                Review &amp; Submit
              </button>
            )}
          </div>
        </div>

        {/* Question Navigator */}
        <div className="border border-white/10 bg-[#14151C] p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-white/65">
            Question Navigator
          </div>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const r = responses[q.id];
              const answered =
                r && (r.selected_option_keys.length > 0 || r.text_response.trim().length > 0);
              const flagged = r?.marked_for_review;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-9 border text-xs font-bold ${
                    idx === currentIdx
                      ? "border-[#4285F4] bg-[#4285F4] text-white"
                      : flagged
                      ? "border-[#FBBC05] bg-[#FBBC05]/15 text-[#FBBC05]"
                      : answered
                      ? "border-[#34A853]/50 bg-[#34A853]/15 text-[#34A853]"
                      : "border-white/15 bg-white/[0.02] text-white/60"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md border border-white/15 bg-[#14151C] p-6">
            <h3 className="font-display text-lg font-bold text-white">
              Submit Final Assessment?
            </h3>
            <p className="mt-2 text-xs text-white/70">
              You have answered {answeredCount} of {questions.length} questions. Once submitted,
              this attempt cannot be reopened.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="border border-white/15 px-4 py-2 text-xs font-semibold text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmit()}
                className="bg-[#34A853] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Confirm Final Submit"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
