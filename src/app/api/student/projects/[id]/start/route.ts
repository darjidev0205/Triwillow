import { NextResponse } from "next/server";
import { assertActiveInternApi } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await assertActiveInternApi();
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const ctx = auth.ctx;

  const { id } = await params;
  const admin = createAdminSupabaseClient();

  const { data: ep } = await admin
    .from("enrollment_projects")
    .select("*, enrollment:enrollments(status)")
    .eq("id", id)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  if (!ep) {
    return NextResponse.json({ error: "Project enrollment record not found." }, { status: 404 });
  }

  const enrollmentStatus = (ep.enrollment as { status?: string } | null)?.status;
  if (!enrollmentStatus || !["active", "completed"].includes(enrollmentStatus)) {
    return NextResponse.json(
      { error: "Enrollment is not currently active." },
      { status: 400 }
    );
  }

  if (ep.status !== "available") {
    return NextResponse.json({ enrollmentProject: ep });
  }

  const { data: updated, error } = await admin
    .from("enrollment_projects")
    .update({
      status: "in_progress",
      started_at: new Date().toISOString(),
    })
    .eq("id", ep.id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ enrollmentProject: updated });
}
