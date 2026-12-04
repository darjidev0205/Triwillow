import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { generateSecureToken, hashToken } from "@/lib/ids";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendTransactionalEmail } from "@/emails/send-email";
import { getCompanySettings } from "@/services/offer-letter-service";
import { logInternActivity } from "@/services/authorized-intern-service";
import { normalizeInternEmail } from "@/validators/intern-phase1";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ForgotSchema = z.object({
  email: z.string().email("Enter a valid email address."),
});

const GENERIC_SUCCESS = {
  sent: true,
  message:
    "If an eligible intern account exists for that email address, recovery instructions have been sent.",
};

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for") || "local";
    const rl = checkRateLimit(`intern-forgot:${ip}`, 8, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many recovery requests. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = ForgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email address." },
        { status: 400 }
      );
    }

    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json(
        { error: "Authentication service is not configured." },
        { status: 503 }
      );
    }

    const email = normalizeInternEmail(parsed.data.email);
    const admin = createAdminSupabaseClient();

    const { data: intern } = await admin
      .from("authorized_interns")
      .select("id, user_id, intern_id, full_name, email, authorization_status, activated_at")
      .ilike("email", email)
      .maybeSingle();

    // Prevent account enumeration for unknown or ineligible accounts
    if (
      !intern ||
      !intern.user_id ||
      ["draft", "pending_payment", "suspended", "revoked", "archived"].includes(
        intern.authorization_status
      )
    ) {
      return NextResponse.json(GENERIC_SUCCESS);
    }

    const isActivated = Boolean(intern.activated_at) || intern.authorization_status === "active";
    const purpose = isActivated ? "password_reset" : "activation";
    const nowIso = new Date().toISOString();

    await admin
      .from("account_invitations")
      .update({ revoked_at: nowIso })
      .eq("authorized_intern_id", intern.id)
      .in("purpose", isActivated ? ["password_reset"] : ["activation", "intern_activation"])
      .is("used_at", null)
      .is("revoked_at", null);

    const rawToken = generateSecureToken(32);
    const tokenHash = hashToken(rawToken);
    const ttlMs = isActivated ? 2 * 60 * 60 * 1000 : 72 * 60 * 60 * 1000;
    const expiresAt = new Date(Date.now() + ttlMs).toISOString();

    const { error: invErr } = await admin.from("account_invitations").insert({
      user_id: intern.user_id,
      intern_id: intern.intern_id || "PENDING",
      authorized_intern_id: intern.id,
      recipient_email: intern.email,
      purpose,
      token_hash: tokenHash,
      expires_at: expiresAt,
    });

    if (invErr) {
      console.error("Failed to create recovery token:", invErr.message);
      return NextResponse.json(
        { error: "Unable to initiate password recovery right now." },
        { status: 500 }
      );
    }

    const settings = await getCompanySettings();
    const configuredBase =
      process.env.INTERN_PORTAL_URL ||
      process.env.NEXT_PUBLIC_INTERN_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      request.headers.get("origin") ||
      new URL(request.url).origin;
    const baseUrl = configuredBase.replace(/\/intern\/login\/?$/, "").replace(/\/$/, "");

    const targetUrl = isActivated
      ? `${baseUrl}/intern/reset-password?token=${encodeURIComponent(rawToken)}`
      : `${baseUrl}/intern/activate?token=${encodeURIComponent(rawToken)}`;

    const subject = isActivated
      ? "Triwiilow Intern Portal — Password Recovery Link"
      : "Triwiilow Intern Portal — Complete Account Activation";

    const html = `
      <div style="font-family:Inter,Arial,sans-serif;background:#F8F9FA;padding:32px 16px;color:#171717;">
        <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E7EB;border-radius:10px;overflow:hidden;">
          <div style="height:4px;background:linear-gradient(90deg,#EA4335 25%,#4285F4 25%,#4285F4 50%,#34A853 50%,#34A853 75%,#FBBC05 75%);"></div>
          <div style="padding:28px;">
            <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#666666;">
              ${settings.company_name} &bull; ${settings.tagline}
            </p>
            <h1 style="margin:0 0 14px;font-size:20px;font-weight:700;color:#171717;">
              ${isActivated ? "Reset Your Portal Password" : "Activate Your Intern Account"}
            </h1>
            <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#374151;">
              Dear ${intern.full_name},
            </p>
            <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#374151;">
              ${
                isActivated
                  ? "We received a request to reset your Triwiilow Intern Portal password. Use the secure single-use link below (valid for 2 hours):"
                  : "Your Triwiilow Intern account has not been activated yet. Use the secure single-use link below to set your password and activate your portal access:"
              }
            </p>
            <p style="margin:20px 0;">
              <a href="${targetUrl}" style="display:inline-block;background:#4285F4;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;padding:12px 22px;border-radius:6px;">
                ${isActivated ? "Reset Portal Password" : "Activate Account & Set Password"}
              </a>
            </p>
            <p style="margin:14px 0 0;font-size:12px;color:#6B7280;">
              If you did not request this, you can safely ignore this email. Your existing password remains unchanged.
            </p>
          </div>
        </div>
      </div>
    `;

    const emailRes = await sendTransactionalEmail({
      to: intern.email,
      template: isActivated ? "intern_password_reset" : "intern_activation_welcome",
      subject,
      html,
      text: `${subject}\n\nOpen this secure link: ${targetUrl}\n`,
      idempotencyKey: `intern-recovery:${intern.id}:${Date.now()}`,
      payload: { authorized_intern_id: intern.id, purpose },
    });

    await logInternActivity({
      authorizedInternId: intern.id,
      userId: intern.user_id,
      internId: intern.intern_id,
      eventType:
        emailRes.status === "sent" || emailRes.status === "accepted_by_provider"
          ? "password_reset_requested"
          : "invitation_delivery_warning",
      title:
        emailRes.status === "sent" || emailRes.status === "accepted_by_provider"
          ? "Password recovery email sent"
          : "Password recovery email failed",
      description:
        emailRes.status === "sent" || emailRes.status === "accepted_by_provider"
          ? `Sent via ${emailRes.provider} to ${intern.email}`
          : emailRes.error || "Email delivery failed",
      actorId: intern.user_id,
      actorType: "intern",
    });

    return NextResponse.json(GENERIC_SUCCESS);
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json(
      { error: "Unable to process recovery request." },
      { status: 500 }
    );
  }
}
