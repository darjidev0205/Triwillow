"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Copy, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label } from "@/components/ui/input";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";
import { computeCampaignFeePaise } from "@/validators/campaign";

interface CampaignRow {
  id: string;
  campaign_name: string;
  campaign_token: string;
  program_type: string;
  duration_days: number;
  program_fee_paise: number;
  discount_type: string;
  discount_value: number;
  status: string;
  opens_at: string;
  closes_at: string;
  program?: { title: string } | null;
}

export function AdminCampaignsClient({
  campaigns,
  programs,
  domains,
  applyBaseUrl,
}: {
  campaigns: CampaignRow[];
  programs: { id: string; title: string }[];
  domains: { id: string; name: string }[];
  applyBaseUrl: string;
}) {
  const router = useRouter();
  const [showForm, setShowForm] = React.useState(false);
  const [name, setName] = React.useState("");
  const [programId, setProgramId] = React.useState(programs[0]?.id ?? "");
  const [selectedDomains, setSelectedDomains] = React.useState<string[]>(() =>
    domains.slice(0, 3).map((d) => d.id)
  );
  const [programType, setProgramType] = React.useState<"project_training" | "supervised_internship">("project_training");
  const [description, setDescription] = React.useState("");
  const [eligibility, setEligibility] = React.useState("Open to students and recent graduates with foundational coding or design skills.");
  const [durationDays, setDurationDays] = React.useState(30);
  const [feeInr, setFeeInr] = React.useState(0);
  const [startMode, setStartMode] = React.useState<"individual_activation" | "fixed_batch">("individual_activation");
  const [closesDays, setClosesDays] = React.useState(14);
  const [busy, setBusy] = React.useState(false);

  const createCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const closesAt = new Date(Date.now() + closesDays * 86400_000).toISOString();
      const res = await fetch("/api/admin/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaign_name: name,
          program_id: programId,
          available_domain_ids: selectedDomains,
          program_type: programType,
          description,
          eligibility_criteria: eligibility,
          duration_days: durationDays,
          program_fee_inr: feeInr,
          start_mode: startMode,
          closes_at: closesAt,
          status: "active",
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Could not create campaign.");
        return;
      }
      toast.success("Hiring campaign created!");
      setShowForm(false);
      setName("");
      setDescription("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (id: string, status: string) => {
    const res = await fetch("/api/admin/campaigns", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ campaign_id: id, status }),
    });
    if (res.ok) {
      toast.success(`Campaign status set to ${status}`);
      router.refresh();
    }
  };

  const copyLink = async (token: string) => {
    const base = applyBaseUrl.replace(/\/$/, "");
    const url = base.includes("apply.") ? `${base}/c/${token}` : `${window.location.origin}/apply/${token}`;
    await navigator.clipboard.writeText(url);
    toast.success("Campaign application URL copied!");
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant="primary" size="sm" onClick={() => setShowForm((s) => !s)}>
          <Plus className="h-4 w-4" /> {showForm ? "Close Form" : "New Hiring Campaign"}
        </Button>
      </div>

      {showForm && (
        <form onSubmit={createCampaign} className="space-y-4 rounded-2xl border border-[#4285F4]/30 bg-white p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Campaign Name *</Label>
              <Input required placeholder="Summer 2026 Engineering Cohort" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Base Program *</Label>
              <select value={programId} onChange={(e) => setProgramId(e.target.value)} className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Program Type</Label>
              <select value={programType} onChange={(e) => setProgramType(e.target.value as "project_training" | "supervised_internship")} className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
                <option value="project_training">Project-Based Training</option>
                <option value="supervised_internship">Supervised Internship</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Start Mode</Label>
              <select value={startMode} onChange={(e) => setStartMode(e.target.value as "individual_activation" | "fixed_batch")} className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm">
                <option value="individual_activation">Individual Activation Date</option>
                <option value="fixed_batch">Fixed Batch Start Date</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Duration (Days)</Label>
              <Input type="number" min={7} value={durationDays} onChange={(e) => setDurationDays(Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label>Program Fee (INR, 0 for free/waiver)</Label>
              <Input type="number" min={0} value={feeInr} onChange={(e) => setFeeInr(Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label>Open Window (Days from today)</Label>
              <Input type="number" min={1} value={closesDays} onChange={(e) => setClosesDays(Number(e.target.value))} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Allowed Domains</Label>
            <div className="flex flex-wrap gap-2">
              {domains.map((d) => {
                const checked = selectedDomains.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() =>
                      setSelectedDomains((prev) =>
                        checked ? prev.filter((x) => x !== d.id) : [...prev, d.id]
                      )
                    }
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      checked ? "border-[#4285F4] bg-[#4285F4]/10 text-[#1967d2]" : "border-[#E5E7EB] bg-[#F8F9FA]"
                    }`}
                  >
                    {d.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Program Description *</Label>
            <Textarea required value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Eligibility Criteria *</Label>
            <Input required value={eligibility} onChange={(e) => setEligibility(e.target.value)} />
          </div>
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? "Creating..." : "Create & Activate Campaign"}
          </Button>
        </form>
      )}

      {campaigns.length === 0 ? (
        <EmptyState title="No hiring campaigns yet" description="Create a private campaign link to distribute externally." />
      ) : (
        <div className="space-y-4">
          {campaigns.map((c) => {
            const fee = computeCampaignFeePaise(c);
            return (
              <div key={c.id} className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 lg:flex-row lg:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-[#171717]">{c.campaign_name}</h3>
                    <Badge variant={c.status === "active" ? "green" : "neutral"} className="capitalize">{c.status}</Badge>
                    <Badge variant="blue">{fee === 0 ? "Zero Fee" : `₹${(fee / 100).toLocaleString("en-IN")}`}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#666666]">
                    {c.program?.title} • {c.duration_days}d • Closes {formatDate(c.closes_at)}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#4285F4]">
                    /apply/{c.campaign_token}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => copyLink(c.campaign_token)}>
                    <Copy className="h-3.5 w-3.5" /> Copy Invite URL
                  </Button>
                  <select
                    value={c.status}
                    onChange={(e) => changeStatus(c.id, e.target.value)}
                    className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs font-semibold capitalize"
                  >
                    <option value="draft">Draft</option>
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                    <option value="closed">Closed</option>
                    <option value="expired">Expired</option>
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
