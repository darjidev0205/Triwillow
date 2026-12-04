import { NextResponse } from "next/server";
import { assertApiPermission, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { adminInviteSchema } from "@/validators/admin";
import { generateSecureToken, hashToken } from "@/lib/ids";
import { buildBrandedEmailHtml, sendTransactionalEmail } from "@/emails/send-email";
import { brandConfig } from "@/config/brand";

export async function POST(request: Request) {
  const auth = await assertApiPermission("team.manage");
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await request.json();
  const parsed = adminInviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const rawToken = generateSecureToken(24);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

  const { data: invite, error } = await admin
    .from("admin_invitations")
    .insert({
      email: parsed.data.email.toLowerCase(),
      full_name: parsed.data.full_name,
      role_id: parsed.data.role_id,
      token_hash: tokenHash,
      invited_by: auth.ctx.userId,
      status: "pending",
      expires_at: expiresAt,
    })
    .select("*, role:roles(name)")
    .single();

  if (error || !invite) {
    return NextResponse.json({ error: error?.message || "Failed to create invitation." }, { status: 500 });
  }

  const inviteUrl = `${brandConfig.domain.replace(/\/$/, "")}/accept-invite?token=${rawToken}`;

  const emailResult = await sendTransactionalEmail({
    to: parsed.data.email,
    template: "admin_invitation",
    subject: `Administrator Invitation — ${brandConfig.name}`,
    idempotencyKey: `invite:${invite.id}`,
    html: buildBrandedEmailHtml(
      "Administrator Invitation",
      `<p>Hi ${parsed.data.full_name},</p>
       <p>You have been invited to join ${brandConfig.name} as <strong>${(invite.role as { name: string } | null)?.name ?? "Administrator"}</strong>.</p>
       <p><a href="${inviteUrl}" style="display:inline-block;padding:10px 18px;background:#EA4335;color:#fff;text-decoration:none;border-radius:8px;font-weight:700;">Accept Invitation</a></p>
       <p>This secure invitation expires in 48 hours.</p>`
    ),
  });

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: "admin.invited",
    entityType: "admin_invitation",
    entityId: invite.id,
    updatedValues: { email: parsed.data.email, role_id: parsed.data.role_id },
  });

  return NextResponse.json({
    invitation: invite,
    emailStatus: emailResult.status,
    // Expose link only to the inviting Super Admin in response so they can share if email isn't configured
    inviteUrl: emailResult.status !== "sent" ? inviteUrl : undefined,
  }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await assertApiPermission("team.manage");
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { user_id, action, role_id } = await request.json();
  if (!user_id || !action) {
    return NextResponse.json({ error: "user_id and action required" }, { status: 400 });
  }

  // Prevent administrators from escalating their own permissions
  if (user_id === auth.ctx.userId && action === "assign_role") {
    return NextResponse.json(
      { error: "Administrators cannot modify or escalate their own roles." },
      { status: 403 }
    );
  }

  const admin = createAdminSupabaseClient();

  if (action === "suspend" || action === "reactivate") {
    const newStatus = action === "suspend" ? "suspended" : "active";
    const { error } = await admin
      .from("profiles")
      .update({ account_status: newStatus })
      .eq("id", user_id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await writeAuditLog({
      actorId: auth.ctx.userId,
      action: `admin.${action}`,
      entityType: "profile",
      entityId: user_id,
      updatedValues: { account_status: newStatus },
    });

    return NextResponse.json({ ok: true });
  }

  if (action === "assign_role" && role_id) {
    if (!auth.ctx.isSuperAdmin && !auth.ctx.permissions.has("roles.manage")) {
      return NextResponse.json({ error: "Requires roles.manage permission." }, { status: 403 });
    }
    await admin.from("user_roles").delete().eq("user_id", user_id);
    const { error } = await admin.from("user_roles").insert({
      user_id,
      role_id,
      assigned_by: auth.ctx.userId,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await writeAuditLog({
      actorId: auth.ctx.userId,
      action: "admin.role_changed",
      entityType: "profile",
      entityId: user_id,
      updatedValues: { role_id },
    });

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
