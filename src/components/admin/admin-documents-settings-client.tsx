"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FileText, Mail, Save, Upload, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { CompanySettingsRecord } from "@/services/offer-letter-service";

export function AdminDocumentsSettingsClient({
  initial,
  activeProvider,
}: {
  initial: CompanySettingsRecord;
  activeProvider: string;
}) {
  const router = useRouter();
  const [form, setForm] = React.useState(initial);
  const [saving, setSaving] = React.useState(false);
  const [testEmail, setTestEmail] = React.useState("");
  const [testingEmail, setTestingEmail] = React.useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings/documents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        toast.error("Failed to save document & email settings.");
        return;
      }
      toast.success("Documents & Email settings saved.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (assetType: "signature" | "seal", file: File) => {
    const fd = new FormData();
    fd.append("assetType", assetType);
    fd.append("file", file);
    const res = await fetch("/api/admin/settings/documents", { method: "POST", body: fd });
    if (!res.ok) {
      toast.error(`Failed to upload ${assetType}.`);
      return;
    }
    toast.success(`${assetType === "seal" ? "Company seal" : "Signature"} uploaded.`);
    router.refresh();
  };

  const handleSendTestEmail = async () => {
    setTestingEmail(true);
    try {
      const res = await fetch("/api/admin/settings/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test_email", to: testEmail || undefined }),
      });
      const data = await res.json();
      if (data.status === "accepted_by_provider" || data.status === "sent") {
        toast.success(`Test email accepted by ${data.provider}.`);
      } else {
        toast.error(data.error || `Test email status: ${data.status}`);
      }
    } finally {
      setTestingEmail(false);
    }
  };

  const handleSamplePdf = async () => {
    const res = await fetch("/api/admin/settings/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "sample_pdf" }),
    });
    if (!res.ok) {
      toast.error("Could not generate sample PDF.");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-[#171717]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#171717]">
            Documents &amp; Email Settings
          </h2>
          <p className="text-xs text-[#666666]">
            Active email provider: <strong>{activeProvider}</strong> · Configure company identity, signatory, signature/seal, and test delivery.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSamplePdf}
          className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] px-3.5 py-2 text-xs font-bold text-[#171717] hover:bg-[#EFEFEF]"
        >
          <FileText className="h-3.5 w-3.5 text-[#4285F4]" />
          Generate Sample Offer Letter
        </button>
      </div>

      <form onSubmit={handleSave} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="block text-xs font-semibold text-[#555555]">Company Name</label>
          <input
            type="text"
            value={form.company_name}
            onChange={(e) => setForm({ ...form, company_name: e.target.value })}
            className="mt-1 w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#555555]">Website</label>
          <input
            type="text"
            value={form.website}
            onChange={(e) => setForm({ ...form, website: e.target.value })}
            className="mt-1 w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#555555]">Contact Email</label>
          <input
            type="email"
            value={form.contact_email}
            onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
            className="mt-1 w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#555555]">Support Email (Reply-To)</label>
          <input
            type="email"
            value={form.support_email}
            onChange={(e) => setForm({ ...form, support_email: e.target.value })}
            className="mt-1 w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#555555]">Sender Display Name</label>
          <input
            type="text"
            value={form.sender_display_name}
            onChange={(e) => setForm({ ...form, sender_display_name: e.target.value })}
            className="mt-1 w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#555555]">Verified Sender Address</label>
          <input
            type="email"
            value={form.sender_email}
            onChange={(e) => setForm({ ...form, sender_email: e.target.value })}
            className="mt-1 w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#555555]">Authorized Signatory Name</label>
          <input
            type="text"
            value={form.signatory_name}
            onChange={(e) => setForm({ ...form, signatory_name: e.target.value })}
            className="mt-1 w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#555555]">Signatory Designation</label>
          <input
            type="text"
            value={form.signatory_designation}
            onChange={(e) => setForm({ ...form, signatory_designation: e.target.value })}
            className="mt-1 w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#555555]">Default Program Mode</label>
          <input
            type="text"
            value={form.default_program_mode}
            onChange={(e) => setForm({ ...form, default_program_mode: e.target.value })}
            className="mt-1 w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-6 sm:col-span-2 lg:col-span-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={form.signature_enabled}
              onChange={(e) => setForm({ ...form, signature_enabled: e.target.checked })}
            />
            Enable Signature Image in PDF
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={form.seal_enabled}
              onChange={(e) => setForm({ ...form, seal_enabled: e.target.checked })}
            />
            Enable Decorative Company Seal in PDF
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:col-span-2 lg:col-span-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-semibold hover:bg-[#F9FAFB]">
            <Upload className="h-3.5 w-3.5" />
            Upload Signature PNG/JPG
            <input
              type="file"
              accept="image/png,image/jpeg"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleUpload("signature", e.target.files[0])}
            />
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-semibold hover:bg-[#F9FAFB]">
            <Upload className="h-3.5 w-3.5" />
            Upload Seal PNG/JPG
            <input
              type="file"
              accept="image/png,image/jpeg"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleUpload("seal", e.target.files[0])}
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="ml-auto inline-flex items-center gap-2 rounded-lg bg-[#171717] px-4 py-2 text-xs font-bold text-white hover:bg-[#333333]"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Document Settings
          </button>
        </div>
      </form>

      {/* Send Test Email */}
      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#E5E7EB] pt-5">
        <input
          type="email"
          value={testEmail}
          onChange={(e) => setTestEmail(e.target.value)}
          placeholder="Recipient email for test (defaults to your admin email)"
          className="w-full max-w-xs rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs"
        />
        <button
          type="button"
          disabled={testingEmail}
          onClick={handleSendTestEmail}
          className="inline-flex items-center gap-2 rounded-lg bg-[#4285F4] px-4 py-2 text-xs font-bold text-white hover:bg-[#3367D6]"
        >
          {testingEmail ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Mail className="h-3.5 w-3.5" />}
          Send Test Email
        </button>
      </div>
    </div>
  );
}
