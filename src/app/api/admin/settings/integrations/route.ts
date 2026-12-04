import { NextResponse } from "next/server";
import { assertApiPermission, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isGoogleSheetsConfigured } from "@/services/phase6-sheets-csv-service";
import { isPaymentsEnabled, isRazorpayConfigured } from "@/services/razorpay";
import { processNotificationQueueBatch } from "@/services/phase6-recruitment-service";

export const runtime = "nodejs";

export async function GET() {
  const auth = await assertApiPermission("settings.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminSupabaseClient();
  const [
    { data: sheetIntegrations },
    { data: lastWebhook },
    { data: templates },
    { data: queueStats },
  ] = await Promise.all([
    admin.from("google_sheet_integrations").select("*").order("created_at", { ascending: false }),
    admin
      .from("payment_webhook_events")
      .select("id, event_type, created_at")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    admin.from("notification_templates").select("*").order("template_key"),
    admin.from("notification_queue").select("status").limit(500),
  ]);

  return NextResponse.json({
    googleSheets: {
      configured: isGoogleSheetsConfigured(),
      serviceAccountEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || null,
      integrations: sheetIntegrations ?? [],
    },
    payments: {
      enabled: isPaymentsEnabled(),
      provider: process.env.PAYMENT_PROVIDER || "razorpay",
      razorpayConfigured: isRazorpayConfigured(),
      mode: (process.env.RAZORPAY_KEY_ID || "").startsWith("rzp_live_") ? "live" : "test",
      webhookSecretConfigured: Boolean(
        process.env.RAZORPAY_WEBHOOK_SECRET &&
          !process.env.RAZORPAY_WEBHOOK_SECRET.includes("your_razorpay_webhook_secret")
      ),
      lastWebhook: lastWebhook ?? null,
    },
    email: {
      provider: process.env.EMAIL_PROVIDER || "gmail",
      senderAccount: process.env.GMAIL_SMTP_USER || process.env.EMAIL_FROM || null,
      configured: Boolean(process.env.GMAIL_SMTP_USER && process.env.GMAIL_SMTP_PASSWORD),
    },
    application: {
      environment: process.env.NODE_ENV || "development",
      appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      cronConfigured: Boolean(process.env.CRON_SECRET),
    },
    templates: templates ?? [],
    queueCounts: {
      pending: (queueStats ?? []).filter((q) => q.status === "pending").length,
      failed: (queueStats ?? []).filter((q) => q.status === "failed").length,
      accepted: (queueStats ?? []).filter((q) => q.status === "accepted_by_provider").length,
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

  if (action === "toggle_template" && body.template_id) {
    const { data, error } = await admin
      .from("notification_templates")
      .update({
        is_enabled: Boolean(body.is_enabled),
        updated_by: auth.ctx.userId,
      })
      .eq("id", String(body.template_id))
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await writeAuditLog({
      actorId: auth.ctx.userId,
      action: "notification_template.toggled",
      entityType: "notification_template",
      entityId: data.id,
      updatedValues: { is_enabled: data.is_enabled },
    });
    return NextResponse.json({ template: data });
  }

  if (action === "process_queue") {
    const res = await processNotificationQueueBatch(25);
    return NextResponse.json(res);
  }

  return NextResponse.json({ error: "Unsupported integration action." }, { status: 400 });
}
