"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Layers, CheckCircle2, XCircle, Pencil } from "lucide-react";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";

export interface AdminDomainItem {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string;
  icon_name: string;
  accent_color: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  default_duration_days: number;
  required_projects_count: number;
  is_active: boolean;
  is_published: boolean;
  display_order: number;
  intern_count: number;
}

export function DomainsManagerClient({ domains }: { domains: AdminDomainItem[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [editing, setEditing] = React.useState<AdminDomainItem | null>(null);
  const [creating, setCreating] = React.useState(false);

  const [formName, setFormName] = React.useState("");
  const [formTagline, setFormTagline] = React.useState("");
  const [formDesc, setFormDesc] = React.useState("");
  const [formColor, setFormColor] = React.useState("#4285F4");
  const [formDuration, setFormDuration] = React.useState("30");
  const [formProjects, setFormProjects] = React.useState("5");
  const [formDifficulty, setFormDifficulty] = React.useState<"beginner" | "intermediate" | "advanced">("intermediate");

  const openEdit = (d: AdminDomainItem) => {
    setCreating(false);
    setEditing(d);
    setFormName(d.name);
    setFormTagline(d.tagline ?? "");
    setFormDesc(d.description);
    setFormColor(d.accent_color);
    setFormDuration(String(d.default_duration_days));
    setFormProjects(String(d.required_projects_count));
    setFormDifficulty(d.difficulty);
  };

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setFormName("");
    setFormTagline("");
    setFormDesc("");
    setFormColor("#4285F4");
    setFormDuration("30");
    setFormProjects("5");
    setFormDifficulty("intermediate");
  };

  const toggleActive = async (d: AdminDomainItem) => {
    setBusyId(d.id);
    try {
      const res = await fetch("/api/admin/domains", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: d.id, is_active: !d.is_active }),
      });
      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error || "Could not update domain status.");
        return;
      }
      toast.success(`${d.name} marked ${!d.is_active ? "active" : "inactive"}.`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const saveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId("modal");
    try {
      const payload = {
        ...(editing ? { id: editing.id } : {}),
        name: formName,
        tagline: formTagline,
        description: formDesc,
        accent_color: formColor,
        default_duration_days: Number(formDuration) || 30,
        required_projects_count: Number(formProjects) || 5,
        difficulty: formDifficulty,
      };
      const res = await fetch("/api/admin/domains", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save domain.");
        return;
      }
      toast.success(editing ? "Domain updated." : "New domain created.");
      setEditing(null);
      setCreating(false);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 border border-[#4285F4]/35 bg-[#4285F4]/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#60A5FA]">
            <Layers className="h-3.5 w-3.5" /> Internship Track Catalog ({domains.length})
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-white">
            Internship Domains Management
          </h1>
          <p className="mt-1 text-sm text-white/60">
            Configure tracks, default duration presets, brand colors, active availability, and future Phase 2 project rules.
          </p>
        </div>

        <TriwiilowButton type="button" variant="primary" size="compact" onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add Domain
        </TriwiilowButton>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {domains.map((dom) => (
          <GeometricCard key={dom.id} accentColor={dom.accent_color} surface="dark" cut={16}>
            <div className="flex h-full flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ backgroundColor: dom.accent_color }}
                    />
                    <h2 className="font-display text-base font-bold text-white">{dom.name}</h2>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === dom.id}
                    onClick={() => toggleActive(dom)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      dom.is_active !== false
                        ? "bg-[#34A853]/15 text-[#34A853]"
                        : "bg-white/10 text-white/45"
                    }`}
                  >
                    {dom.is_active !== false ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" /> Active
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3 w-3" /> Inactive
                      </>
                    )}
                  </button>
                </div>

                {dom.tagline && <p className="mt-2 text-xs text-white/60">{dom.tagline}</p>}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-white/65">
                <div className="space-x-3">
                  <span>{dom.default_duration_days}d default</span>
                  <span>•</span>
                  <span>{dom.required_projects_count} Phase 2 projects</span>
                  <span>•</span>
                  <strong className="text-white">{dom.intern_count} interns</strong>
                </div>
                <button
                  type="button"
                  onClick={() => openEdit(dom)}
                  className="inline-flex items-center gap-1 text-[#60A5FA] hover:underline"
                >
                  <Pencil className="h-3 w-3" /> Edit
                </button>
              </div>
            </div>
          </GeometricCard>
        ))}
      </div>

      {(editing || creating) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={saveModal}
            className="w-full max-w-lg space-y-4 border border-white/15 bg-[#11151D] p-6"
          >
            <h3 className="font-display text-lg font-bold text-white">
              {editing ? `Edit Domain: ${editing.name}` : "Add Internship Domain"}
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-white/70">Domain Name *</label>
                <input
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="h-10 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-white/70">Tagline</label>
                <input
                  value={formTagline}
                  onChange={(e) => setFormTagline(e.target.value)}
                  className="h-10 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-white/70">Description *</label>
                <textarea
                  required
                  rows={3}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="w-full border border-white/15 bg-[#0B0E14] p-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-white/70">
                  Default Duration (Days)
                </label>
                <input
                  type="number"
                  min={7}
                  max={365}
                  value={formDuration}
                  onChange={(e) => setFormDuration(e.target.value)}
                  className="h-9 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-white/70">
                  Future Required Projects
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={formProjects}
                  onChange={(e) => setFormProjects(e.target.value)}
                  className="h-9 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-white/70">Difficulty</label>
                <select
                  value={formDifficulty}
                  onChange={(e) =>
                    setFormDifficulty(e.target.value as "beginner" | "intermediate" | "advanced")
                  }
                  className="h-9 w-full border border-white/15 bg-[#0B0E14] px-3 text-xs text-white"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-white/70">Accent Color</label>
                <select
                  value={formColor}
                  onChange={(e) => setFormColor(e.target.value)}
                  className="h-9 w-full border border-white/15 bg-[#0B0E14] px-3 text-xs text-white"
                >
                  <option value="#4285F4">Triwiilow Blue (#4285F4)</option>
                  <option value="#EA4335">Triwiilow Red (#EA4335)</option>
                  <option value="#34A853">Triwiilow Green (#34A853)</option>
                  <option value="#FBBC05">Triwiilow Yellow (#FBBC05)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setCreating(false);
                }}
                className="h-9 border border-white/15 px-4 text-xs text-white/75 hover:text-white"
              >
                Cancel
              </button>
              <TriwiilowButton
                type="submit"
                variant="primary"
                size="compact"
                disabled={busyId === "modal"}
              >
                {busyId === "modal" ? "Saving..." : "Save Domain"}
              </TriwiilowButton>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
