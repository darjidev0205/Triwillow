import "server-only";
import crypto from "crypto";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { getCanonicalAppUrl, isProductionRuntime } from "@/lib/app-url";
import { validateEnvironmentConfiguration } from "@/lib/env-validation";
import { isGoogleSheetsConfigured } from "@/services/phase6-sheets-csv-service";
import { isPaymentsEnabled, isRazorpayConfigured } from "@/services/razorpay";
import { generateCertificatePdfBuffer } from "@/lib/certificate-pdf";
import { sendTransactionalEmail, buildBrandedEmailHtml } from "@/emails/send-email";

export type HealthStatus =
  | "Operational"
  | "Degraded"
  | "Failed"
  | "Not Configured"
  | "Disabled"
  | "Not Tested";

export interface DiagnosticCheck {
  key: string;
  label: string;
  status: HealthStatus;
  latencyMs?: number;
  detail: string;
}

function sanitizeErrorMessage(msg: string): string {
  return msg
    .replace(/(password|secret|token|key)=[^\s&]+/gi, "$1=[REDACTED]")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]")
    .slice(0, 500);
}

export async function recordSystemError(params: {
  service: string;
  severity?: "info" | "warning" | "error" | "critical";
  message: string;
  correlationId?: string;
}) {
  if (!isSupabaseAdminConfigured()) return null;
  try {
    const admin = createAdminSupabaseClient();
    const errorRef = `TRW-ERR-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;

    const { data } = await admin
      .from("system_error_logs")
      .insert({
        error_ref: errorRef,
        service: params.service,
        correlation_id: params.correlationId || crypto.randomUUID(),
        environment: isProductionRuntime() ? "production" : "development",
        severity: params.severity ?? "error",
        message: sanitizeErrorMessage(params.message),
      })
      .select("*")
      .single();
    return data;
  } catch {
    return null;
  }
}

export async function runSystemDiagnostics(actorId: string | null) {
  const checkedAt = new Date().toISOString();
  const checks: DiagnosticCheck[] = [];
  const admin = isSupabaseAdminConfigured() ? createAdminSupabaseClient() : null;

  // 1. Canonical URL check
  try {
    const appUrl = getCanonicalAppUrl();
    checks.push({
      key: "app_url",
      label: "Canonical Application URL",
      status: "Operational",
      detail: appUrl,
    });
  } catch (err: unknown) {
    checks.push({
      key: "app_url",
      label: "Canonical Application URL",
      status: "Failed",
      detail: err instanceof Error ? err.message : "Invalid URL configuration",
    });
  }

  // 2. Database connectivity
  if (!admin) {
    checks.push({
      key: "database",
      label: "Supabase Database",
      status: "Not Configured",
      detail: "SUPABASE_SERVICE_ROLE_KEY or URL missing",
    });
  } else {
    const t0 = Date.now();
    const { error } = await admin.from("domains").select("id", { count: "exact", head: true });
    const ms = Date.now() - t0;
    checks.push({
      key: "database",
      label: "Supabase Database",
      status: error ? "Failed" : "Operational",
      latencyMs: ms,
      detail: error ? sanitizeErrorMessage(error.message) : `Connected (${ms} ms)`,
    });
  }

  // 3. Private Storage buckets
  if (admin) {
    const t0 = Date.now();
    const { data: buckets, error } = await admin.storage.listBuckets();
    const ms = Date.now() - t0;
    const required = ["submissions", "certificates", "offer-letters"];
    const present = new Set((buckets ?? []).map((b) => b.id));
    const missing = required.filter((r) => !present.has(r));
    checks.push({
      key: "storage",
      label: "Private Storage Buckets",
      status: error ? "Failed" : missing.length > 0 ? "Degraded" : "Operational",
      latencyMs: ms,
      detail: error
        ? sanitizeErrorMessage(error.message)
        : missing.length > 0
        ? `Missing buckets: ${missing.join(", ")}`
        : "submissions, certificates, offer-letters verified",
    });
  }

  // 4. Gmail SMTP config
  const smtpOk = Boolean(process.env.GMAIL_SMTP_USER && process.env.GMAIL_SMTP_PASSWORD);
  checks.push({
    key: "email",
    label: "Gmail SMTP Transport",
    status: smtpOk ? "Operational" : "Not Configured",
    detail: smtpOk
      ? `Sender configured (${process.env.GMAIL_SMTP_USER})`
      : "GMAIL_SMTP_USER or GMAIL_SMTP_PASSWORD missing",
  });

  // 5. PDF Generation readiness
  try {
    const t0 = Date.now();
    const sample = await generateCertificatePdfBuffer({
      verification_id: "DIAGNOSTIC-SAMPLE",
      certificate_reference: "TRW-CERT-SAMPLE-000000",
      student_full_name: "Diagnostic Sample",
      program_name: "System Health Check",
      credential_type: "supervised_internship",
      official_start_date: "2026-01-01",
      actual_completion_date: "2026-01-30",
      issue_date: "2026-01-30",
      signatory_name: "Dev",
      signatory_title: "Head — Triwiilow",
      status: "issued",
      isSample: true,
    });
    const ms = Date.now() - t0;
    checks.push({
      key: "pdf",
      label: "PDF & QR Generation",
      status: sample.length > 1000 ? "Operational" : "Degraded",
      latencyMs: ms,
      detail: `Sample A4 PDF rendered (${sample.length} bytes in ${ms} ms)`,
    });
  } catch (err: unknown) {
    checks.push({
      key: "pdf",
      label: "PDF & QR Generation",
      status: "Failed",
      detail: err instanceof Error ? err.message : "PDF render failed",
    });
  }

  // 6. Google Sheets API
  checks.push({
    key: "google_sheets",
    label: "Google Sheets API",
    status: isGoogleSheetsConfigured() ? "Operational" : "Not Configured",
    detail: isGoogleSheetsConfigured()
      ? "Service account private key configured"
      : "GOOGLE_PRIVATE_KEY not set (CSV import active)",
  });

  // 7. Razorpay Payment Gateway
  checks.push({
    key: "payments",
    label: "Payment Gateway (Razorpay)",
    status: !isPaymentsEnabled()
      ? "Disabled"
      : isRazorpayConfigured()
      ? "Operational"
      : "Not Configured",
    detail: isPaymentsEnabled()
      ? `Enabled (${(process.env.RAZORPAY_KEY_ID || "").startsWith("rzp_live_") ? "LIVE" : "TEST"} mode)`
      : "Disabled (Manual UPI active)",
  });

  // 8. Cron configuration
  checks.push({
    key: "cron",
    label: "Daily Scheduled Cron",
    status: process.env.CRON_SECRET ? "Operational" : "Not Configured",
    detail: process.env.CRON_SECRET
      ? "Daily schedule (0 2 * * *) secured with CRON_SECRET"
      : "CRON_SECRET missing",
  });

  const envSummary = validateEnvironmentConfiguration();
  const hasFailed = checks.some((c) => c.status === "Failed");
  const hasDegraded = checks.some((c) => c.status === "Degraded");
  const overallStatus = hasFailed ? "failed" : hasDegraded ? "degraded" : "operational";

  if (admin) {
    await admin.from("system_diagnostic_runs").insert({
      run_by: actorId,
      overall_status: overallStatus,
      results: { checks, envCriticalIssues: envSummary.criticalIssues },
    });
  }

  return {
    checkedAt,
    overallStatus,
    checks,
    envItems: envSummary.items,
    criticalIssues: envSummary.criticalIssues,
    environment: isProductionRuntime() ? "production" : "development",
  };
}

export async function sendAuthorizedDiagnosticTestEmail(recipientEmail: string) {
  const appUrl = getCanonicalAppUrl();
  return sendTransactionalEmail({
    to: recipientEmail,
    template: "admin_test_email",
    subject: "Triwiilow System Health — Authorized Diagnostic Test",
    html: buildBrandedEmailHtml(
      "System Health Diagnostic Test",
      `<p>This is an authorized diagnostic email triggered from the Triwiilow System Health Center.</p>
       <p><strong>Canonical App URL:</strong> ${appUrl}<br/>
       <strong>Timestamp:</strong> ${new Date().toISOString()}</p>`
    ),
  });
}
