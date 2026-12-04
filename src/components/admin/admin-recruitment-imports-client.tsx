"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, FileSpreadsheet, RefreshCw, Upload } from "lucide-react";
import { toast } from "sonner";

interface PreviewResult {
  totalRows: number;
  validCount: number;
  duplicateCount: number;
  invalidCount: number;
  rows: Array<{
    rowNumber: number;
    candidate_name: string;
    candidate_email: string;
    preferred_domain: string;
    status: "valid" | "duplicate" | "invalid";
    issues: string[];
  }>;
}

export function AdminRecruitmentImportsClient() {
  const [campaigns, setCampaigns] = useState<Array<{ id: string; name: string }>>([]);
  const [campaignId, setCampaignId] = useState("");
  const [sheetsConfigured, setSheetsConfigured] = useState(false);
  const [serviceAccountEmail, setServiceAccountEmail] = useState<string | null>(null);
  const [spreadsheetId, setSpreadsheetId] = useState("");
  const [worksheetName, setWorksheetName] = useState("Form Responses 1");
  const [csvText, setCsvText] = useState("");
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [previewSource, setPreviewSource] = useState<"csv_import" | "google_sheets">("csv_import");
  const [jobs, setJobs] = useState<Array<Record<string, unknown>>>([]);
  const [busy, setBusy] = useState(false);

  async function load() {
    const res = await fetch("/api/admin/recruitment/imports");
    const data = await res.json();
    setCampaigns(data.campaigns || []);
    if (!campaignId && data.campaigns?.length > 0) setCampaignId(data.campaigns[0].id);
    setSheetsConfigured(Boolean(data.sheetsConfigured));
    setServiceAccountEmail(data.serviceAccountEmail || null);
    setJobs(data.jobs || []);
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    toast.success(`Loaded ${file.name}. Click "Preview CSV" to validate.`);
  }

  async function runPreviewCsv() {
    if (!csvText.trim() || !campaignId) {
      toast.error("Select a campaign and upload/paste CSV first.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/recruitment/imports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "preview_csv", campaign_id: campaignId, csv_text: csvText }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Preview failed");
        return;
      }
      setPreview(data.preview);
      setPreviewSource("csv_import");
    } finally {
      setBusy(false);
    }
  }

  async function confirmImport() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/recruitment/imports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          previewSource === "csv_import"
            ? { action: "import_csv", campaign_id: campaignId, csv_text: csvText }
            : {
                action: "sync_sheets",
                campaign_id: campaignId,
                spreadsheet_id: spreadsheetId,
                worksheet_name: worksheetName,
              }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Import failed");
        return;
      }
      toast.success(
        `Imported ${data.result.imported} applications (${data.result.skippedDupes} duplicates skipped, ${data.result.errors} errors).`
      );
      setPreview(null);
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function testOrPreviewSheets(action: "test_sheets" | "preview_sheets") {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/recruitment/imports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          campaign_id: campaignId,
          spreadsheet_id: spreadsheetId,
          worksheet_name: worksheetName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Google Sheets request failed");
        return;
      }
      if (action === "test_sheets") {
        toast.success(`Connected! Detected ${data.rowCount} rows and ${data.headers.length} columns.`);
      } else {
        setPreview(data.preview);
        setPreviewSource("google_sheets");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white">
          Google Sheets Sync &amp; Bulk CSV Import
        </h1>
        <p className="mt-1 text-xs text-white/60">
          Import Google Form responses with dry-run validation and automatic duplicate prevention.
        </p>
      </div>

      {/* Target Campaign Selector */}
      <div className="border border-white/10 bg-[#14151C] p-4 text-xs">
        <label className="block space-y-1 max-w-md">
          <span className="text-white/60">Target Recruitment Campaign</span>
          <select
            value={campaignId}
            onChange={(e) => setCampaignId(e.target.value)}
            className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
          >
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Google Sheets Sync */}
        <div className="border border-white/10 bg-[#14151C] p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-[#34A853]" />
              Google Sheets API Sync
            </h2>
            <span
              className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                sheetsConfigured
                  ? "bg-[#34A853]/15 text-[#34A853]"
                  : "bg-[#FBBC05]/15 text-[#FBBC05]"
              }`}
            >
              {sheetsConfigured ? "Private Key Configured" : "Key Missing (Use CSV)"}
            </span>
          </div>
          {serviceAccountEmail && (
            <p className="text-[11px] text-white/55">
              Share your private response sheet (Viewer) with:{" "}
              <span className="font-mono text-white/90">{serviceAccountEmail}</span>
            </p>
          )}
          <input
            value={spreadsheetId}
            onChange={(e) => setSpreadsheetId(e.target.value)}
            placeholder="Google Spreadsheet ID"
            className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
          />
          <input
            value={worksheetName}
            onChange={(e) => setWorksheetName(e.target.value)}
            placeholder="Worksheet Name (e.g. Form Responses 1)"
            className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void testOrPreviewSheets("test_sheets")}
              className="border border-white/15 px-3 py-2 font-semibold text-white"
            >
              Test Connection
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void testOrPreviewSheets("preview_sheets")}
              className="inline-flex items-center gap-1.5 bg-[#34A853] px-4 py-2 font-bold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Preview Sheet
            </button>
          </div>
        </div>

        {/* Bulk CSV Import */}
        <div className="border border-white/10 bg-[#14151C] p-5 space-y-4 text-xs">
          <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Upload className="h-4 w-4 text-[#4285F4]" />
            Bulk UTF-8 CSV Import
          </h2>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => void handleFileUpload(e)}
            className="block w-full text-xs text-white/75"
          />
          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="Or paste CSV content here (Full Name,Email Address,Phone,Preferred Domain)..."
            className="w-full border border-white/15 bg-[#0C0D12] p-3 font-mono text-[11px] text-white"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => void runPreviewCsv()}
            className="bg-[#4285F4] px-4 py-2 font-bold text-white"
          >
            Preview &amp; Validate CSV
          </button>
        </div>
      </div>

      {/* Dry-Run Preview Table */}
      {preview && (
        <div className="border border-[#4285F4]/40 bg-[#14151C] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-white">Dry-Run Import Preview</h3>
              <p className="text-white/65">
                Total: {preview.totalRows} ·{" "}
                <span className="text-[#34A853]">Valid: {preview.validCount}</span> ·{" "}
                <span className="text-[#FBBC05]">Duplicates: {preview.duplicateCount}</span> ·{" "}
                <span className="text-[#EA4335]">Invalid: {preview.invalidCount}</span>
              </p>
            </div>
            <button
              type="button"
              disabled={busy || preview.validCount === 0}
              onClick={() => void confirmImport()}
              className="inline-flex items-center gap-1.5 bg-[#34A853] px-4 py-2 font-bold text-white disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              Confirm Import ({preview.validCount} Valid)
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto border border-white/10">
            <table className="w-full text-left">
              <thead className="bg-white/[0.03] text-[10px] uppercase text-white/55">
                <tr>
                  <th className="px-3 py-2">Row</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Domain</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {preview.rows.slice(0, 100).map((r) => (
                  <tr key={r.rowNumber}>
                    <td className="px-3 py-2">{r.rowNumber}</td>
                    <td className="px-3 py-2 text-white">{r.candidate_name || "—"}</td>
                    <td className="px-3 py-2 text-white/80">{r.candidate_email || "—"}</td>
                    <td className="px-3 py-2 text-white/75">{r.preferred_domain || "—"}</td>
                    <td className="px-3 py-2 font-bold uppercase">{r.status}</td>
                    <td className="px-3 py-2 text-white/55">{r.issues.join("; ") || "OK"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Import History */}
      <div className="border border-white/10 bg-[#14151C] p-5 text-xs">
        <h3 className="font-display text-sm font-bold text-white">Recent Import Jobs</h3>
        <div className="mt-3 space-y-2">
          {jobs.map((j) => (
            <div
              key={String(j.id)}
              className="flex flex-wrap items-center justify-between border border-white/10 bg-white/[0.02] px-3 py-2"
            >
              <span className="text-white">
                {String(j.source_type).replace(/_/g, " ")} ({String(j.trigger_mode)}) · Imported:{" "}
                <strong className="text-[#34A853]">{String(j.imported_count)}</strong> · Skipped:{" "}
                {String(j.skipped_duplicate_count)} · Errors: {String(j.error_count)}
              </span>
              <span className="text-white/50">{new Date(String(j.created_at)).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
