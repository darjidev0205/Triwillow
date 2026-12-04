"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";

interface Campaign {
  id: string;
  name: string;
  program_title: string | null;
  program_type: "supervised_internship" | "project_training";
  batch_name: string | null;
  duration_days: number;
  fee_paise: number;
  payment_required: boolean;
  status: string;
  google_form_url: string | null;
  google_sheet_id: string | null;
}

export function AdminRecruitmentCampaignsClient() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [name, setName] = useState("");
  const [programTitle, setProgramTitle] = useState("");
  const [programType, setProgramType] = useState<"supervised_internship" | "project_training">(
    "supervised_internship"
  );
  const [batchName, setBatchName] = useState("Winter Cohort 2026");
  const [durationDays, setDurationDays] = useState(45);
  const [feeInr, setFeeInr] = useState(0);
  const [paymentRequired, setPaymentRequired] = useState(false);
  const [googleFormUrl, setGoogleFormUrl] = useState("");
  const [googleSheetId, setGoogleSheetId] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await fetch("/api/admin/recruitment");
    const data = await res.json();
    setCampaigns(data.campaigns || []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/recruitment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          program_title: programTitle || name,
          program_type: programType,
          batch_name: batchName,
          duration_days: durationDays,
          fee_paise: Math.round(feeInr * 100),
          payment_required: paymentRequired,
          google_form_url: googleFormUrl || null,
          google_sheet_id: googleSheetId || null,
          status: "active",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create campaign");
        return;
      }
      toast.success("Recruitment campaign created.");
      setName("");
      setProgramTitle("");
      await load();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white">
          Recruitment Campaigns
        </h1>
        <p className="mt-1 text-xs text-white/60">
          Configure external Google Forms cohorts, free or paid enrollment fees, and batches.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="border border-white/10 bg-[#14151C] p-5 space-y-4 text-xs"
      >
        <h2 className="font-display text-base font-bold text-white">Create New Campaign</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="space-y-1">
            <span className="text-white/60">Campaign Name</span>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Winter 2026 Engineering Cohort"
              className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-white/60">Program Title</span>
            <input
              value={programTitle}
              onChange={(e) => setProgramTitle(e.target.value)}
              placeholder="Triwiilow Internship Program"
              className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-white/60">Program Type</span>
            <select
              value={programType}
              onChange={(e) =>
                setProgramType(e.target.value as "supervised_internship" | "project_training")
              }
              className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            >
              <option value="supervised_internship">Supervised Internship</option>
              <option value="project_training">Project-Based Training</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-white/60">Batch Name</span>
            <input
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
              className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-white/60">Duration (Days)</span>
            <input
              type="number"
              value={durationDays}
              onChange={(e) => setDurationDays(Number(e.target.value))}
              className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-white/60">Program Fee (INR)</span>
            <input
              type="number"
              min={0}
              value={feeInr}
              onChange={(e) => setFeeInr(Number(e.target.value))}
              className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-white/60">Google Form URL (Optional)</span>
            <input
              value={googleFormUrl}
              onChange={(e) => setGoogleFormUrl(e.target.value)}
              placeholder="https://docs.google.com/forms/..."
              className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-white/60">Linked Google Sheet ID (Optional)</span>
            <input
              value={googleSheetId}
              onChange={(e) => setGoogleSheetId(e.target.value)}
              placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
              className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            />
          </label>
          <label className="flex items-center gap-2 pt-5 text-white/85">
            <input
              type="checkbox"
              checked={paymentRequired}
              onChange={(e) => setPaymentRequired(e.target.checked)}
            />
            Payment Required Before Provisioning
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 bg-[#4285F4] px-4 py-2 font-bold text-white"
        >
          <Plus className="h-3.5 w-3.5" />
          {saving ? "Saving..." : "Create Active Campaign"}
        </button>
      </form>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {campaigns.map((c) => (
          <div key={c.id} className="border border-white/10 bg-[#14151C] p-5 text-xs space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm font-bold text-white">{c.name}</span>
              <span className="bg-[#34A853]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#34A853]">
                {c.status}
              </span>
            </div>
            <div className="text-white/65">
              {c.program_type === "supervised_internship"
                ? "Supervised Internship"
                : "Project-Based Training"}{" "}
              · {c.duration_days} Days · {c.batch_name || "Cohort"}
            </div>
            <div className="font-semibold text-[#4285F4]">
              {c.payment_required && c.fee_paise > 0
                ? `Fee: ₹${(c.fee_paise / 100).toLocaleString("en-IN")}`
                : "Free / Fee-Waived Cohort"}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
