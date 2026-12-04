import { NextResponse } from "next/server";
import { getAuthenticatedContext, hasPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; attachmentId: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, attachmentId } = await params;
  const admin = createAdminSupabaseClient();

  const { data: attachment } = await admin
    .from("submission_attachments")
    .select("*, submission:submissions(student_id, enrollment_id)")
    .eq("id", attachmentId)
    .eq("submission_id", id)
    .maybeSingle();

  if (!attachment) {
    return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
  }

  const sub = attachment.submission as { student_id: string; enrollment_id: string } | null;
  let allowed = sub?.student_id === ctx.userId || hasPermission(ctx, "submissions.view");

  if (!allowed && sub?.enrollment_id) {
    const { data: mentorRow } = await admin
      .from("mentor_assignments")
      .select("id")
      .eq("enrollment_id", sub.enrollment_id)
      .eq("mentor_id", ctx.userId)
      .eq("is_active", true)
      .maybeSingle();
    allowed = Boolean(mentorRow);
  }

  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: signed, error } = await admin.storage
    .from(attachment.storage_bucket)
    .createSignedUrl(attachment.storage_path, 120);

  if (error || !signed?.signedUrl) {
    return NextResponse.json({ error: "Could not create download link." }, { status: 500 });
  }

  return NextResponse.redirect(signed.signedUrl);
}
