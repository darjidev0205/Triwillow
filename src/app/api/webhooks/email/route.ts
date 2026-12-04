import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

/**
 * Authenticated Webhook Endpoint for Resend / Brevo Delivery & Bounce Events.
 * Verifies shared secret header `x-webhook-secret` when configured.
 */
export async function POST(req: Request) {
  const configuredSecret = process.env.EMAIL_WEBHOOK_SECRET;
  if (configuredSecret) {
    const provided = req.headers.get("x-webhook-secret") || "";
    if (provided !== configuredSecret) {
      return NextResponse.json({ error: "Unauthorized webhook" }, { status: 401 });
    }
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  // Normalize Resend (`type`, `data.email_id`) & Brevo (`event`, `message-id`) payloads
  const eventRaw = String(body.type || body.event || "").toLowerCase();
  const messageId = String(
    body.data?.email_id || body["message-id"] || body.messageId || ""
  ).trim();

  if (!messageId) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  let nextStatus: "delivered" | "deferred" | "bounced" | "failed" | null = null;
  if (eventRaw.includes("delivered")) nextStatus = "delivered";
  else if (eventRaw.includes("deferred")) nextStatus = "deferred";
  else if (eventRaw.includes("bounced") || eventRaw.includes("hard_bounce") || eventRaw.includes("soft_bounce"))
    nextStatus = "bounced";
  else if (eventRaw.includes("failed") || eventRaw.includes("complained"))
    nextStatus = "failed";

  if (!nextStatus) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const admin = createAdminSupabaseClient();
  const updates: Record<string, unknown> = { delivery_status: nextStatus };
  if (nextStatus === "delivered") updates.delivered_at = new Date().toISOString();
  if (nextStatus === "bounced" || nextStatus === "failed") {
    updates.failure_reason = `Provider reported ${nextStatus}.`;
  }

  await admin
    .from("onboarding_email_events")
    .update(updates)
    .eq("provider_message_id", messageId);

  return NextResponse.json({ ok: true, status: nextStatus });
}
