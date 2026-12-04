"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

export function AdminNewAssessmentClient({
  domains,
}: {
  domains: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [domainId, setDomainId] = useState(domains[0]?.id ?? "");
  const [description, setDescription] = useState("");
  const [passingPct, setPassingPct] = useState(70);
  const [timeLimit, setTimeLimit] = useState(45);
  const [questionCount, setQuestionCount] = useState(10);
  const [saving, setSaving] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          domain_id: domainId,
          description,
          passing_percentage: passingPct,
          time_limit_minutes: timeLimit,
          question_count: questionCount,
          status: "draft",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create assessment");
        return;
      }
      toast.success("Assessment draft created.");
      router.push(`/admin/assessments/${data.assessment.id}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <Link
        href="/admin/assessments"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Assessments
      </Link>

      <form
        onSubmit={handleCreate}
        className="border border-white/10 bg-[#14151C] p-6 space-y-4 text-xs"
      >
        <h1 className="font-display text-xl font-extrabold text-white">
          Create New Final Assessment
        </h1>

        <label className="block space-y-1">
          <span className="text-white/60">Assessment Title</span>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Full Stack Web Development — Final Assessment"
            className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-white/60">Associated Domain</span>
          <select
            value={domainId}
            onChange={(e) => setDomainId(e.target.value)}
            className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
          >
            {domains.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="text-white/60">Description</span>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1">
            <span className="text-white/60">Passing %</span>
            <input
              type="number"
              value={passingPct}
              onChange={(e) => setPassingPct(Number(e.target.value))}
              className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-white/60">Time Limit (Min)</span>
            <input
              type="number"
              value={timeLimit}
              onChange={(e) => setTimeLimit(Number(e.target.value))}
              className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-white/60">Questions per Attempt</span>
            <input
              type="number"
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="bg-[#4285F4] px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
        >
          {saving ? "Creating..." : "Create Draft & Open Builder"}
        </button>
      </form>
    </div>
  );
}
