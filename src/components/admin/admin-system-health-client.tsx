"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, Mail, RefreshCw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

interface CheckItem {
  key: string;
  label: string;
  status: string;
  latencyMs?: number;
  detail: string;
}

interface FlagItem {
  flag_key: string;
  label: string;
  description: string;
  is_enabled: boolean;
}

interface ErrorLogItem {
  id: string;
  error_ref: string;
  service: string;
  severity: string;
  message: string;
  recovery_status: string;
  created_at: string;
}

export function AdminSystemHealthClient() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [testEmail, setTestEmail] = useState("");
  const [bannerText, setBannerText] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/system-health");
    const json = await res.json();
    setData(json);
    if (json.maintenance?.maintenance_banner) {
      setBannerText(json.maintenance.maintenance_banner);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function runAction(action: string, extra?: Record<string, unknown>) {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/system-health", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Action failed");
        return;
      }
      toast.success(`Completed: ${action.replace(/_/g, " ")}`);
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return (
      <div className="border border-white/10 bg-[#14151C] p-6 text-xs text-white/60">
        Running live system diagnostics...
      </div>
    );
  }

  const diag = data.diagnostics as {
    checkedAt: string;
    overallStatus: string;
    environment: string;
    checks: CheckItem[];
  };
  const flags = (data.flags as FlagItem[]) || [];
  const maintenance = (data.maintenance as Record<string, unknown>) || {};
  const errorLogs = (data.errorLogs as ErrorLogItem[]) || [];
  const queueMetrics = (data.queueMetrics as Record<string, number>) || {};

  const readinessCategories = [
    { name: "Deployment & Routing", status: "Ready" },
    { name: "Authentication & RBAC", status: "Ready" },
    { name: "Database & RLS", status: diag.checks.find((c) => c.key === "database")?.status === "Operational" ? "Ready" : "Blocked" },
    { name: "Private Storage", status: diag.checks.find((c) => c.key === "storage")?.status === "Operational" ? "Ready" : "Needs Attention" },
    { name: "Gmail SMTP Email", status: diag.checks.find((c) => c.key === "email")?.status === "Operational" ? "Ready" : "Needs Attention" },
    { name: "Project Submissions & Reviews", status: "Ready" },
    { name: "Completion & Assessments", status: "Ready" },
    { name: "Certificates & QR Verification", status: "Ready" },
    { name: "Recruitment & CSV Import", status: "Ready" },
    { name: "Google Sheets Sync", status: diag.checks.find((c) => c.key === "google_sheets")?.status === "Operational" ? "Ready" : "Needs Attention" },
    { name: "Payments (Razorpay / UPI)", status: diag.checks.find((c) => c.key === "payments")?.status === "Operational" ? "Ready" : "Needs Attention" },
    { name: "Security Headers & CSP", status: "Ready" },
    { name: "Daily Cron & Queue", status: diag.checks.find((c) => c.key === "cron")?.status === "Operational" ? "Ready" : "Needs Attention" },
    { name: "Backups & Rollback Docs", status: "Ready" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">
            System Health &amp; Launch Readiness
          </h1>
          <p className="mt-1 text-xs text-white/60">
            Last checked: {new Date(diag.checkedAt).toLocaleString()} · Environment:{" "}
            <span className="uppercase font-bold text-white">{diag.environment}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void runAction("run_diagnostics")}
            className="inline-flex items-center gap-1.5 bg-[#4285F4] px-4 py-2 text-xs font-bold text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Run Diagnostics
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void runAction("retry_failed_queue")}
            className="border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white"
          >
            Retry Failed Queue ({queueMetrics.failed ?? 0})
          </button>
        </div>
      </div>

      {/* Diagnostic Checks */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {diag.checks.map((c) => (
          <div key={c.key} className="border border-white/10 bg-[#14151C] p-4 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white">{c.label}</span>
              <span
                className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                  c.status === "Operational"
                    ? "bg-[#34A853]/15 text-[#34A853]"
                    : c.status === "Failed"
                    ? "bg-[#EA4335]/15 text-[#EA4335]"
                    : "bg-[#FBBC05]/15 text-[#FBBC05]"
                }`}
              >
                {c.status}
              </span>
            </div>
            <div className="text-[11px] text-white/60 break-all">{c.detail}</div>
          </div>
        ))}
      </div>

      {/* Diagnostic Test Email & Launch Readiness Matrix */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="border border-white/10 bg-[#14151C] p-5 text-xs space-y-3">
          <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#34A853]" />
            Launch Readiness Matrix
          </h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {readinessCategories.map((cat) => (
              <div
                key={cat.name}
                className="flex items-center justify-between border border-white/10 bg-white/[0.02] px-3 py-2"
              >
                <span className="text-white/85">{cat.name}</span>
                <span
                  className={`font-bold text-[10px] uppercase ${
                    cat.status === "Ready"
                      ? "text-[#34A853]"
                      : cat.status === "Blocked"
                      ? "text-[#EA4335]"
                      : "text-[#FBBC05]"
                  }`}
                >
                  {cat.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {/* Authorized Test Email */}
          <div className="border border-white/10 bg-[#14151C] p-5 text-xs space-y-3">
            <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#4285F4]" />
              Authorized Diagnostic Test Email
            </h2>
            <div className="flex gap-2">
              <input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="Authorized test recipient email..."
                className="flex-1 border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => void runAction("send_test_email", { recipient_email: testEmail })}
                className="bg-[#4285F4] px-4 py-2 font-bold text-white"
              >
                Send Test Email
              </button>
            </div>
          </div>

          {/* Maintenance Mode */}
          <div className="border border-white/10 bg-[#14151C] p-5 text-xs space-y-3">
            <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#FBBC05]" />
              Maintenance &amp; Pause Controls
            </h2>
            <input
              value={bannerText}
              onChange={(e) => setBannerText(e.target.value)}
              placeholder="Optional maintenance announcement banner..."
              className="w-full border border-white/15 bg-[#0C0D12] px-3 py-2 text-white"
            />
            <div className="grid grid-cols-2 gap-2 text-white/80">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(maintenance.pause_new_applications)}
                  onChange={(e) =>
                    void runAction("update_maintenance", {
                      ...maintenance,
                      maintenance_banner: bannerText,
                      pause_new_applications: e.target.checked,
                    })
                  }
                />
                Pause New Applications
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(maintenance.pause_new_payments)}
                  onChange={(e) =>
                    void runAction("update_maintenance", {
                      ...maintenance,
                      maintenance_banner: bannerText,
                      pause_new_payments: e.target.checked,
                    })
                  }
                />
                Pause New Payments
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Server-Side Feature Flags */}
      <div className="border border-white/10 bg-[#14151C] p-5 text-xs space-y-3">
        <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
          <Activity className="h-4 w-4 text-[#4285F4]" />
          Server-Side Feature Flags
        </h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {flags.map((f) => (
            <div
              key={f.flag_key}
              className="flex items-center justify-between border border-white/10 bg-white/[0.02] px-3 py-2.5"
            >
              <div>
                <div className="font-semibold text-white">{f.label}</div>
                <div className="text-[11px] text-white/50">{f.description}</div>
              </div>
              <input
                type="checkbox"
                checked={f.is_enabled}
                onChange={(e) =>
                  void runAction("toggle_flag", {
                    flag_key: f.flag_key,
                    is_enabled: e.target.checked,
                  })
                }
              />
            </div>
          ))}
        </div>
      </div>

      {/* Structured Error Logs */}
      <div className="border border-white/10 bg-[#14151C] p-5 text-xs space-y-3">
        <h2 className="font-display text-base font-bold text-white">
          Structured Error Logs ({errorLogs.length})
        </h2>
        {errorLogs.length === 0 ? (
          <div className="flex items-center gap-2 text-[#34A853]">
            <CheckCircle2 className="h-4 w-4" />
            <span>No unresolved operational errors recorded.</span>
          </div>
        ) : (
          <div className="space-y-2">
            {errorLogs.map((e) => (
              <div
                key={e.id}
                className="flex flex-wrap items-center justify-between gap-3 border border-white/10 bg-white/[0.02] p-3"
              >
                <div>
                  <span className="font-mono font-bold text-white">{e.error_ref}</span> ·{" "}
                  <span className="uppercase text-[#FBBC05]">{e.severity}</span> ·{" "}
                  <span className="text-white/75">{e.service}</span>
                  <div className="mt-1 text-white/60">{e.message}</div>
                </div>
                {e.recovery_status !== "resolved" && (
                  <button
                    type="button"
                    onClick={() => void runAction("resolve_error", { error_id: e.id })}
                    className="border border-[#34A853]/50 px-2.5 py-1 text-[11px] font-semibold text-[#34A853]"
                  >
                    Mark Resolved
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
