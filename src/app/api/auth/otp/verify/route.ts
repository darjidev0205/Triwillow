import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyOtpChallengeCookie } from "@/lib/otp";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { writeAuditLog } from "@/lib/auth/session";

const verifyOtpSchema = z.object({
  email: z.string().trim().email(),
  purpose: z.enum(["register", "login", "apply"]),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit numeric OTP code"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = verifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid OTP input." },
        { status: 400 }
      );
    }

    const cleanEmail = parsed.data.email.toLowerCase();
    const result = await verifyOtpChallengeCookie({
      target: cleanEmail,
      purpose: parsed.data.purpose,
      code: parsed.data.code,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    if (parsed.data.purpose === "register" || parsed.data.purpose === "apply") {
      return NextResponse.json({ verified: true, purpose: parsed.data.purpose });
    }

    // For login OTP: establish real Supabase session if Supabase is configured
    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json({
        verified: true,
        purpose: "login",
        supabaseConfigured: false,
        message:
          "Email OTP verified via Resend! Connect Supabase credentials in .env.local to establish persistent portal sessions.",
      });
    }

    const admin = createAdminSupabaseClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("id, account_type, account_status")
      .eq("email", cleanEmail)
      .maybeSingle();

    if (!profile) {
      return NextResponse.json(
        { error: "No account found for this email. Please register first." },
        { status: 404 }
      );
    }

    if (profile.account_status === "suspended") {
      return NextResponse.json({ error: "This account is suspended." }, { status: 403 });
    }

    if (profile.account_type === "student") {
      const { data: authIntern } = await admin
        .from("authorized_interns")
        .select("id, authorization_status, activated_at")
        .eq("user_id", profile.id)
        .maybeSingle();

      if (
        !authIntern ||
        !["active", "invited", "approved"].includes(authIntern.authorization_status)
      ) {
        return NextResponse.json(
          { error: "Intern portal access requires administrator authorization." },
          { status: 403 }
        );
      }
    }

    const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email: cleanEmail,
    });

    if (linkErr || !linkData?.properties?.hashed_token) {
      return NextResponse.json(
        { error: linkErr?.message || "Could not establish login session." },
        { status: 500 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const { error: sessionErr } = await supabase.auth.verifyOtp({
      type: "magiclink",
      token_hash: linkData.properties.hashed_token,
    });

    if (sessionErr) {
      return NextResponse.json({ error: sessionErr.message }, { status: 500 });
    }

    await admin
      .from("profiles")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", profile.id);

    if (profile.account_type === "admin") {
      await writeAuditLog({
        actorId: profile.id,
        action: "admin.otp_login",
        entityType: "profile",
        entityId: profile.id,
      });
    }

    return NextResponse.json({
      verified: true,
      purpose: "login",
      supabaseConfigured: true,
      redirectTo: profile.account_type === "admin" ? "/admin/dashboard" : "/intern/dashboard",
    });
  } catch {
    return NextResponse.json({ error: "Invalid verification request." }, { status: 400 });
  }
}
