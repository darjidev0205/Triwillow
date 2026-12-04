import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { hashToken } from "@/lib/ids";
import { writeAuditLog, createNotification } from "@/lib/auth/session";
import {
  internActivateCompleteSchema,
  normalizeInternEmail,
} from "@/validators/intern-phase1";
import { logInternActivity } from "@/services/authorized-intern-service";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = internActivateCompleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid activation input." },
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
    const tokenHash = hashToken(parsed.data.token);
    const submittedEmail = normalizeInternEmail(parsed.data.email);

    const { data: invite } = await admin
      .from("account_invitations")
      .select("*")
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (!invite) {
      return NextResponse.json({ error: "Invalid activation token." }, { status: 400 });
    }

    if (invite.purpose === "password_reset") {
      return NextResponse.json(
        { error: "Password reset tokens must be used on /intern/reset-password." },
        { status: 400 }
      );
    }

    if (invite.revoked_at) {
      return NextResponse.json(
        { error: "This activation link has been superseded. Please use your latest invite." },
        { status: 410 }
      );
    }

    if (invite.used_at) {
      return NextResponse.json(
        { error: "This activation link has already been used. Please sign in directly." },
        { status: 410 }
      );
    }

    if (new Date(invite.expires_at).getTime() < Date.now()) {
      return NextResponse.json(
        { error: "Activation link expired. Ask your program administrator to resend an invite." },
        { status: 410 }
      );
    }

    // Verify ownership of the invited email address
    const expectedEmail = invite.recipient_email
      ? normalizeInternEmail(invite.recipient_email)
      : null;
    if (expectedEmail && expectedEmail !== submittedEmail) {
      return NextResponse.json(
        { error: "Entered email address does not match the authorized candidate invitation." },
        { status: 403 }
      );
    }

    const authIntern = invite.authorized_intern_id
      ? (
          await admin
            .from("authorized_interns")
            .select("*")
            .eq("id", invite.authorized_intern_id)
            .maybeSingle()
        ).data
      : null;

    if (
      authIntern &&
      ["suspended", "revoked", "archived"].includes(authIntern.authorization_status)
    ) {
      return NextResponse.json(
        { error: "This candidate authorization is suspended or revoked." },
        { status: 403 }
      );
    }

    const targetUserId = invite.user_id || authIntern?.user_id;
    if (!targetUserId) {
      return NextResponse.json(
        { error: "Provisioned auth account not found for this invitation." },
        { status: 400 }
      );
    }

    const { data: authUserRecord } = await admin
      .from("profiles")
      .select("email")
      .eq("id", targetUserId)
      .maybeSingle();

    if (
      authUserRecord?.email &&
      normalizeInternEmail(authUserRecord.email) !== submittedEmail
    ) {
      return NextResponse.json(
        { error: "Email verification failed against candidate profile." },
        { status: 403 }
      );
    }

    // Single-use atomic claim before updating password
    const nowIso = new Date().toISOString();
    const { data: claimedInvite, error: claimErr } = await admin
      .from("account_invitations")
      .update({ used_at: nowIso })
      .eq("id", invite.id)
      .is("used_at", null)
      .is("revoked_at", null)
      .select("id")
      .maybeSingle();

    if (claimErr || !claimedInvite) {
      return NextResponse.json(
        { error: "This activation link has already been consumed." },
        { status: 410 }
      );
    }

    const { error: pwError } = await admin.auth.admin.updateUserById(targetUserId, {
      password: parsed.data.password,
      email_confirm: true,
    });
    if (pwError) {
      // Safe rollback so transient Auth error does not burn the token
      await admin
        .from("account_invitations")
        .update({ used_at: null })
        .eq("id", invite.id);
      return NextResponse.json({ error: pwError.message }, { status: 500 });
    }

    await Promise.all([
      admin
        .from("profiles")
        .update({
          account_status: "active",
          email_verified_at: nowIso,
          consent_terms: true,
          consent_privacy: true,
          last_login_at: nowIso,
        })
        .eq("id", targetUserId),
      admin
        .from("intern_profiles")
        .update({
          status: "active",
          must_change_password: false,
          activated_at: nowIso,
          password_changed_at: nowIso,
          first_login_at: authIntern?.first_login_at ?? nowIso,
          last_login_at: nowIso,
        })
        .eq("user_id", targetUserId),
      authIntern
        ? admin
            .from("authorized_interns")
            .update({
              authorization_status: "active",
              invitation_status: "accepted",
              activated_at: authIntern.activated_at ?? nowIso,
              first_login_at: authIntern.first_login_at ?? nowIso,
              last_login_at: nowIso,
            })
            .eq("id", authIntern.id)
        : Promise.resolve(),
      authIntern
        ? admin
            .from("enrollments")
            .update({ status: "active" })
            .eq("authorized_intern_id", authIntern.id)
            .in("status", ["pending_activation", "not_started"])
        : Promise.resolve(),
    ]);

    // Auto sign-in immediately after password setup
    const supabase = await createServerSupabaseClient();
    await supabase.auth.signInWithPassword({
      email: authUserRecord?.email || submittedEmail,
      password: parsed.data.password,
    });

    if (authIntern) {
      await logInternActivity({
        authorizedInternId: authIntern.id,
        userId: targetUserId,
        internId: authIntern.intern_id,
        eventType: "email_verified",
        title: "Email verified via activation link",
        description: `Verified ownership of ${submittedEmail}`,
        actorId: targetUserId,
        actorType: "intern",
      });
      await logInternActivity({
        authorizedInternId: authIntern.id,
        userId: targetUserId,
        internId: authIntern.intern_id,
        eventType:
          invite.purpose === "password_reset"
            ? "password_reset_completed"
            : "account_activated",
        title:
          invite.purpose === "password_reset"
            ? "Portal password updated"
            : "Account activated & password created",
        description: "Intern can now access the private Triwiilow Intern Portal.",
        actorId: targetUserId,
        actorType: "intern",
      });
    }

    await createNotification({
      userId: targetUserId,
      eventType: "account_activated",
      title: "Welcome to Triwiilow Intern Portal",
      message: "Your email is verified and your portal access is now active.",
      linkUrl: "/intern/dashboard",
    });

    await writeAuditLog({
      actorId: targetUserId,
      action:
        invite.purpose === "password_reset"
          ? "intern.password_reset_completed"
          : "intern.account_activated",
      entityType: "authorized_intern",
      entityId: authIntern?.id ?? targetUserId,
      updatedValues: { email: submittedEmail, intern_id: authIntern?.intern_id ?? null },
    });

    return NextResponse.json({
      activated: true,
      internId: authIntern?.intern_id ?? null,
      redirectTo: "/intern/dashboard",
    });
  } catch (err) {
    console.error("Activation error:", err);
    return NextResponse.json(
      { error: "Unable to complete activation. Please try again or contact support." },
      { status: 500 }
    );
  }
}
