import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIpHash } from "@/lib/rate-limit";
import { generateSixDigitOtp, hashOtpCode, issueOtpChallengeCookie } from "@/lib/otp";
import { buildBrandedEmailHtml, sendTransactionalEmail } from "@/emails/send-email";
import { brandConfig } from "@/config/brand";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

const sendOtpSchema = z.object({
  channel: z.enum(["email", "sms"]).default("email"),
  target: z.string().trim().min(3),
  purpose: z.enum(["register", "login", "apply"]),
  full_name: z.string().trim().optional(),
});

export async function POST(request: Request) {
  const ipHash = getClientIpHash(request.headers);
  const ipLimit = checkRateLimit(`otp_ip:${ipHash}`, 8, 10 * 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many OTP requests. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = sendOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Provide a valid email or phone target." }, { status: 400 });
    }

    const { channel, target, purpose, full_name } = parsed.data;

    if (channel === "sms") {
      return NextResponse.json(
        {
          error:
            "Mobile SMS OTP requires an SMS gateway (Twilio / MSG91 / Supabase Phone Auth). Email OTP via Brevo SMTP / Resend is active.",
        },
        { status: 501 }
      );
    }

    const emailCheck = z.string().email().safeParse(target);
    if (!emailCheck.success) {
      return NextResponse.json({ error: "Enter a valid email address for OTP verification." }, { status: 400 });
    }

    const cleanEmail = emailCheck.data.toLowerCase();
    const targetLimit = checkRateLimit(`otp_target:${cleanEmail}`, 4, 10 * 60_000);
    if (!targetLimit.allowed) {
      return NextResponse.json(
        { error: "Too many OTP codes sent to this email. Please wait a few minutes." },
        { status: 429, headers: { "Retry-After": String(targetLimit.retryAfterSeconds) } }
      );
    }

    const otpCode = generateSixDigitOtp();
    const actionLabel =
      purpose === "register"
        ? "complete your registration"
        : purpose === "apply"
          ? "verify your campaign application"
          : "sign in to your account";

    const delivery = await sendTransactionalEmail({
      to: cleanEmail,
      template: "otp_verification",
      subject: `${otpCode} is your ${brandConfig.name} verification code`,
      html: buildBrandedEmailHtml(
        "Email Verification Code (OTP)",
        `<p>Hi${full_name ? ` ${full_name}` : ""},</p>
         <p>Use the 6-digit verification code below to ${actionLabel}:</p>
         <div style="margin:20px 0;padding:16px 24px;background:#F8F9FA;border:1px solid #E5E7EB;border-radius:10px;text-align:center;">
           <span style="font-family:monospace;font-size:32px;font-weight:800;letter-spacing:8px;color:#171717;">${otpCode}</span>
         </div>
         <p style="font-size:13px;color:#666666;">This code expires in <strong>10 minutes</strong>. Never share this code with anyone.</p>`
      ),
      payload: { purpose },
    });

    if (delivery.status !== "sent") {
      return NextResponse.json(
        { error: delivery.error || `Email provider status: ${delivery.status}` },
        { status: 502 }
      );
    }

    await issueOtpChallengeCookie({
      target: cleanEmail,
      channel: "email",
      purpose,
      code: otpCode,
    });

    if (isSupabaseAdminConfigured()) {
      const admin = createAdminSupabaseClient();
      await admin.from("otp_verifications").insert({
        channel: "email",
        target: cleanEmail,
        purpose,
        otp_hash: hashOtpCode(cleanEmail, purpose, otpCode),
        expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
      });
    }

    return NextResponse.json({
      sent: true,
      channel: "email",
      provider: delivery.provider,
      messageId: delivery.messageId,
      expiresInSeconds: 600,
    });
  } catch {
    return NextResponse.json({ error: "Invalid OTP request." }, { status: 400 });
  }
}
