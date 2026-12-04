import { NextResponse } from "next/server";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/ids";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token")?.trim();

  if (!token || token.length < 16) {
    return NextResponse.json({ valid: false, error: "Invalid activation link." }, { status: 400 });
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { valid: false, error: "Authentication service is not configured." },
      { status: 503 }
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
      { valid: false, error: "This activation link is invalid or does not exist." },
      { status: 404, headers: NO_STORE_HEADERS }
    );
  }

  if (invite.purpose === "password_reset") {
    return NextResponse.json(
      {
        valid: false,
        error: "This is a password recovery link. Please open it on the Reset Password page.",
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (invite.revoked_at) {
    return NextResponse.json(
      {
        valid: false,
        error: "This activation link has been superseded by a newer invite. Please use the latest email.",
      },
      { status: 410, headers: NO_STORE_HEADERS }
    );
  }

  if (invite.used_at) {
    return NextResponse.json(
      {
        valid: false,
        error: "This activation link has already been used. Please sign in at /intern/login.",
      },
      { status: 410, headers: NO_STORE_HEADERS }
    );
  }

  if (new Date(invite.expires_at).getTime() < Date.now()) {
    return NextResponse.json(
      {
        valid: false,
        error: "This activation link has expired. Ask your program administrator for a new invite.",
      },
      { status: 410 }
    );
  }

  let candidateSummary: Record<string, unknown> | null = null;
  if (invite.authorized_intern_id) {
    const { data: authIntern } = await admin
      .from("authorized_interns")
      .select(
        "id, full_name, email, intern_id, authorization_status, program_duration_days, official_start_date, scheduled_end_date, domain:domains(name)"
      )
      .eq("id", invite.authorized_intern_id)
      .maybeSingle();

    if (
      !authIntern ||
      ["suspended", "revoked", "archived"].includes(authIntern.authorization_status)
    ) {
      return NextResponse.json(
        {
          valid: false,
          error: "This intern authorization is no longer active. Contact your program administrator.",
        },
        { status: 403 }
      );
    }

    const domainObj = Array.isArray(authIntern.domain)
      ? authIntern.domain[0]
      : authIntern.domain;

    candidateSummary = {
      full_name: authIntern.full_name,
      email: authIntern.email,
      intern_id: authIntern.intern_id,
      domain_name: (domainObj as { name?: string } | null)?.name ?? "Assigned Track",
      duration_days: authIntern.program_duration_days,
      start_date: authIntern.official_start_date,
      end_date: authIntern.scheduled_end_date,
    };
  }

  return NextResponse.json(
    {
      valid: true,
      purpose: invite.purpose ?? "activation",
      expiresAt: invite.expires_at,
      candidate: candidateSummary,
    },
    { headers: NO_STORE_HEADERS }
  );
}
