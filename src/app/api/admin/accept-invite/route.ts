import { NextResponse } from "next/server";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/ids";
import { writeAuditLog } from "@/lib/auth/session";
import { z } from "zod";

const acceptSchema = z.object({
  token: z.string().min(16),
  password: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
});

export async function POST(request: Request) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const body = await request.json();
  const parsed = acceptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid token and strong password required." }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const tokenHash = hashToken(parsed.data.token);

  const { data: invite } = await admin
    .from("admin_invitations")
    .select("*")
    .eq("token_hash", tokenHash)
    .eq("status", "pending")
    .maybeSingle();

  if (!invite) {
    return NextResponse.json({ error: "Invitation token is invalid or already used." }, { status: 404 });
  }

  if (new Date(invite.expires_at).getTime() < Date.now()) {
    await admin.from("admin_invitations").update({ status: "expired" }).eq("id", invite.id);
    return NextResponse.json({ error: "Invitation token has expired." }, { status: 410 });
  }

  const { data: existingProfile } = await admin
    .from("profiles")
    .select("id")
    .eq("email", invite.email)
    .maybeSingle();

  let userId = existingProfile?.id;
  if (!userId) {
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email: invite.email,
      password: parsed.data.password,
      email_confirm: true,
      user_metadata: { full_name: invite.full_name },
    });
    if (createErr || !created.user) {
      return NextResponse.json({ error: createErr?.message || "Could not create user." }, { status: 400 });
    }
    userId = created.user.id;
  } else {
    await admin.auth.admin.updateUserById(userId, { password: parsed.data.password });
  }

  await admin
    .from("profiles")
    .update({
      full_name: invite.full_name,
      account_type: "admin",
      account_status: "active",
      email_verified_at: new Date().toISOString(),
    })
    .eq("id", userId);

  await admin
    .from("user_roles")
    .upsert({ user_id: userId, role_id: invite.role_id, assigned_by: invite.invited_by }, { onConflict: "user_id,role_id" });

  await admin
    .from("admin_invitations")
    .update({ status: "accepted", accepted_at: new Date().toISOString() })
    .eq("id", invite.id);

  await writeAuditLog({
    actorId: userId,
    action: "admin.invitation_accepted",
    entityType: "admin_invitation",
    entityId: invite.id,
  });

  return NextResponse.json({ ok: true });
}
