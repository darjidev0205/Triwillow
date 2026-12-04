import { NextResponse } from "next/server";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { writeAuditLog } from "@/lib/auth/session";
import { internEmailLoginSchema, normalizeInternEmail } from "@/validators/intern-phase1";
import { checkRateLimit, getClientIpHash } from "@/lib/rate-limit";
import { logInternActivity } from "@/services/authorized-intern-service";

const GENERIC_LOGIN_ERROR =
  "Unable to sign in. Please check your credentials or contact your program administrator.";

export async function POST(request: Request) {
  try {
    const ipHash = getClientIpHash(request.headers);
    const rate = checkRateLimit(`intern-login:${ipHash}`, 15, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many sign-in attempts. Please wait ${rate.retryAfterSeconds}s and try again.` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = internEmailLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || GENERIC_LOGIN_ERROR },
        { status: 400 }
      );
    }

    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json(
        { error: "Authentication service is temporarily unavailable." },
        { status: 503 }
      );
    }

    const admin = createAdminSupabaseClient();
    const rawIdentifier = parsed.data.email.trim();
    const looksLikeInternId = /^TRW-\d{4}-\d+$/i.test(rawIdentifier);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let authRecord: Record<string, any> | null = null;
    if (looksLikeInternId) {
      const { data } = await admin
        .from("authorized_interns")
        .select("*")
        .eq("intern_id", rawIdentifier.toUpperCase())
        .maybeSingle();
      authRecord = data;
    } else {
      const normalized = normalizeInternEmail(rawIdentifier);
      const { data } = await admin
        .from("authorized_interns")
        .select("*")
        .ilike("email", normalized)
        .maybeSingle();
      authRecord = data;
    }

    if (
      !authRecord ||
      !authRecord.user_id ||
      ["draft", "pending_payment", "suspended", "revoked", "archived"].includes(
        authRecord.authorization_status
      )
    ) {
      return NextResponse.json({ error: GENERIC_LOGIN_ERROR }, { status: 401 });
    }

    // Verify account is activated (or was already provisioned with active password)
    if (!authRecord.activated_at && authRecord.authorization_status !== "active") {
      return NextResponse.json({ error: GENERIC_LOGIN_ERROR }, { status: 401 });
    }

    const { data: profile } = await admin
      .from("profiles")
      .select("id, email, account_status, account_type")
      .eq("id", authRecord.user_id)
      .maybeSingle();

    if (!profile || profile.account_type !== "student" || profile.account_status === "suspended") {
      return NextResponse.json({ error: GENERIC_LOGIN_ERROR }, { status: 401 });
    }

    const { data: internProfile } = await admin
      .from("intern_profiles")
      .select("id, status, must_change_password")
      .eq("user_id", authRecord.user_id)
      .maybeSingle();

    if (
      internProfile &&
      ["suspended", "revoked", "terminated", "archived"].includes(internProfile.status)
    ) {
      return NextResponse.json({ error: GENERIC_LOGIN_ERROR }, { status: 401 });
    }

    const supabase = await createServerSupabaseClient();
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: profile.email,
      password: parsed.data.password,
    });

    if (signInError || !signInData.user) {
      return NextResponse.json({ error: GENERIC_LOGIN_ERROR }, { status: 401 });
    }

    const nowIso = new Date().toISOString();
    const isFirstLogin = !authRecord.first_login_at;

    await Promise.all([
      admin
        .from("authorized_interns")
        .update({
          first_login_at: authRecord.first_login_at ?? nowIso,
          last_login_at: nowIso,
        })
        .eq("id", authRecord.id),
      admin
        .from("intern_profiles")
        .update({
          first_login_at: authRecord.first_login_at ?? nowIso,
          last_login_at: nowIso,
        })
        .eq("user_id", authRecord.user_id),
      admin.from("profiles").update({ last_login_at: nowIso }).eq("id", authRecord.user_id),
    ]);

    await logInternActivity({
      authorizedInternId: authRecord.id,
      userId: authRecord.user_id,
      internId: authRecord.intern_id,
      eventType: isFirstLogin ? "first_login" : "login_success",
      title: isFirstLogin ? "First portal login completed" : "Signed in to Intern Portal",
      description: `Signed in using ${profile.email}`,
      actorId: authRecord.user_id,
      actorType: "intern",
    });

    await writeAuditLog({
      actorId: authRecord.user_id,
      action: "intern.login_success",
      entityType: "authorized_intern",
      entityId: authRecord.id,
      updatedValues: {
        intern_id: authRecord.intern_id,
        first_login: isFirstLogin,
        remember_me: Boolean(parsed.data.remember_me),
      },
    });

    return NextResponse.json({
      ok: true,
      internId: authRecord.intern_id,
      mustChangePassword: Boolean(internProfile?.must_change_password),
      redirectTo: internProfile?.must_change_password
        ? "/intern/change-password"
        : "/intern/dashboard",
    });
  } catch (err) {
    console.error("Intern login error:", err);
    return NextResponse.json({ error: GENERIC_LOGIN_ERROR }, { status: 500 });
  }
}
