import { NextResponse } from "next/server";
import { assertActiveInternApi, createNotification } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createSubmissionSchema } from "@/validators/student";
import { buildBrandedEmailHtml, sendTransactionalEmail } from "@/emails/send-email";

const ALLOWED_IMAGE_MIMES = new Set(["image/png", "image/jpeg", "image/webp"]);
const ALLOWED_ZIP_MIMES = new Set(["application/zip", "application/x-zip-compressed"]);
const MAX_FILE_SIZE = 15 * 1024 * 1024;

function verifyFileMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) return false;
  if (mimeType === "image/png") {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/webp") {
    return buffer.subarray(0, 4).toString("ascii") === "RIFF";
  }
  if (mimeType === "application/pdf") {
    return buffer.subarray(0, 4).toString("ascii") === "%PDF";
  }
  if (ALLOWED_ZIP_MIMES.has(mimeType)) {
    return buffer[0] === 0x50 && buffer[1] === 0x4b;
  }
  return false;
}

export async function POST(request: Request) {
  const auth = await assertActiveInternApi();
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const ctx = auth.ctx;

  try {
    const formData = await request.formData();
    const raw = {
      enrollment_project_id: String(formData.get("enrollment_project_id") ?? ""),
      github_url: String(formData.get("github_url") ?? ""),
      live_url: String(formData.get("live_url") ?? ""),
      drive_url: String(formData.get("drive_url") ?? ""),
      video_url: String(formData.get("video_url") ?? ""),
      description: String(formData.get("description") ?? ""),
      notes: String(formData.get("notes") ?? ""),
    };

    const parsed = createSubmissionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid submission fields." },
        { status: 400 }
      );
    }

    const admin = createAdminSupabaseClient();
    const { data: ep } = await admin
      .from("enrollment_projects")
      .select("*, project:projects(title, code), project_version:project_versions(submission_config), enrollment:enrollments(id, status)")
      .eq("id", parsed.data.enrollment_project_id)
      .eq("student_id", ctx.userId)
      .maybeSingle();

    if (!ep) {
      return NextResponse.json({ error: "Project enrollment not found." }, { status: 404 });
    }

    const enrollment = ep.enrollment as { id: string; status: string } | null;
    if (!enrollment || !["active", "completed"].includes(enrollment.status)) {
      return NextResponse.json({ error: "Enrollment is not active." }, { status: 400 });
    }

    if (ep.status === "approved") {
      return NextResponse.json(
        { error: "This project is already approved." },
        { status: 400 }
      );
    }

    const config = (ep.project_version as { submission_config?: Record<string, unknown> } | null)
      ?.submission_config;

    if (config?.require_github && !parsed.data.github_url) {
      return NextResponse.json({ error: "GitHub repository URL is required for this project." }, { status: 400 });
    }
    if (config?.require_live_url && !parsed.data.live_url) {
      return NextResponse.json({ error: "Live deployment URL is required for this project." }, { status: 400 });
    }

    // Determine next version number
    const { data: prevSubs } = await admin
      .from("submissions")
      .select("version_number")
      .eq("enrollment_project_id", ep.id)
      .order("version_number", { ascending: false })
      .limit(1);

    const nextVersion = (prevSubs?.[0]?.version_number ?? 0) + 1;

    const { data: submission, error: subErr } = await admin
      .from("submissions")
      .insert({
        enrollment_id: ep.enrollment_id,
        enrollment_project_id: ep.id,
        student_id: ctx.userId,
        project_id: ep.project_id,
        project_version_id: ep.project_version_id,
        version_number: nextVersion,
        github_url: parsed.data.github_url || null,
        live_url: parsed.data.live_url || null,
        drive_url: parsed.data.drive_url || null,
        video_url: parsed.data.video_url || null,
        description: parsed.data.description,
        notes: parsed.data.notes || null,
        status: "submitted",
        submitted_at: new Date().toISOString(),
      })
      .select("*")
      .single();

    if (subErr || !submission) {
      return NextResponse.json({ error: subErr?.message || "Failed to save submission." }, { status: 500 });
    }

    // Handle validated attachments
    const filesToProcess: { file: File; kind: "screenshot" | "pdf_report" | "zip_archive" }[] = [];
    for (const entry of formData.getAll("screenshots")) {
      if (entry instanceof File && entry.size > 0) {
        filesToProcess.push({ file: entry, kind: "screenshot" });
      }
    }
    const pdf = formData.get("pdf_report");
    if (pdf instanceof File && pdf.size > 0) {
      filesToProcess.push({ file: pdf, kind: "pdf_report" });
    }
    const zip = formData.get("zip_archive");
    if (zip instanceof File && zip.size > 0 && config?.allow_zip) {
      filesToProcess.push({ file: zip, kind: "zip_archive" });
    }

    for (const { file, kind } of filesToProcess) {
      if (file.size > MAX_FILE_SIZE) continue;
      if (kind === "screenshot" && !ALLOWED_IMAGE_MIMES.has(file.type)) continue;
      if (kind === "pdf_report" && file.type !== "application/pdf") continue;
      if (kind === "zip_archive" && !ALLOWED_ZIP_MIMES.has(file.type)) continue;

      const buffer = Buffer.from(await file.arrayBuffer());
      if (!verifyFileMagicBytes(buffer, file.type)) continue;

      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${ctx.userId}/${submission.id}/${Date.now()}-${safeName}`;
      const { error: upErr } = await admin.storage
        .from("submissions")
        .upload(storagePath, buffer, { contentType: file.type, upsert: false });

      if (!upErr) {
        await admin.from("submission_attachments").insert({
          submission_id: submission.id,
          student_id: ctx.userId,
          file_kind: kind,
          storage_bucket: "submissions",
          storage_path: storagePath,
          file_name: safeName,
          mime_type: file.type,
          file_size_bytes: file.size,
        });
      }
    }

    // Update enrollment_project status to submitted
    await admin
      .from("enrollment_projects")
      .update({
        status: "submitted",
        started_at: ep.started_at ?? new Date().toISOString(),
      })
      .eq("id", ep.id);

    const projTitle = (ep.project as { title?: string } | null)?.title || "Project";

    // Notify student
    await createNotification({
      userId: ctx.userId,
      eventType: "project_submission_received",
      title: `Submission Received: ${projTitle}`,
      message: `Version v${nextVersion} has been submitted for mentor evaluation.`,
      linkUrl: `/dashboard/projects/${ep.id}`,
    });

    // Notify assigned mentors (if any)
    const { data: mentors } = await admin
      .from("mentor_assignments")
      .select("mentor_id")
      .eq("enrollment_id", ep.enrollment_id)
      .eq("is_active", true);

    for (const m of mentors ?? []) {
      await createNotification({
        userId: m.mentor_id,
        eventType: "project_submission_received",
        title: `New Submission to Review: ${projTitle}`,
        message: `${ctx.profile.full_name} submitted v${nextVersion}.`,
        linkUrl: "/admin/reviews",
      });
    }

    await sendTransactionalEmail({
      to: ctx.email,
      template: "submission_confirmation",
      subject: `Submission Received — ${projTitle} (v${nextVersion})`,
      idempotencyKey: `submission:${submission.id}`,
      html: buildBrandedEmailHtml(
        "Project Submission Confirmed",
        `<p>Hi ${ctx.profile.full_name},</p>
         <p>We received version <strong>v${nextVersion}</strong> of <strong>${projTitle}</strong>. A mentor will review it against the project rubric.</p>`
      ),
    });

    return NextResponse.json({ submission }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid submission request." }, { status: 400 });
  }
}
