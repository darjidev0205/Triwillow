import { NextResponse } from "next/server";

export const runtime = "nodejs";
import { assertApiPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { patchAuthorizedInternSchema } from "@/validators/intern-phase1";
import { updateAuthorizedInternAction } from "@/services/authorized-intern-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await assertApiPermission("students.view");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const admin = createAdminSupabaseClient();

  const { data: intern, error } = await admin
    .from("authorized_interns")
    .select("*, domain:domains(id, name, slug, accent_color, default_duration_days)")
    .eq("id", id)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!intern) return NextResponse.json({ error: "Authorized intern not found." }, { status: 404 });

  const [
    { data: payments },
    { data: domainHistory },
    { data: activityLogs },
    { data: enrollment },
    { data: emailEvents },
    { data: certDownloads },
  ] = await Promise.all([
    admin
      .from("payment_records")
      .select("*")
      .eq("authorized_intern_id", id)
      .order("created_at", { ascending: false }),
    admin
      .from("domain_change_history")
      .select(
        "*, previous_domain:domains!domain_change_history_previous_domain_id_fkey(name), new_domain:domains!domain_change_history_new_domain_id_fkey(name)"
      )
      .eq("authorized_intern_id", id)
      .order("created_at", { ascending: false }),
    admin
      .from("intern_activity_logs")
      .select("*")
      .eq("authorized_intern_id", id)
      .order("created_at", { ascending: false })
      .limit(100),
    admin
      .from("enrollments")
      .select("*")
      .eq("authorized_intern_id", id)
      .maybeSingle(),
    admin
      .from("email_events")
      .select("id, subject, template_name, status, provider_message_id, last_error, created_at")
      .ilike("recipient_email", intern.email)
      .order("created_at", { ascending: false })
      .limit(20),
    admin
      .from("certificate_download_events")
      .select("*")
      .eq("authorized_intern_id", id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  return NextResponse.json({
    intern,
    payments: payments ?? [],
    domainHistory: domainHistory ?? [],
    activityLogs: activityLogs ?? [],
    enrollment: enrollment ?? null,
    emailEvents: emailEvents ?? [],
    certificateDownloads: certDownloads ?? [],
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await assertApiPermission("students.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchAuthorizedInternSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload." },
        { status: 400 }
      );
    }

    const origin = new URL(request.url).origin;
    const result = await updateAuthorizedInternAction({
      id,
      payload: parsed.data,
      actorId: auth.ctx.userId,
      origin,
    });
    return NextResponse.json(result);
  } catch (err) {
    const status = (err as { status?: number })?.status ?? 500;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update authorized intern." },
      { status }
    );
  }
}
