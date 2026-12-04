"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, Save } from "lucide-react";
import { toast } from "sonner";

interface TemplateRow {
  id: string;
  template_name: string;
  credential_type: "supervised_internship" | "project_training";
  heading_text: string;
  body_wording: string;
  signatory_name: string;
  signatory_title: string;
  issuance_mode: "manual" | "automatic";
  require_signature_asset: boolean;
  seal_enabled: boolean;
  status: "draft" | "published" | "archived";
  version: string;
}

export function AdminCertificateTemplatesClient() {
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await fetch("/api/admin/certificates/templates");
    const data = await res.json();
    const list = (data.templates || []) as TemplateRow[];
    setTemplates(list);
    if (!selectedId && list.length > 0) setSelectedId(list[0].id);
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = templates.find((t) => t.id === selectedId) ?? null;

  function updateField<K extends keyof TemplateRow>(key: K, val: TemplateRow[K]) {
    if (!current) return;
    setTemplates((prev) => prev.map((t) => (t.id === current.id ? { ...t, [key]: val } : t)));
  }

  async function saveTemplate(statusOverride?: "draft" | "published" | "archived") {
    if (!current) return;
    setSaving(true);
    try {
      const payload = statusOverride ? { ...current, status: statusOverride } : current;
      const res = await fetch("/api/admin/certificates/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save template");
        return;
      }
      toast.success("Certificate template saved & versioned.");
      await load();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <Link
        href="/admin/certificates"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Certificate Governance
      </Link>

      <div>
        <h1 className="font-display text-2xl font-extrabold text-white">
          Certificate Template Management
        </h1>
        <p className="mt-1 text-xs text-white/60">
          Configure wording, signatory, issuance mode (Manual vs Automatic), and preview sample PDFs.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <div className="border border-white/10 bg-[#14151C] p-3 space-y-1">
          {templates.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedId(t.id)}
              className={`w-full px-3 py-2 text-left text-xs ${
                t.id === selectedId
                  ? "bg-[#4285F4]/20 text-white border-l-2 border-[#4285F4]"
                  : "text-white/65 hover:bg-white/[0.03]"
              }`}
            >
              <div className="font-semibold">{t.template_name}</div>
              <div className="text-[10px] text-white/50 uppercase">
                {t.issuance_mode} · {t.status}
              </div>
            </button>
          ))}
        </div>

        {current && (
          <div className="border border-white/10 bg-[#14151C] p-6 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-white">
                {current.template_name}
              </h2>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`/api/admin/certificates/templates?sample=${current.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 border border-white/15 px-3 py-1.5 font-semibold text-white hover:border-[#4285F4]"
                >
                  <Eye className="h-3.5 w-3.5 text-[#4285F4]" />
                  Generate Sample PDF
                </a>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveTemplate("published")}
                  className="inline-flex items-center gap-1.5 bg-[#34A853] px-4 py-1.5 font-bold text-white"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save &amp; Publish
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="text-white/60">Template Name</span>
                <input
                  value={current.template_name}
                  onChange={(e) => updateField("template_name", e.target.value)}
                  className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-white/60">Issuance Mode</span>
                <select
                  value={current.issuance_mode}
                  onChange={(e) =>
                    updateField("issuance_mode", e.target.value as "manual" | "automatic")
                  }
                  className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
                >
                  <option value="manual">Manual Administrator Issuance</option>
                  <option value="automatic">Automatic After Verified Completion</option>
                </select>
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="text-white/60">Certificate Heading</span>
                <input
                  value={current.heading_text || ""}
                  onChange={(e) => updateField("heading_text", e.target.value)}
                  className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="text-white/60">Document Body Wording</span>
                <textarea
                  rows={3}
                  value={current.body_wording || ""}
                  onChange={(e) => updateField("body_wording", e.target.value)}
                  className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-white/60">Authorized Signatory Name</span>
                <input
                  value={current.signatory_name}
                  onChange={(e) => updateField("signatory_name", e.target.value)}
                  className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-white/60">Signatory Designation</span>
                <input
                  value={current.signatory_title}
                  onChange={(e) => updateField("signatory_title", e.target.value)}
                  className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
