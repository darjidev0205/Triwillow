import { NextResponse } from "next/server";
import { assertActiveInternApi } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { evaluateProgramCompletionEligibility } from "@/services/phase4-completion-service";

export async function GET() {
  const auth = await assertActiveInternApi();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminSupabaseClient();
  const { data: enrollment } = await admin
    .from("enrollments")
    .select(
      "id, domain_id, status, completion_status, official_start_date, scheduled_end_date, actual_completion_date, completion_approval_date, certificate_eligible, domain:domains(name, slug, accent_color), program:programs(title)"
    )
    .eq("student_id", auth.ctx.userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!enrollment) {
    return NextResponse.json({ error: "No active enrollment found." }, { status: 404 });
  }

  const [report, { data: completion }, { data: history }, { data: extensions }, { data: authIntern }] =
    await Promise.all([
      evaluateProgramCompletionEligibility(enrollment.id),
      admin.from("program_completions").select("*").eq("enrollment_id", enrollment.id).maybeSingle(),
      admin
        .from("completion_status_history")
        .select("*")
        .eq("enrollment_id", enrollment.id)
        .order("created_at", { ascending: false })
        .limit(20),
      admin
        .from("enrollment_extensions")
        .select("*")
        .eq("enrollment_id", enrollment.id)
        .order("created_at", { ascending: false }),
      admin
        .from("authorized_interns")
        .select("intern_id, full_name, email, batch_name")
        .eq("user_id", auth.ctx.userId)
        .maybeSingle(),
    ]);

  return NextResponse.json({
    enrollment,
    authIntern,
    report,
    completion,
    history: history ?? [],
    extensions: extensions ?? [],
  });
}
