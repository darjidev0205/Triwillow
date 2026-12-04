import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { verifyRazorpayPaymentSignature } from "@/services/razorpay";
import { provisionInternAccountIdempotent } from "@/services/intern-provisioning";

export async function POST(request: Request) {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = await request.json();

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: "Missing Razorpay verification fields." }, { status: 400 });
    }

    const validSig = verifyRazorpayPaymentSignature({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if (!validSig) {
      return NextResponse.json(
        { error: "Invalid payment signature. Verification rejected." },
        { status: 403 }
      );
    }

    const admin = createAdminSupabaseClient();
    const { data: order } = await admin
      .from("payment_orders")
      .select("*")
      .eq("gateway_order_id", razorpay_order_id)
      .maybeSingle();

    if (!order) {
      return NextResponse.json({ error: "Payment order record not found." }, { status: 404 });
    }

    const nowIso = new Date().toISOString();

    // Idempotent transaction record
    await admin.from("payment_transactions").upsert(
      {
        order_id: order.id,
        application_id: order.application_id,
        gateway: "razorpay",
        gateway_payment_id: razorpay_payment_id,
        gateway_signature: razorpay_signature,
        amount_paise: order.amount_paise,
        currency: order.currency,
        status: "paid",
        verified_via: "signature",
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

    const provisioned = await provisionInternAccountIdempotent({
      applicationId: order.application_id,
      actorId: null,
      paymentDate: nowIso,
    });

    return NextResponse.json({
      verified: true,
      internId: provisioned.internId,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Payment verification failed." },
      { status: 500 }
    );
  }
}
