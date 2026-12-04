import { NextResponse } from "next/server";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/ids";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token")?.trim();

  if (!token || token.length < 16) {
    return NextResponse.json(
      { valid: false, error: "Invalid password reset link." },
      { status: 400, headers: NO_STORE }
    );
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { valid: false, error: "Authentication service is not configured." },
      { status: 503, headers: NO_STORE }
    );
  }

  const admin = createAdminSupabaseClient();
  const tokenHash = hashToken(token);

  const { data: invite } = await admin
    .from("account_invitations")
    .select("*")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (!invite) {
    return NextResponse.json(
      { valid: false, error: "This password reset link is invalid or does not exist." },
      { status: 404, headers: NO_STORE }
    );
  }

  if (invite.purpose !== "password_reset") {
    return NextResponse.json(
      {
        valid: false,
        error: "This token is for account activation, not password reset. Please use /intern/activate.",
      },
      { status: 400, headers: NO_STORE }
    );
  }

  if (invite.revoked_at) {
    return NextResponse.json(
      { valid: false, error: "This password reset link has been superseded. Request a new one." },
      { status: 410, headers: NO_STORE }
    );
  }

  if (invite.used_at) {
    return NextResponse.json(
      { valid: false, error: "This password reset link has already been used." },
      { status: 410, headers: NO_STORE }
    );
  }

  if (new Date(invite.expires_at).getTime() < Date.now()) {
    return NextResponse.json(
      { valid: false, error: "This password reset link has expired. Request a new one." },
      { status: 410, headers: NO_STORE }
    );
  }

  if (invite.authorized_intern_id) {
    const { data: authIntern } = await admin
      .from("authorized_interns")
      .select("authorization_status")
      .eq("id", invite.authorized_intern_id)
      .maybeSingle();

    if (
      !authIntern ||
      ["suspended", "revoked", "archived"].includes(authIntern.authorization_status)
    ) {
      return NextResponse.json(
        { valid: false, error: "This intern account is suspended or revoked." },
        { status: 403, headers: NO_STORE }
      );
    }
  }

  return NextResponse.json(
    { valid: true, expiresAt: invite.expires_at },
    { headers: NO_STORE }
  );
}
