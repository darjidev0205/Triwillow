"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export function AdminAssessmentBuilderClient({ assessmentId }: { assessmentId: string }) {
  const [assessment, setAssessment] = useState<Record<string, unknown> | null>(null);
  const [questions, setQuestions] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);

  const [qType, setQType] = useState("mcq");
  const [prompt, setPrompt] = useState("");
  const [marks, setMarks] = useState(20);
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correctKeys, setCorrectKeys] = useState("A");
  const [explanation, setExplanation] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/admin/assessments/${assessmentId}`);
    const data = await res.json();
    setAssessment(data.assessment || null);
    setQuestions(data.questions || []);
    setLoading(false);
  }, [assessmentId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function updateStatus(status: "draft" | "published" | "archived") {
    const res = await fetch(`/api/admin/assessments/${assessmentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast.success(`Assessment marked as ${status}.`);
      void load();
    } else {
      toast.error("Failed to update status.");
    }
  }

  async function addQuestion(e: React.FormEvent) {
    e.preventDefault();
    const options =
      qType === "true_false"
        ? [
            { option_key: "TRUE", option_text: "True" },
            { option_key: "FALSE", option_text: "False" },
          ]
        : qType === "mcq" || qType === "multi_select"
        ? [
            { option_key: "A", option_text: optA },
            { option_key: "B", option_text: optB },
            { option_key: "C", option_text: optC },
            { option_key: "D", option_text: optD },
          ].filter((o) => o.option_text.trim())
        : [];

    const res = await fetch(`/api/admin/assessments/${assessmentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_question",
        question: {
          question_type: qType,
          prompt,
          marks,
          options,
          correct_option_keys: correctKeys
            .split(",")
            .map((k) => k.trim().toUpperCase())
            .filter(Boolean),
          explanation,
        },
      }),
    });

    if (res.ok) {
      toast.success("Question added to bank.");
      setPrompt("");
      setOptA("");
      setOptB("");
      setOptC("");
      setOptD("");
      setExplanation("");
      void load();
    } else {
      toast.error("Failed to add question.");
    }
  }

  async function deleteQuestion(questionId: string) {
    const res = await fetch(`/api/admin/assessments/${assessmentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_question", question_id: questionId }),
    });
    if (res.ok) {
      toast.success("Question removed.");
      void load();
    }
  }

  if (loading || !assessment) {
    return (
      <div className="border border-white/10 bg-[#14151C] p-6 text-xs text-white/60">
        Loading assessment builder...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/assessments"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Assessments
        </Link>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void updateStatus("draft")}
            className="border border-white/15 px-3 py-1.5 text-xs font-semibold text-white"
          >
            Save Draft
          </button>
          <button
            type="button"
            onClick={() => void updateStatus("published")}
            className="bg-[#34A853] px-4 py-1.5 text-xs font-bold text-white"
          >
            Publish Assessment
          </button>
          <button
            type="button"
            onClick={() => void updateStatus("archived")}
            className="border border-[#EA4335]/40 px-3 py-1.5 text-xs font-semibold text-[#FCA5A5]"
          >
            Archive
          </button>
        </div>
      </div>

      <div className="border border-white/10 bg-[#14151C] p-5">
        <div className="text-xs font-semibold text-[#4285F4]">
          {((assessment.domain as { name?: string } | null)?.name) ?? "Domain"} · Status:{" "}
          <span className="uppercase">{String(assessment.status)}</span>
        </div>
        <h1 className="mt-1 font-display text-xl font-extrabold text-white">
          {String(assessment.title)}
        </h1>
        <p className="mt-1 text-xs text-white/60">{String(assessment.description || "")}</p>
      </div>

      {/* Add Question Form */}
      <form
        onSubmit={addQuestion}
        className="border border-white/10 bg-[#14151C] p-5 space-y-4 text-xs"
      >
        <h2 className="font-display text-base font-bold text-white">Add Question to Bank</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1">
            <span className="text-white/60">Question Type</span>
            <select
              value={qType}
              onChange={(e) => setQType(e.target.value)}
              className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            >
              <option value="mcq">Multiple Choice (MCQ)</option>
              <option value="multi_select">Multi-Select</option>
              <option value="true_false">True / False</option>
              <option value="short_answer">Short Answer (Manual Review)</option>
              <option value="practical">Practical Assessment (Manual Review)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-white/60">Marks</span>
            <input
              type="number"
              value={marks}
              onChange={(e) => setMarks(Number(e.target.value))}
              className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            />
          </label>
          {(qType === "mcq" || qType === "multi_select" || qType === "true_false") && (
            <label className="space-y-1">
              <span className="text-white/60">Correct Key(s) (e.g. A or A,C or TRUE)</span>
              <input
                value={correctKeys}
                onChange={(e) => setCorrectKeys(e.target.value)}
                className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
              />
            </label>
          )}
        </div>

        <label className="block space-y-1">
          <span className="text-white/60">Question Prompt</span>
          <textarea
            required
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
          />
        </label>

        {(qType === "mcq" || qType === "multi_select") && (
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              value={optA}
              onChange={(e) => setOptA(e.target.value)}
              placeholder="Option A"
              className="border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            />
            <input
              value={optB}
              onChange={(e) => setOptB(e.target.value)}
              placeholder="Option B"
              className="border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            />
            <input
              value={optC}
              onChange={(e) => setOptC(e.target.value)}
              placeholder="Option C"
              className="border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            />
            <input
              value={optD}
              onChange={(e) => setOptD(e.target.value)}
              placeholder="Option D"
              className="border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            />
          </div>
        )}

        <label className="block space-y-1">
          <span className="text-white/60">Explanation (shown if released)</span>
          <input
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
          />
        </label>

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 bg-[#4285F4] px-4 py-2 font-bold text-white"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Question
        </button>
      </form>

      {/* Question Bank List */}
      <div className="border border-white/10 bg-[#14151C] p-5 space-y-3">
        <h2 className="font-display text-base font-bold text-white">
          Question Bank ({questions.length})
        </h2>
        {questions.map((q, idx) => (
          <div
            key={String(q.id)}
            className="flex items-start justify-between gap-3 border border-white/10 bg-white/[0.02] p-4 text-xs"
          >
            <div>
              <div className="text-[11px] font-semibold uppercase text-[#4285F4]">
                Q{idx + 1} · {String(q.question_type).replace(/_/g, " ")} · {String(q.marks)} marks
              </div>
              <div className="mt-1 font-semibold text-white">{String(q.prompt)}</div>
            </div>
            <button
              type="button"
              onClick={() => void deleteQuestion(String(q.id))}
              className="text-white/45 hover:text-[#EA4335]"
              title="Delete question"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
