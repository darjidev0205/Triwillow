import { NextResponse } from "next/server";
import { getAuthenticatedContext, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { profileUpdateSchema } from "@/validators/auth";

export async function PATCH(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: updated, error } = await admin
    .from("profiles")
    .update({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone || null,
      college: parsed.data.college || null,
      course: parsed.data.course || null,
      academic_year: parsed.data.academic_year || null,
      country: parsed.data.country || null,
      bio: parsed.data.bio || null,
      github_url: parsed.data.github_url || null,
      linkedin_url: parsed.data.linkedin_url || null,
      portfolio_url: parsed.data.portfolio_url || null,
      consent_certificate_public_name:
        parsed.data.consent_certificate_public_name ?? ctx.profile.consent_certificate_public_name,
    })
    .eq("id", ctx.userId)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ profile: updated });
}

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { action } = await request.json();
  if (action !== "request_deletion") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  await admin
    .from("profiles")
    .update({
      account_status: "pending_deletion",
      deletion_requested_at: new Date().toISOString(),
    })
    .eq("id", ctx.userId);

  await writeAuditLog({
    actorId: ctx.userId,
    action: "student.deletion_requested",
    entityType: "profile",
    entityId: ctx.userId,
  });

  return NextResponse.json({ ok: true });
}
