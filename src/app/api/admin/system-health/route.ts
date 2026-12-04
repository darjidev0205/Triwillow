import { NextResponse } from "next/server";
import { assertApiPermission, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  runSystemDiagnostics,
  sendAuthorizedDiagnosticTestEmail,
} from "@/services/phase7-ops-service";
import { processNotificationQueueBatch } from "@/services/phase6-recruitment-service";

export const runtime = "nodejs";

export async function GET() {
  const auth = await assertApiPermission("settings.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminSupabaseClient();
  const [diag, { data: flags }, { data: maintenance }, { data: errorLogs }, { data: queueRows }] =
    await Promise.all([
      runSystemDiagnostics(auth.ctx.userId),
      admin.from("platform_feature_flags").select("*").order("flag_key"),
      admin
        .from("platform_maintenance_config")
        .select("*")
        .eq("singleton_key", "default")
        .maybeSingle(),
      admin
        .from("system_error_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
      admin.from("notification_queue").select("id, status").limit(300),
    ]);

  return NextResponse.json({
    diagnostics: diag,
    flags: flags ?? [],
    maintenance: maintenance ?? null,
    errorLogs: errorLogs ?? [],
    queueMetrics: {
      pending: (queueRows ?? []).filter((r) => r.status === "pending").length,
      failed: (queueRows ?? []).filter((r) => r.status === "failed").length,
      permanentlyFailed: (queueRows ?? []).filter((r) => r.status === "permanently_failed").length,
    },
  });
}

export async function POST(request: Request) {
  const auth = await assertApiPermission("settings.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const action = String(body.action ?? "");
  const admin = createAdminSupabaseClient();

  if (action === "run_diagnostics") {
    const diag = await runSystemDiagnostics(auth.ctx.userId);
    return NextResponse.json({ diagnostics: diag });
  }

  if (action === "send_test_email") {
    const recipient = String(body.recipient_email || auth.ctx.email).trim();
    const res = await sendAuthorizedDiagnosticTestEmail(recipient);
    await writeAuditLog({
      actorId: auth.ctx.userId,
      action: "system_health.test_email",
      entityType: "system_health",
      updatedValues: { recipient, status: res.status },
    });
    return NextResponse.json({ emailResult: res });
  }

  if (action === "toggle_flag" && body.flag_key) {
    const { data, error } = await admin
      .from("platform_feature_flags")
      .update({
        is_enabled: Boolean(body.is_enabled),
        updated_by: auth.ctx.userId,
        updated_at: new Date().toISOString(),
      })
      .eq("flag_key", String(body.flag_key))
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await writeAuditLog({
      actorId: auth.ctx.userId,
      action: "feature_flag.updated",
      entityType: "platform_feature_flag",
      entityId: data.flag_key,
      updatedValues: { is_enabled: data.is_enabled },
    });
    return NextResponse.json({ flag: data });
  }

  if (action === "update_maintenance") {
    const payload = {
      singleton_key: "default",
      maintenance_banner: body.maintenance_banner ? String(body.maintenance_banner) : null,
      pause_new_applications: Boolean(body.pause_new_applications),
      pause_new_payments: Boolean(body.pause_new_payments),
      pause_new_enrollments: Boolean(body.pause_new_enrollments),
      pause_nonessential_automation: Boolean(body.pause_nonessential_automation),
      updated_by: auth.ctx.userId,
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await admin
      .from("platform_maintenance_config")
      .upsert(payload, { onConflict: "singleton_key" })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await writeAuditLog({
      actorId: auth.ctx.userId,
      action: "maintenance.updated",
      entityType: "platform_maintenance_config",
      updatedValues: payload,
    });
    return NextResponse.json({ maintenance: data });
  }

  if ((action === "acknowledge_error" || action === "resolve_error") && body.error_id) {
    const nextStatus = action === "resolve_error" ? "resolved" : "acknowledged";
    const { data, error } = await admin
      .from("system_error_logs")
      .update({
        recovery_status: nextStatus,
        acknowledged_by: auth.ctx.userId,
        ...(nextStatus === "resolved" ? { resolved_at: new Date().toISOString() } : {}),
      })
      .eq("id", String(body.error_id))
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ errorLog: data });
  }

  if (action === "retry_failed_queue") {
    const out = await processNotificationQueueBatch(25);
    return NextResponse.json({ queueRetry: out });
  }

  return NextResponse.json({ error: "Unsupported system-health action." }, { status: 400 });
}
