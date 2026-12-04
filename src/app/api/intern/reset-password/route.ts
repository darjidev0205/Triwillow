import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/ids";
import { writeAuditLog } from "@/lib/auth/session";
import { logInternActivity } from "@/services/authorized-intern-service";

export const dynamic = "force-dynamic";

const ResetSchema = z
  .object({
    token: z.string().min(16),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
      .regex(/[0-9]/, "Password must include at least one number."),
    confirm_password: z.string(),
  })
  .refine((d) => d.password === d.confirm_password, {
    message: "Passwords do not match.",
    path: ["confirm_password"],
  });

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = ResetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid password reset input." },
        { status: 400 }
      );
    }

    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json(
        { error: "Authentication service is not configured." },
        { status: 503 }
      );
    }

    const admin = createAdminSupabaseClient();
    const tokenHash = hashToken(parsed.data.token.trim());

    const { data: invite } = await admin
      .from("account_invitations")
      .select("*")
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (!invite || invite.purpose !== "password_reset") {
      return NextResponse.json({ error: "Invalid password reset token." }, { status: 400 });
    }

    if (invite.revoked_at) {
      return NextResponse.json(
        { error: "This password reset link has been superseded." },
        { status: 410 }
      );
    }

    if (invite.used_at) {
      return NextResponse.json(
        { error: "This password reset link has already been used." },
        { status: 410 }
      );
    }

    if (new Date(invite.expires_at).getTime() < Date.now()) {
      return NextResponse.json(
        { error: "Password reset link has expired. Please request a new one." },
        { status: 410 }
      );
    }

    const authIntern = invite.authorized_intern_id
      ? (
          await admin
            .from("authorized_interns")
            .select("id, user_id, intern_id, authorization_status, activated_at")
            .eq("id", invite.authorized_intern_id)
            .maybeSingle()
        ).data
      : null;

    if (
      authIntern &&
      ["suspended", "revoked", "archived"].includes(authIntern.authorization_status)
    ) {
      return NextResponse.json(
        { error: "This intern account is suspended or revoked." },
        { status: 403 }
      );
    }

    const targetUserId = invite.user_id || authIntern?.user_id;
    if (!targetUserId) {
      return NextResponse.json({ error: "Account not found for token." }, { status: 400 });
    }

    const nowIso = new Date().toISOString();
    const { data: claimed, error: claimErr } = await admin
      .from("account_invitations")
      .update({ used_at: nowIso })
      .eq("id", invite.id)
      .is("used_at", null)
      .is("revoked_at", null)
      .select("id")
      .maybeSingle();

    if (claimErr || !claimed) {
      return NextResponse.json(
        { error: "This password reset link has already been consumed." },
        { status: 410 }
      );
    }

    const { error: pwErr } = await admin.auth.admin.updateUserById(targetUserId, {
      password: parsed.data.password,
      email_confirm: true,
    });

    if (pwErr) {
      await admin
        .from("account_invitations")
        .update({ used_at: null })
        .eq("id", invite.id);
      return NextResponse.json({ error: pwErr.message }, { status: 500 });
    }

    // Revoke existing sessions if supported
    try {
      await admin.auth.admin.signOut(targetUserId, "global");
    } catch {
      // Non-fatal if session revocation is unsupported in current Auth version
    }

    await Promise.all([
      admin
        .from("intern_profiles")
        .update({
          status: "active",
          must_change_password: false,
          password_changed_at: nowIso,
          activated_at: authIntern?.activated_at ?? nowIso,
        })
        .eq("user_id", targetUserId),
      authIntern
        ? admin
            .from("authorized_interns")
            .update({
              authorization_status: "active",
              activated_at: authIntern.activated_at ?? nowIso,
            })
            .eq("id", authIntern.id)
        : Promise.resolve(),
    ]);

    if (authIntern) {
      await logInternActivity({
        authorizedInternId: authIntern.id,
        userId: targetUserId,
        internId: authIntern.intern_id,
        eventType: "password_reset_completed",
        title: "Portal password reset completed",
        description: "Intern updated their portal password via recovery link.",
        actorId: targetUserId,
        actorType: "intern",
      });
    }

    await writeAuditLog({
      actorId: targetUserId,
      action: "intern.password_reset_completed",
      entityType: "authorized_intern",
      entityId: authIntern?.id ?? targetUserId,
    });

    return NextResponse.json({
      reset: true,
      redirectTo: "/intern/login",
    });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json(
      { error: "Unable to update password right now." },
      { status: 500 }
    );
  }
}
