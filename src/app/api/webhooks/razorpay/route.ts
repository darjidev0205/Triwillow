import { NextResponse } from "next/server";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { verifyRazorpayWebhookSignature } from "@/services/razorpay";
import { provisionInternAccountIdempotent } from "@/services/intern-provisioning";
import { provisionInternAccountFromApplication } from "@/services/phase6-recruitment-service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") || "";

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  const payload = JSON.parse(rawBody);
  const paymentEntity = payload.payload?.payment?.entity;
  const paymentLinkEntity = payload.payload?.payment_link?.entity;
  const eventId =
    request.headers.get("x-razorpay-event-id") ||
    `${payload.event}:${paymentEntity?.id || paymentLinkEntity?.id || payload.created_at}`;
  const eventType: string = payload.event || "unknown";

  const admin = createAdminSupabaseClient();

  // Duplicate webhook protection via unique event_id
  const { error: dupErr } = await admin.from("payment_webhook_events").insert({
    gateway: "razorpay",
    event_id: eventId,
    event_type: eventType,
    payload,
  });

  if (dupErr) {
    return NextResponse.json({ status: "duplicate_ignored" }, { status: 200 });
  }

  if (eventType === "payment_link.paid" && paymentLinkEntity?.id) {
    const { data: invite } = await admin
      .from("payment_invitations")
      .select("*, application:applications(id, campaign:recruitment_campaigns(auto_provision_after_payment))")
      .eq("payment_link_id", paymentLinkEntity.id)
      .maybeSingle();

    if (invite) {
      const paidAmount = Number(paymentLinkEntity.amount_paid ?? paymentLinkEntity.amount ?? 0);
      if (paidAmount < invite.amount_paise) {
        return NextResponse.json({ status: "partial_payment_ignored" }, { status: 200 });
      }

      const nowIso = new Date().toISOString();
      await Promise.all([
        admin.from("payment_invitations").update({ status: "paid" }).eq("id", invite.id),
        admin
          .from("applications")
          .update({ payment_status: "paid", status: "payment_verified" })
          .eq("id", invite.application_id),
        admin.from("payment_transactions").upsert(
          {
            application_id: invite.application_id,
            gateway: "razorpay",
            gateway_payment_id: paymentEntity?.id || paymentLinkEntity.id,
            amount_paise: paidAmount,
            currency: paymentLinkEntity.currency || "INR",
            method: paymentEntity?.method || "razorpay_link",
            status: "paid",
            verified_via: "webhook",
            verified_at: nowIso,
          },
          { onConflict: "gateway_payment_id" }
        ),
      ]);

      const appObj = invite.application as {
        campaign?: { auto_provision_after_payment?: boolean };
      } | null;
      if (appObj?.campaign?.auto_provision_after_payment !== false) {
        await provisionInternAccountFromApplication({
          applicationId: invite.application_id,
          actorId: null,
        });
      }
    }
    return NextResponse.json({ status: "processed" });
  }

  if (eventType === "payment.captured" && paymentEntity?.order_id) {
    const { data: order } = await admin
      .from("payment_orders")
      .select("*")
      .eq("gateway_order_id", paymentEntity.order_id)
      .maybeSingle();

    if (order) {
      const paidAmount = Number(paymentEntity.amount ?? 0);
      if (paidAmount < order.amount_paise) {
        return NextResponse.json({ status: "partial_payment_ignored" }, { status: 200 });
      }

      const nowIso = new Date().toISOString();
      await admin.from("payment_transactions").upsert(
        {
          order_id: order.id,
          application_id: order.application_id,
          gateway: "razorpay",
          gateway_payment_id: paymentEntity.id,
          amount_paise: paidAmount,
          currency: paymentEntity.currency || order.currency,
          method: paymentEntity.method || null,
          status: "paid",
          verified_via: "webhook",
          verified_at: nowIso,
        },
        { onConflict: "gateway_payment_id" }
      );

      await admin.from("payment_orders").update({ status: "paid" }).eq("id", order.id);
      if (order.invitation_id) {
        await admin
          .from("payment_invitations")
          .update({ status: "paid" })
          .eq("id", order.invitation_id);
      }
      await admin
        .from("applications")
        .update({ payment_status: "paid", status: "payment_verified" })
        .eq("id", order.application_id);

      await provisionInternAccountIdempotent({
        applicationId: order.application_id,
        actorId: null,
        paymentDate: nowIso,
      });
    }
  } else if (eventType === "payment.failed" && paymentEntity?.order_id) {
    const { data: order } = await admin
      .from("payment_orders")
      .select("*")
      .eq("gateway_order_id", paymentEntity.order_id)
      .maybeSingle();

    if (order) {
      await admin.from("payment_orders").update({ status: "failed" }).eq("id", order.id);
      await admin
        .from("applications")
        .update({ payment_status: "failed" })
        .eq("id", order.application_id);
      await admin.from("payment_transactions").upsert(
        {
          order_id: order.id,
          application_id: order.application_id,
          gateway: "razorpay",
          gateway_payment_id: paymentEntity.id,
          amount_paise: paymentEntity.amount ?? order.amount_paise,
          currency: paymentEntity.currency || order.currency,
          status: "failed",
          failure_reason: paymentEntity.error_description || "Payment failed",
          verified_via: "webhook",
        },
        { onConflict: "gateway_payment_id" }
      );
    }
  }

  return NextResponse.json({ status: "processed" });
}
