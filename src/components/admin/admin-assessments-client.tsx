"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Plus, ClipboardCheck } from "lucide-react";
import { toast } from "sonner";

interface AssessmentRow {
  id: string;
  title: string;
  status: string;
  passing_percentage: number;
  time_limit_minutes: number;
  actual_question_count: number;
  domain?: { name: string };
}

export function AdminAssessmentsClient() {
  const [assessments, setAssessments] = useState<AssessmentRow[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/assessments");
    const data = await res.json();
    setAssessments(data.assessments || []);
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function duplicateAssessment(id: string) {
    const res = await fetch("/api/admin/assessments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ duplicate_from_id: id }),
    });
    if (res.ok) {
      toast.success("Assessment duplicated as draft.");
      void load();
    } else {
      toast.error("Failed to duplicate assessment.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">
            Domain Assessments &amp; Question Banks
          </h1>
          <p className="mt-1 text-xs text-white/60">
            Create, version, publish, and duplicate domain-specific final assessments.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/assessments/attempts"
            className="inline-flex items-center gap-1.5 border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white hover:border-[#4285F4]"
          >
            <ClipboardCheck className="h-3.5 w-3.5 text-[#FBBC05]" />
            Attempts &amp; Grading
          </Link>
          <Link
            href="/admin/assessments/new"
            className="inline-flex items-center gap-1.5 bg-[#4285F4] px-4 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            New Assessment
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <div className="text-xs text-white/50">Loading assessments...</div>
        ) : (
          assessments.map((a) => (
            <div key={a.id} className="border border-white/10 bg-[#14151C] p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold text-[#4285F4]">
                    {a.domain?.name ?? "Domain"}
                  </div>
                  <h2 className="mt-0.5 font-display text-sm font-bold text-white">{a.title}</h2>
                </div>
                <span
                  className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                    a.status === "published"
                      ? "bg-[#34A853]/15 text-[#34A853]"
                      : a.status === "archived"
                      ? "bg-white/10 text-white/45"
                      : "bg-[#FBBC05]/15 text-[#FBBC05]"
                  }`}
                >
                  {a.status}
                </span>
              </div>

              <div className="flex flex-wrap gap-3 text-[11px] text-white/60">
                <span>{a.actual_question_count} Questions</span>
                <span>{a.time_limit_minutes} Min</span>
                <span>Pass: {a.passing_percentage}%</span>
              </div>

              <div className="flex items-center justify-between border-t border-white/10 pt-3">
                <Link
                  href={`/admin/assessments/${a.id}`}
                  className="text-xs font-bold text-[#4285F4] hover:underline"
                >
                  Open Builder →
                </Link>
                <button
                  type="button"
                  onClick={() => void duplicateAssessment(a.id)}
                  className="inline-flex items-center gap-1 text-[11px] text-white/60 hover:text-white"
                >
                  <Copy className="h-3 w-3" />
                  Duplicate
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
