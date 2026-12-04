"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";

interface RuleRow {
  id: string;
  domain_id: string;
  rule_name: string;
  total_available_projects: number;
  required_approved_projects: number;
  min_project_passing_score: number;
  min_overall_evaluation_score: number;
  min_duration_days: number;
  final_assessment_required: boolean;
  final_assessment_passing_score: number;
  max_assessment_attempts: number;
  retake_cooldown_hours: number;
  allow_early_assessment: boolean;
  final_admin_approval_required: boolean;
  auto_completion_enabled: boolean;
  grace_period_days: number;
  credential_type: "supervised_internship" | "project_training";
  domain?: { name: string };
}

export function AdminCompletionSettingsClient() {
  const [rules, setRules] = useState<RuleRow[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/completion-settings")
      .then((r) => r.json())
      .then((d) => {
        const list = (d.rules || []) as RuleRow[];
        setRules(list);
        if (list.length > 0) setSelectedId(list[0].id);
      });
  }, []);

  const current = rules.find((r) => r.id === selectedId) ?? null;

  function updateField<K extends keyof RuleRow>(key: K, val: RuleRow[K]) {
    if (!current) return;
    setRules((prev) => prev.map((r) => (r.id === current.id ? { ...r, [key]: val } : r)));
  }

  async function handleSave() {
    if (!current) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/completion-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(current),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save rule");
        return;
      }
      toast.success("Completion rule updated (existing intern snapshots preserved).");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white">
          Program Completion Rules
        </h1>
        <p className="mt-1 text-xs text-white/60">
          Configure domain completion criteria. Existing enrolled interns retain their enrollment-specific snapshot.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div className="border border-white/10 bg-[#14151C] p-3 space-y-1 max-h-[600px] overflow-y-auto">
          {rules.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedId(r.id)}
              className={`w-full px-3 py-2 text-left text-xs font-semibold ${
                r.id === selectedId
                  ? "bg-[#4285F4]/20 text-white border-l-2 border-[#4285F4]"
                  : "text-white/65 hover:bg-white/[0.03]"
              }`}
            >
              {r.domain?.name ?? r.rule_name}
            </button>
          ))}
        </div>

        {current && (
          <div className="border border-white/10 bg-[#14151C] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-white">
                {current.domain?.name ?? current.rule_name}
              </h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="inline-flex items-center gap-1.5 bg-[#34A853] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save Rule"}
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
              <label className="space-y-1">
                <span className="text-white/60">Total Available Projects</span>
                <input
                  type="number"
                  value={current.total_available_projects}
                  onChange={(e) =>
                    updateField("total_available_projects", Number(e.target.value))
                  }
                  className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-white/60">Required Approved Projects</span>
                <input
                  type="number"
                  value={current.required_approved_projects}
                  onChange={(e) =>
                    updateField("required_approved_projects", Number(e.target.value))
                  }
                  className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-white/60">Min Project Passing Score (%)</span>
                <input
                  type="number"
                  value={current.min_project_passing_score}
                  onChange={(e) =>
                    updateField("min_project_passing_score", Number(e.target.value))
                  }
                  className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-white/60">Min Overall Avg Score (%)</span>
                <input
                  type="number"
                  value={current.min_overall_evaluation_score}
                  onChange={(e) =>
                    updateField("min_overall_evaluation_score", Number(e.target.value))
                  }
                  className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-white/60">Minimum Duration (Days)</span>
                <input
                  type="number"
                  value={current.min_duration_days}
                  onChange={(e) => updateField("min_duration_days", Number(e.target.value))}
                  className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-white/60">Grace Period (Days)</span>
                <input
                  type="number"
                  value={current.grace_period_days}
                  onChange={(e) => updateField("grace_period_days", Number(e.target.value))}
                  className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-white/60">Assessment Passing Score (%)</span>
                <input
                  type="number"
                  value={current.final_assessment_passing_score}
                  onChange={(e) =>
                    updateField("final_assessment_passing_score", Number(e.target.value))
                  }
                  className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-white/60">Max Assessment Attempts</span>
                <input
                  type="number"
                  value={current.max_assessment_attempts}
                  onChange={(e) =>
                    updateField("max_assessment_attempts", Number(e.target.value))
                  }
                  className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-white/60">Credential Type</span>
                <select
                  value={current.credential_type}
                  onChange={(e) =>
                    updateField(
                      "credential_type",
                      e.target.value as "supervised_internship" | "project_training"
                    )
                  }
                  className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
                >
                  <option value="supervised_internship">Supervised Internship</option>
                  <option value="project_training">Project Training</option>
                </select>
              </label>
            </div>

            <div className="grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-2 text-xs">
              <label className="flex items-center gap-2 text-white/85">
                <input
                  type="checkbox"
                  checked={current.final_assessment_required}
                  onChange={(e) => updateField("final_assessment_required", e.target.checked)}
                />
                Final Assessment Required
              </label>
              <label className="flex items-center gap-2 text-white/85">
                <input
                  type="checkbox"
                  checked={current.allow_early_assessment}
                  onChange={(e) => updateField("allow_early_assessment", e.target.checked)}
                />
                Allow Early Assessment (Before Projects Complete)
              </label>
              <label className="flex items-center gap-2 text-white/85">
                <input
                  type="checkbox"
                  checked={current.final_admin_approval_required}
                  onChange={(e) =>
                    updateField("final_admin_approval_required", e.target.checked)
                  }
                />
                Final Administrator Approval Required
              </label>
              <label className="flex items-center gap-2 text-white/85">
                <input
                  type="checkbox"
                  checked={current.auto_completion_enabled}
                  onChange={(e) => updateField("auto_completion_enabled", e.target.checked)}
                />
                Automatic Completion Enabled (When Approval Not Required)
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
