import { NextResponse } from "next/server";

export const runtime = "nodejs";
import { assertApiPermission, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { generateSecureToken, hashToken } from "@/lib/ids";
import { buildBrandedEmailHtml, sendTransactionalEmail } from "@/emails/send-email";
import { brandConfig } from "@/config/brand";

export async function POST(request: Request) {
  const auth = await assertApiPermission("students.manage");
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { user_id, action } = await request.json();
  if (!user_id || !action) {
    return NextResponse.json({ error: "user_id and action required" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: intern } = await admin
    .from("intern_profiles")
    .select("*, profile:profiles(full_name, email)")
    .eq("user_id", user_id)
    .maybeSingle();

  if (!intern || !intern.profile) {
    return NextResponse.json({ error: "Intern profile not found." }, { status: 404 });
  }

  const profile = intern.profile as { full_name: string; email: string };

  if (action === "suspend" || action === "reactivate") {
    const nextStatus = action === "suspend" ? "suspended" : "active";
    await admin
      .from("intern_profiles")
      .update({ account_status: nextStatus })
      .eq("user_id", user_id);
    await admin
      .from("profiles")
      .update({ account_status: nextStatus })
      .eq("id", user_id);

    await writeAuditLog({
      actorId: auth.ctx.userId,
      action: `intern.${action}`,
      entityType: "intern_profile",
      entityId: user_id,
      updatedValues: { account_status: nextStatus },
    });

    return NextResponse.json({ ok: true });
  }

  if (action === "resend_activation" || action === "reset_password") {
    const rawToken = generateSecureToken(24);
    await admin.from("account_invitations").insert({
      user_id,
      intern_id: intern.intern_id,
      application_id: intern.application_id,
      token_hash: hashToken(rawToken),
      expires_at: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
    });

    if (action === "reset_password") {
      await admin
        .from("intern_profiles")
        .update({ must_change_password: true })
        .eq("user_id", user_id);
    }

    const activationUrl = `${brandConfig.urls.intern.replace(/\/$/, "")}/intern/activate?token=${rawToken}`;
    await sendTransactionalEmail({
      to: profile.email,
      template: "welcome",
      subject: `Intern Portal Activation Link (${intern.intern_id}) — ${brandConfig.name}`,
      html: buildBrandedEmailHtml(
        "Intern Account Activation / Password Setup",
        `<p>Hi ${profile.full_name},</p>
         <p>Use this single-use link to set your password for Intern ID <strong>${intern.intern_id}</strong>:</p>
         <p><a href="${activationUrl}" style="display:inline-block;padding:10px 18px;background:#EA4335;color:#fff;text-decoration:none;border-radius:8px;font-weight:700;">Set Password & Activate →</a></p>`
      ),
    });

    await writeAuditLog({
      actorId: auth.ctx.userId,
      action: `intern.${action}`,
      entityType: "intern_profile",
      entityId: user_id,
    });

    return NextResponse.json({ ok: true, activationUrl });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
