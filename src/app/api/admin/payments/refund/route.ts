import { NextResponse } from "next/server";
import { assertApiPermission, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { initiateRazorpayRefund } from "@/services/razorpay";

export async function POST(request: Request) {
  const auth = await assertApiPermission("enquiries.manage");
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { transaction_id, reason } = await request.json();
  if (!transaction_id || !reason || reason.trim().length < 5) {
    return NextResponse.json({ error: "transaction_id and reason (min 5 chars) required" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: tx } = await admin
    .from("payment_transactions")
    .select("*")
    .eq("id", transaction_id)
    .maybeSingle();

  if (!tx || tx.status !== "paid" || !tx.gateway_payment_id) {
    return NextResponse.json({ error: "Only paid gateway transactions can be refunded." }, { status: 400 });
  }

  const rzpRefund = await initiateRazorpayRefund({
    paymentId: tx.gateway_payment_id,
    amountPaise: tx.amount_paise,
    notes: { reason: reason.trim(), initiated_by: auth.ctx.userId },
  });

  await admin.from("refunds").insert({
    transaction_id: tx.id,
    application_id: tx.application_id,
    gateway_refund_id: rzpRefund.id,
    amount_paise: tx.amount_paise,
    reason: reason.trim(),
    status: "processed",
    initiated_by: auth.ctx.userId,
  });

  await admin
    .from("payment_transactions")
    .update({ status: "refunded" })
    .eq("id", tx.id);

  await admin
    .from("applications")
    .update({ payment_status: "refunded" })
    .eq("id", tx.application_id);

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: "payment.refunded",
    entityType: "payment_transaction",
    entityId: tx.id,
    updatedValues: { refund_id: rzpRefund.id, amount_paise: tx.amount_paise },
    reason: reason.trim(),
  });

  return NextResponse.json({ ok: true, refundId: rzpRefund.id });
}
