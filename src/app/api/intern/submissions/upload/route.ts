import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { resolveInternWorkspaceContext } from "@/services/phase2-intern-workspace";
import {
  getEffectiveSubmissionConfig,
  validateAttachmentUpload,
} from "@/services/phase3-submission-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const attachmentId = searchParams.get("attachmentId");
  if (!attachmentId) {
    return NextResponse.json({ error: "Missing attachmentId" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: att } = await admin
    .from("submission_attachments")
    .select("*")
    .eq("id", attachmentId)
    .maybeSingle();

  if (!att) return NextResponse.json({ error: "Attachment not found" }, { status: 404 });

  const isActiveAdmin =
    ctx.profile.account_type === "admin" && ctx.profile.account_status === "active";
  if (att.student_id !== ctx.userId && !isActiveAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: signed, error } = await admin.storage
    .from(att.storage_bucket || "submissions")
    .createSignedUrl(att.storage_path, 300);

  if (error || !signed) {
    return NextResponse.json({ error: "Unable to generate signed URL" }, { status: 500 });
  }

  return NextResponse.json({ url: signed.signedUrl, fileName: att.file_name });
}

export async function POST(req: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const formData = await req.formData().catch(() => null);
  if (!formData) return NextResponse.json({ error: "Invalid form data" }, { status: 400 });

  const submissionId = String(formData.get("submissionId") || "");
  const file = formData.get("file") as File | null;
  if (!submissionId || !file) {
    return NextResponse.json({ error: "Missing submissionId or file" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: submission } = await admin
    .from("submissions")
    .select("id, student_id, enrollment_id, project_id, version_number, status")
    .eq("id", submissionId)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  if (!submission) {
    return NextResponse.json({ error: "Submission not found" }, { status: 404 });
  }

  if (!["draft", "revision_required"].includes(submission.status)) {
    return NextResponse.json(
      { error: "Attachments can only be uploaded to draft submissions." },
      { status: 409 }
    );
  }

  const wsCtx = await resolveInternWorkspaceContext(ctx.userId);
  if (!wsCtx) return NextResponse.json({ error: "No active enrollment" }, { status: 403 });

  const config = await getEffectiveSubmissionConfig(wsCtx.domain.slug, submission.project_id);
  if (!config.allow_file_uploads) {
    return NextResponse.json({ error: "File uploads are disabled for this project." }, { status: 403 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const check = validateAttachmentUpload({
    fileName: file.name,
    sizeBytes: buffer.length,
    buffer,
    allowedExtensions: config.allowed_extensions,
    maxSizeMb: config.max_file_size_mb,
  });

  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  const internFolder = wsCtx.authIntern?.intern_id || ctx.userId;
  const storagePath = `${internFolder}/${submission.enrollment_id}/${submission.project_id}/v${submission.version_number}/${Date.now()}-${safeName}`;

  const { error: upErr } = await admin.storage
    .from("submissions")
    .upload(storagePath, buffer, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (upErr) {
    return NextResponse.json({ error: upErr.message }, { status: 500 });
  }

  const { data: att, error: attErr } = await admin
    .from("submission_attachments")
    .insert({
      submission_id: submission.id,
      student_id: ctx.userId,
      file_kind: check.fileKind,
      storage_bucket: "submissions",
      storage_path: storagePath,
      file_name: safeName,
      mime_type: file.type || "application/octet-stream",
      file_size_bytes: buffer.length,
    })
    .select("*")
    .single();

  if (attErr) {
    return NextResponse.json({ error: attErr.message }, { status: 500 });
  }

  return NextResponse.json({ attachment: att }, { status: 201 });
}

export async function DELETE(req: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const attachmentId = searchParams.get("attachmentId");
  if (!attachmentId) {
    return NextResponse.json({ error: "Missing attachmentId" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: att } = await admin
    .from("submission_attachments")
    .select("id, student_id, storage_bucket, storage_path, submission:submissions(status)")
    .eq("id", attachmentId)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  if (!att) return NextResponse.json({ error: "Attachment not found" }, { status: 404 });

  const sub = Array.isArray(att.submission) ? att.submission[0] : att.submission;
  if ((sub as { status?: string } | null)?.status !== "draft") {
    return NextResponse.json(
      { error: "Cannot delete files after submission." },
      { status: 409 }
    );
  }

  await admin.storage.from(att.storage_bucket || "submissions").remove([att.storage_path]);
  await admin.from("submission_attachments").delete().eq("id", att.id);
  return NextResponse.json({ deleted: true });
}
