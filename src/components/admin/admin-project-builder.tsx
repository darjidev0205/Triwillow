"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Eye, Plus, Save, Trash2, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { GeometricCard } from "@/components/ui/geometric-primitives";

export interface BuilderDomainOption {
  id: string;
  name: string;
  slug: string;
}

export interface ProjectBuilderInitialData {
  id?: string;
  domain_id: string;
  code: string;
  title: string;
  short_description: string;
  overview: string;
  problem_statement: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimated_hours: number;
  tech_stack: string[];
  learning_objectives: string[];
  required_features: string[];
  advanced_challenges: string[];
  expected_deliverables: string[];
  is_mandatory_default: boolean;
  is_featured: boolean;
  is_recommended: boolean;
  is_published: boolean;
  milestones: Array<{
    title: string;
    description: string;
    phase_label: string;
    estimated_hours: number;
  }>;
  resources: Array<{
    title: string;
    url: string;
    category: string;
    description: string;
  }>;
  rubrics: Array<{
    criterion: string;
    description: string;
    max_points: number;
    weight_percentage: number;
  }>;
}

export function AdminProjectBuilder({
  domains,
  initial,
}: {
  domains: BuilderDomainOption[];
  initial: ProjectBuilderInitialData;
}) {
  const router = useRouter();
  const [form, setForm] = React.useState<ProjectBuilderInitialData>(initial);
  const [techInput, setTechInput] = React.useState(initial.tech_stack.join(", "));
  const [previewMode, setPreviewMode] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const isEdit = Boolean(initial.id);

  const handleSave = async (publish: boolean) => {
    if (!form.code.trim() || !form.title.trim() || !form.overview.trim()) {
      toast.error("Project code, title, and overview are required.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        tech_stack: techInput
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        is_published: publish,
      };

      const url = isEdit ? `/api/admin/projects/${initial.id}` : "/api/admin/projects";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save project.");
        return;
      }

      toast.success(publish ? "Project published." : "Draft saved.");
      router.push(`/admin/projects/${data.project.id}`);
      router.refresh();
    } catch {
      toast.error("Network error saving project.");
    } finally {
      setSaving(false);
    }
  };

  if (previewMode) {
    const domName = domains.find((d) => d.id === form.domain_id)?.name ?? "Domain";
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-white">Intern Preview Mode</h2>
          <button
            type="button"
            onClick={() => setPreviewMode(false)}
            className="border border-white/20 bg-white/5 px-4 py-2 text-xs font-bold text-white"
          >
            Back to Editor
          </button>
        </div>

        <GeometricCard accentColor="#4285F4" surface="dark" cut={18} interactive={false}>
          <div className="space-y-4 p-6">
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="font-mono font-bold text-white/80">{form.code || "CODE"}</span>
              <span className="bg-[#4285F4]/20 px-2 py-0.5 font-bold text-[#4285F4]">{domName}</span>
              <span className="bg-white/10 px-2 py-0.5 uppercase text-white/80">{form.difficulty}</span>
              <span className="text-white/60">~{form.estimated_hours}h</span>
            </div>
            <h1 className="font-display text-2xl font-extrabold text-white">{form.title || "Untitled Project"}</h1>
            <p className="text-sm text-white/75">{form.overview}</p>
            <div>
              <h3 className="text-xs font-bold uppercase text-[#FBBC05]">Problem Statement</h3>
              <p className="mt-1 text-sm text-white/75">{form.problem_statement}</p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase text-[#34A853]">
                Milestones ({form.milestones.length})
              </h3>
              <ul className="mt-2 space-y-1 text-xs text-white/80">
                {form.milestones.map((m, i) => (
                  <li key={i}>
                    {i + 1}. {m.title} ({m.phase_label} · ~{m.estimated_hours}h)
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </GeometricCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">
            {isEdit ? `Edit Project: ${form.code}` : "Create New Project"}
          </h1>
          <p className="mt-1 text-sm text-white/65">
            Multi-section curriculum builder with milestones, requirements, resources, and rubrics.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPreviewMode(true)}
            className="inline-flex items-center gap-2 border border-white/20 bg-white/5 px-4 py-2 text-xs font-bold text-white hover:bg-white/10"
          >
            <Eye className="h-4 w-4" /> Preview
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="inline-flex items-center gap-2 border border-[#FBBC05]/40 bg-[#FBBC05]/15 px-4 py-2 text-xs font-bold text-[#FBBC05] hover:bg-[#FBBC05]/25"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="clip-diagonal-cut-sm inline-flex items-center gap-2 bg-[#34A853] px-5 py-2 text-xs font-bold uppercase text-white hover:bg-[#2B8A44]"
          >
            <Send className="h-4 w-4" /> Publish Project
          </button>
        </div>
      </div>

      {/* Section 1-3: Basic Info, Domain & Overview */}
      <GeometricCard accentColor="#4285F4" surface="dark" cut={16} interactive={false}>
        <div className="grid gap-4 p-6 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase text-white/70">Domain</label>
            <select
              value={form.domain_id}
              onChange={(e) => setForm({ ...form, domain_id: e.target.value })}
              className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] px-3 py-2 text-sm text-white"
            >
              {domains.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-white/70">Project Code</label>
            <input
              type="text"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              placeholder="e.g. FSW-16"
              className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase text-white/70">Project Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-white/70">Difficulty</label>
            <select
              value={form.difficulty}
              onChange={(e) =>
                setForm({
                  ...form,
                  difficulty: e.target.value as "beginner" | "intermediate" | "advanced",
                })
              }
              className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] px-3 py-2 text-sm text-white"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-white/70">Estimated Hours</label>
            <input
              type="number"
              min={1}
              value={form.estimated_hours}
              onChange={(e) => setForm({ ...form, estimated_hours: Number(e.target.value) || 12 })}
              className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase text-white/70">
              Technologies (comma-separated)
            </label>
            <input
              type="text"
              value={techInput}
              onChange={(e) => setTechInput(e.target.value)}
              placeholder="Next.js, TypeScript, PostgreSQL"
              className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase text-white/70">Overview</label>
            <textarea
              rows={3}
              value={form.overview}
              onChange={(e) => setForm({ ...form, overview: e.target.value })}
              className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] p-3 text-sm text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase text-white/70">Problem Statement</label>
            <textarea
              rows={3}
              value={form.problem_statement}
              onChange={(e) => setForm({ ...form, problem_statement: e.target.value })}
              className="mt-1.5 w-full border border-white/15 bg-[#0B0E14] p-3 text-sm text-white"
            />
          </div>

          <div className="flex flex-wrap gap-6 sm:col-span-2">
            <label className="inline-flex items-center gap-2 text-xs text-white/80">
              <input
                type="checkbox"
                checked={form.is_mandatory_default}
                onChange={(e) => setForm({ ...form, is_mandatory_default: e.target.checked })}
              />
              Mandatory Project
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-white/80">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
              />
              Featured in Library
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-white/80">
              <input
                type="checkbox"
                checked={form.is_recommended}
                onChange={(e) => setForm({ ...form, is_recommended: e.target.checked })}
              />
              Recommended
            </label>
          </div>
        </div>
      </GeometricCard>

      {/* Dynamic Milestones */}
      <GeometricCard accentColor="#34A853" surface="dark" cut={16} interactive={false}>
        <div className="space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white">
              Milestones ({form.milestones.length})
            </h2>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  milestones: [
                    ...form.milestones,
                    { title: "", description: "", phase_label: "Development", estimated_hours: 2 },
                  ],
                })
              }
              className="inline-flex items-center gap-1 bg-[#34A853]/20 px-3 py-1.5 text-xs font-bold text-[#34A853]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Milestone
            </button>
          </div>

          {form.milestones.map((m, idx) => (
            <div key={idx} className="grid gap-2 border border-white/10 bg-white/[0.02] p-3 sm:grid-cols-12">
              <input
                type="text"
                placeholder="Milestone title"
                value={m.title}
                onChange={(e) => {
                  const next = [...form.milestones];
                  next[idx] = { ...m, title: e.target.value };
                  setForm({ ...form, milestones: next });
                }}
                className="border border-white/15 bg-[#0B0E14] px-2.5 py-1.5 text-xs text-white sm:col-span-5"
              />
              <input
                type="text"
                placeholder="Phase"
                value={m.phase_label}
                onChange={(e) => {
                  const next = [...form.milestones];
                  next[idx] = { ...m, phase_label: e.target.value };
                  setForm({ ...form, milestones: next });
                }}
                className="border border-white/15 bg-[#0B0E14] px-2.5 py-1.5 text-xs text-white sm:col-span-2"
              />
              <input
                type="text"
                placeholder="Description"
                value={m.description}
                onChange={(e) => {
                  const next = [...form.milestones];
                  next[idx] = { ...m, description: e.target.value };
                  setForm({ ...form, milestones: next });
                }}
                className="border border-white/15 bg-[#0B0E14] px-2.5 py-1.5 text-xs text-white sm:col-span-4"
              />
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    milestones: form.milestones.filter((_, i) => i !== idx),
                  })
                }
                className="flex items-center justify-center text-[#EA4335] hover:bg-[#EA4335]/10 sm:col-span-1"
                aria-label="Remove milestone"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </GeometricCard>

      {/* Dynamic Resources */}
      <GeometricCard accentColor="#FBBC05" surface="dark" cut={16} interactive={false}>
        <div className="space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white">
              Learning Resources ({form.resources.length})
            </h2>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  resources: [
                    ...form.resources,
                    { title: "", url: "https://", category: "official_docs", description: "" },
                  ],
                })
              }
              className="inline-flex items-center gap-1 bg-[#FBBC05]/20 px-3 py-1.5 text-xs font-bold text-[#FBBC05]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Resource
            </button>
          </div>

          {form.resources.map((r, idx) => (
            <div key={idx} className="grid gap-2 border border-white/10 bg-white/[0.02] p-3 sm:grid-cols-12">
              <input
                type="text"
                placeholder="Resource title"
                value={r.title}
                onChange={(e) => {
                  const next = [...form.resources];
                  next[idx] = { ...r, title: e.target.value };
                  setForm({ ...form, resources: next });
                }}
                className="border border-white/15 bg-[#0B0E14] px-2.5 py-1.5 text-xs text-white sm:col-span-4"
              />
              <input
                type="url"
                placeholder="https://..."
                value={r.url}
                onChange={(e) => {
                  const next = [...form.resources];
                  next[idx] = { ...r, url: e.target.value };
                  setForm({ ...form, resources: next });
                }}
                className="border border-white/15 bg-[#0B0E14] px-2.5 py-1.5 text-xs text-white sm:col-span-5"
              />
              <select
                value={r.category}
                onChange={(e) => {
                  const next = [...form.resources];
                  next[idx] = { ...r, category: e.target.value };
                  setForm({ ...form, resources: next });
                }}
                className="border border-white/15 bg-[#0B0E14] px-2 py-1.5 text-xs text-white sm:col-span-2"
              >
                <option value="official_docs">Official Docs</option>
                <option value="tutorial">Tutorial</option>
                <option value="tool">Tool</option>
                <option value="dataset">Dataset</option>
                <option value="guide">Guide</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    resources: form.resources.filter((_, i) => i !== idx),
                  })
                }
                className="flex items-center justify-center text-[#EA4335] hover:bg-[#EA4335]/10 sm:col-span-1"
                aria-label="Remove resource"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </GeometricCard>
    </div>
  );
}
