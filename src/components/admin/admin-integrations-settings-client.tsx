"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

export function AdminIntegrationsSettingsClient() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const res = await fetch("/api/admin/settings/integrations");
    setData(await res.json());
  }

  useEffect(() => {
    void load();
  }, []);

  async function toggleTemplate(id: string, isEnabled: boolean) {
    const res = await fetch("/api/admin/settings/integrations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_template", template_id: id, is_enabled: isEnabled }),
    });
    if (res.ok) {
      toast.success("Notification template updated.");
      void load();
    }
  }

  async function processQueue() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/settings/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "process_queue" }),
      });
      const out = await res.json();
      toast.success(`Queue processed: ${out.sent ?? 0} sent, ${out.failed ?? 0} failed.`);
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return (
      <div className="border border-white/10 bg-[#14151C] p-6 text-xs text-white/60">
        Loading integration settings...
      </div>
    );
  }

  const googleSheets = data.googleSheets as {
    configured: boolean;
    serviceAccountEmail: string | null;
  };
  const payments = data.payments as {
    enabled: boolean;
    provider: string;
    razorpayConfigured: boolean;
    mode: string;
    webhookSecretConfigured: boolean;
  };
  const email = data.email as {
    provider: string;
    senderAccount: string | null;
    configured: boolean;
  };
  const application = data.application as {
    environment: string;
    appUrl: string;
    cronConfigured: boolean;
  };
  const templates = (data.templates as Array<Record<string, unknown>>) || [];
  const queueCounts = data.queueCounts as { pending: number; failed: number; accepted: number };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white">
          Integrations &amp; Automation Settings
        </h1>
        <p className="mt-1 text-xs text-white/60">
          Sanitized status for Google Sheets, Razorpay, Gmail SMTP, Cron jobs, and Notification Templates.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="border border-white/10 bg-[#14151C] p-5 text-xs space-y-2">
          <div className="font-display text-sm font-bold text-white">Google Sheets API</div>
          <div className="text-white/70">
            Service Account: <span className="font-mono">{googleSheets.serviceAccountEmail || "Not set"}</span>
          </div>
          <div className={googleSheets.configured ? "text-[#34A853] font-bold" : "text-[#FBBC05] font-bold"}>
            {googleSheets.configured ? "Private Key Configured" : "Private Key Missing (CSV fallback ready)"}
          </div>
        </div>

        <div className="border border-white/10 bg-[#14151C] p-5 text-xs space-y-2">
          <div className="font-display text-sm font-bold text-white">Payment Gateway ({payments.provider})</div>
          <div className="text-white/70">
            Mode: <span className="uppercase font-bold">{payments.mode}</span> · Enabled:{" "}
            {payments.enabled ? "Yes" : "No"}
          </div>
          <div className="text-white/60">
            API Keys: {payments.razorpayConfigured ? "Configured" : "Missing"} · Webhook Secret:{" "}
            {payments.webhookSecretConfigured ? "Configured" : "Not configured yet"}
          </div>
        </div>

        <div className="border border-white/10 bg-[#14151C] p-5 text-xs space-y-2">
          <div className="font-display text-sm font-bold text-white">Email Provider ({email.provider})</div>
          <div className="text-white/70">Sender: {email.senderAccount || "Not set"}</div>
          <div className={email.configured ? "text-[#34A853] font-bold" : "text-[#EA4335] font-bold"}>
            {email.configured ? "Gmail SMTP Ready" : "Credentials Incomplete"}
          </div>
        </div>

        <div className="border border-white/10 bg-[#14151C] p-5 text-xs space-y-2">
          <div className="font-display text-sm font-bold text-white">Application &amp; Queue</div>
          <div className="text-white/70">
            URL: <span className="font-mono">{application.appUrl}</span> ({application.environment})
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-white/60">
              Queue — Pending: {queueCounts.pending} · Failed: {queueCounts.failed} · Accepted:{" "}
              {queueCounts.accepted}
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => void processQueue()}
              className="inline-flex items-center gap-1 border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-white"
            >
              <RefreshCw className="h-3 w-3" />
              Process Queue
            </button>
          </div>
        </div>
      </div>

      <div className="border border-white/10 bg-[#14151C] p-5 text-xs space-y-3">
        <h2 className="font-display text-base font-bold text-white">
          Automated Communication Templates ({templates.length})
        </h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {templates.map((t) => (
            <div
              key={String(t.id)}
              className="flex items-center justify-between border border-white/10 bg-white/[0.02] px-3 py-2"
            >
              <div>
                <div className="font-semibold text-white">{String(t.title)}</div>
                <div className="text-[11px] text-white/50">{String(t.subject)}</div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(t.is_enabled)}
                onChange={(e) => void toggleTemplate(String(t.id), e.target.checked)}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
