import { NextResponse } from "next/server";
import { assertApiPermission, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function PATCH(request: Request) {
  const auth = await assertApiPermission("enrollments.manage");
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await request.json();
  const { enrollment_id, status, official_start_date, scheduled_end_date, admin_restriction, restriction_reason, mentor_id } = body;

  if (!enrollment_id) {
    return NextResponse.json({ error: "enrollment_id is required" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: existing } = await admin
    .from("enrollments")
    .select("*")
    .eq("id", enrollment_id)
    .maybeSingle();

  if (!existing) return NextResponse.json({ error: "Enrollment not found" }, { status: 404 });

  if (mentor_id) {
    const { error: mentorErr } = await admin
      .from("mentor_assignments")
      .upsert(
        {
          mentor_id,
          student_id: existing.student_id,
          enrollment_id: existing.id,
          assigned_by: auth.ctx.userId,
          is_active: true,
        },
        { onConflict: "mentor_id,enrollment_id" }
      );
    if (mentorErr) return NextResponse.json({ error: mentorErr.message }, { status: 500 });

    await writeAuditLog({
      actorId: auth.ctx.userId,
      action: "enrollment.mentor_assigned",
      entityType: "enrollment",
      entityId: existing.id,
      updatedValues: { mentor_id },
    });

    return NextResponse.json({ ok: true });
  }

  const updates: Record<string, unknown> = {};
  if (status) updates.status = status;
  if (official_start_date) updates.official_start_date = official_start_date;
  if (scheduled_end_date) updates.scheduled_end_date = scheduled_end_date;
  if (typeof admin_restriction === "boolean") updates.admin_restriction = admin_restriction;
  if (restriction_reason !== undefined) updates.restriction_reason = restriction_reason;

  const { data: updated, error } = await admin
    .from("enrollments")
    .update(updates)
    .eq("id", enrollment_id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await admin.rpc("recalculate_enrollment_progress", { target_enrollment_id: enrollment_id });

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: "enrollment.updated",
    entityType: "enrollment",
    entityId: enrollment_id,
    previousValues: {
      status: existing.status,
      official_start_date: existing.official_start_date,
      scheduled_end_date: existing.scheduled_end_date,
      admin_restriction: existing.admin_restriction,
    },
    updatedValues: updates,
  });

  return NextResponse.json({ enrollment: updated });
}
