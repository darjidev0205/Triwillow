import { NextResponse } from "next/server";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/ids";
import { createRazorpayOrder, isRazorpayConfigured } from "@/services/razorpay";
import { provisionInternAccountIdempotent } from "@/services/intern-provisioning";

export async function POST(request: Request) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const { invite_token } = await request.json();
  if (!invite_token || typeof invite_token !== "string") {
    return NextResponse.json({ error: "Payment invitation token is required." }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const tokenHash = hashToken(invite_token);

  const { data: invitation } = await admin
    .from("payment_invitations")
    .select("*, application:applications(id, reference_id, applicant_name, applicant_email, status, payment_status)")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (!invitation) {
    return NextResponse.json({ error: "Invalid payment invitation." }, { status: 404 });
  }

  if (invitation.status !== "pending") {
    return NextResponse.json(
      { error: `Payment invitation is already ${invitation.status}.` },
      { status: 400 }
    );
  }

  if (new Date(invitation.expires_at).getTime() < Date.now()) {
    await admin.from("payment_invitations").update({ status: "expired" }).eq("id", invitation.id);
    return NextResponse.json({ error: "Payment invitation has expired." }, { status: 410 });
  }

  const app = invitation.application as {
    id: string;
    reference_id: string | null;
    applicant_name: string;
    applicant_email: string;
    status: string;
    payment_status: string;
  };

  if (!["approved", "payment_pending"].includes(app.status)) {
    return NextResponse.json(
      { error: "Only approved applications can initiate payment." },
      { status: 403 }
    );
  }

  // Zero-fee / waived handling
  if (invitation.amount_paise === 0) {
    await admin
      .from("payment_invitations")
      .update({ status: "waived" })
      .eq("id", invitation.id);
    await admin
      .from("applications")
      .update({ payment_status: "waived", status: "payment_verified" })
      .eq("id", app.id);

    const provisioned = await provisionInternAccountIdempotent({
      applicationId: app.id,
      actorId: null,
      paymentDate: new Date().toISOString(),
    });

    return NextResponse.json({ zeroFeeActivated: true, internId: provisioned.internId });
  }

  if (!isRazorpayConfigured()) {
    return NextResponse.json(
      { error: "Razorpay gateway credentials are not configured on the server." },
      { status: 503 }
    );
  }

  // Server-authoritative order amount from invitation record (never from frontend)
  const receipt = app.reference_id || `APP-${app.id.slice(0, 8)}`;
  const rzpOrder = await createRazorpayOrder({
    amountPaise: invitation.amount_paise,
    currency: invitation.currency || "INR",
    receipt,
    notes: {
      application_id: app.id,
      invitation_id: invitation.id,
    },
  });

  const { data: orderRow, error: ordErr } = await admin
    .from("payment_orders")
    .insert({
      application_id: app.id,
      invitation_id: invitation.id,
      gateway: "razorpay",
      gateway_order_id: rzpOrder.id,
      amount_paise: rzpOrder.amount,
      currency: rzpOrder.currency,
      receipt,
      status: "created",
    })
    .select("*")
    .single();

  if (ordErr) {
    return NextResponse.json({ error: ordErr.message }, { status: 500 });
  }

  return NextResponse.json({
    orderId: rzpOrder.id,
    internalOrderId: orderRow.id,
    amountPaise: rzpOrder.amount,
    currency: rzpOrder.currency,
    razorpayKeyId: process.env.RAZORPAY_KEY_ID,
    applicantName: app.applicant_name,
    applicantEmail: app.applicant_email,
  });
}
