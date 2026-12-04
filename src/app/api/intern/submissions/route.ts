import { NextResponse } from "next/server";
import { z } from "zod";
import { createNotification, getAuthenticatedContext, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  recordInternActivity,
  resolveInternWorkspaceContext,
} from "@/services/phase2-intern-workspace";
import {
  getEffectiveSubmissionConfig,
  isSafeExternalUrl,
} from "@/services/phase3-submission-service";

export const dynamic = "force-dynamic";

const SubmissionPayloadSchema = z.object({
  projectId: z.string().uuid(),
  mode: z.enum(["draft", "submit", "withdraw"]),
  submissionId: z.string().uuid().optional(),
  project_title: z.string().max(200).optional(),
  description: z.string().max(10000).default(""),
  technologies_used: z.array(z.string()).default([]),
  learning_outcomes: z.string().max(5000).optional(),
  challenges_faced: z.string().max(5000).optional(),
  github_url: z.string().max(500).optional().default(""),
  live_url: z.string().max(500).optional().default(""),
  video_url: z.string().max(500).optional().default(""),
  drive_url: z.string().max(500).optional().default(""),
  figma_url: z.string().max(500).optional().default(""),
  notes: z.string().max(5000).optional().default(""),
  declaration_accepted: z.boolean().default(false),
});

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const admin = createAdminSupabaseClient();
  const { data: submissions, error } = await admin
    .from("submissions")
    .select(
      "*, project:projects(id, code, title, difficulty), attachments:submission_attachments(id, file_name, file_kind, file_size_bytes), reviews:submission_reviews(id, decision, total_score, feedback, reviewed_at)"
    )
    .eq("student_id", ctx.userId)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ submissions: submissions ?? [] });
}

export async function POST(req: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = SubmissionPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid submission input." },
      { status: 400 }
    );
  }

  const p = parsed.data;
  const wsCtx = await resolveInternWorkspaceContext(ctx.userId);
  if (!wsCtx || !wsCtx.enrollment.id) {
    return NextResponse.json({ error: "No active enrollment found." }, { status: 403 });
  }

  const admin = createAdminSupabaseClient();
  const { data: project } = await admin
    .from("projects")
    .select("id, domain_id, code, title, active_version_id, is_published, is_archived")
    .eq("id", p.projectId)
    .is("deleted_at", null)
    .maybeSingle();

  if (!project || !project.is_published || project.is_archived) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  if (project.domain_id !== wsCtx.domain.id) {
    return NextResponse.json(
      { error: "Access denied. Project belongs to a different domain." },
      { status: 403 }
    );
  }

  // Validate external URLs against SSRF / unsafe schemes
  for (const [label, urlVal] of [
    ["GitHub URL", p.github_url],
    ["Live URL", p.live_url],
    ["Demo Video URL", p.video_url],
    ["Google Drive URL", p.drive_url],
    ["Figma URL", p.figma_url],
  ]) {
    if (urlVal && !isSafeExternalUrl(urlVal)) {
      return NextResponse.json({ error: `${label} is not a valid public URL.` }, { status: 400 });
    }
  }

  // Ensure enrollment_projects record exists
  let { data: ep } = await admin
    .from("enrollment_projects")
    .select("*")
    .eq("enrollment_id", wsCtx.enrollment.id)
    .eq("project_id", project.id)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  const nowIso = new Date().toISOString();
  if (!ep) {
    const { data: createdEp, error: epErr } = await admin
      .from("enrollment_projects")
      .insert({
        enrollment_id: wsCtx.enrollment.id,
        student_id: ctx.userId,
        project_id: project.id,
        project_version_id: project.active_version_id,
        status: "in_progress",
        started_at: nowIso,
        last_activity_at: nowIso,
      })
      .select("*")
      .single();
    if (epErr || !createdEp) {
      return NextResponse.json({ error: "Unable to initialize project assignment." }, { status: 500 });
    }
    ep = createdEp;
  }

  if (p.mode === "withdraw") {
    if (!p.submissionId) {
      return NextResponse.json({ error: "Missing submissionId." }, { status: 400 });
    }
    const { data: existing } = await admin
      .from("submissions")
      .select("id, status")
      .eq("id", p.submissionId)
      .eq("student_id", ctx.userId)
      .maybeSingle();
    if (!existing || !["draft", "submitted", "resubmitted"].includes(existing.status)) {
      return NextResponse.json(
        { error: "Only unreviewed submissions can be withdrawn." },
        { status: 409 }
      );
    }
    const { data: withdrawn } = await admin
      .from("submissions")
      .update({ status: "withdrawn" })
      .eq("id", existing.id)
      .select("*")
      .single();
    await admin
      .from("enrollment_projects")
      .update({ status: "in_progress", last_activity_at: nowIso })
      .eq("id", ep.id);
    return NextResponse.json({ submission: withdrawn });
  }

  // Validate mandatory deliverables before final submit
  if (p.mode === "submit") {
    if (!p.declaration_accepted) {
      return NextResponse.json(
        { error: "You must confirm that the submitted work represents your own contribution." },
        { status: 400 }
      );
    }
    if (!p.description.trim() || p.description.trim().length < 20) {
      return NextResponse.json(
        { error: "Please provide a project description (at least 20 characters)." },
        { status: 400 }
      );
    }
    const config = await getEffectiveSubmissionConfig(wsCtx.domain.slug, project.id);
    if (config.require_github && !p.github_url.trim()) {
      return NextResponse.json({ error: "GitHub repository URL is required for this project." }, { status: 400 });
    }
    if (config.require_live_url && !p.live_url.trim()) {
      return NextResponse.json({ error: "Live deployment URL is required for this project." }, { status: 400 });
    }
    if (config.require_demo_video && !p.video_url.trim() && !p.drive_url.trim()) {
      return NextResponse.json({ error: "Demonstration video or Drive link is required." }, { status: 400 });
    }
    if (config.require_drive_or_figma && !p.figma_url.trim() && !p.drive_url.trim()) {
      return NextResponse.json({ error: "Figma or Google Drive URL is required for this domain." }, { status: 400 });
    }
  }

  // Check if updating an existing draft
  if (p.submissionId) {
    const { data: existingDraft } = await admin
      .from("submissions")
      .select("*")
      .eq("id", p.submissionId)
      .eq("student_id", ctx.userId)
      .maybeSingle();

    if (existingDraft && existingDraft.status === "draft") {
      const nextStatus =
        p.mode === "draft"
          ? "draft"
          : existingDraft.version_number > 1
          ? "resubmitted"
          : "submitted";

      const { data: updated, error: updErr } = await admin
        .from("submissions")
        .update({
          project_title: p.project_title || project.title,
          description: p.description || "Draft submission",
          technologies_used: p.technologies_used,
          learning_outcomes: p.learning_outcomes || null,
          challenges_faced: p.challenges_faced || null,
          github_url: p.github_url || null,
          live_url: p.live_url || null,
          video_url: p.video_url || null,
          drive_url: p.drive_url || null,
          figma_url: p.figma_url || null,
          notes: p.notes || null,
          declaration_accepted: p.declaration_accepted,
          status: nextStatus,
          submitted_at: nextStatus === "draft" ? existingDraft.submitted_at : nowIso,
        })
        .eq("id", existingDraft.id)
        .select("*")
        .single();

      if (updErr || !updated) {
        return NextResponse.json({ error: updErr?.message || "Update failed" }, { status: 500 });
      }

      if (nextStatus !== "draft") {
        await admin
          .from("enrollment_projects")
          .update({ status: nextStatus, last_activity_at: nowIso })
          .eq("id", ep.id);

        await createNotification({
          userId: ctx.userId,
          eventType: "project_submission_received",
          title: `Submission Received: ${project.title}`,
          message: `Version ${updated.version_number} has entered the review queue.`,
          linkUrl: "/intern/submissions",
        });

        await recordInternActivity({
          userId: ctx.userId,
          authorizedInternId: wsCtx.authIntern?.id,
          eventType: nextStatus === "resubmitted" ? "project_resubmitted" : "project_submitted",
          metadata: {
            project_id: project.id,
            project_title: project.title,
            submission_id: updated.id,
            version_number: updated.version_number,
          },
        });
      }

      return NextResponse.json({ submission: updated });
    }
  }

  // Otherwise create a new version (preserving prior evaluated submissions!)
  const { data: latestSub } = await admin
    .from("submissions")
    .select("version_number, status")
    .eq("enrollment_project_id", ep.id)
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latestSub && ["submitted", "under_review", "approved"].includes(latestSub.status)) {
    return NextResponse.json(
      { error: `Cannot create a new submission while current version is ${latestSub.status}.` },
      { status: 409 }
    );
  }

  const nextVersion = (latestSub?.version_number ?? 0) + 1;
  const nextStatus =
    p.mode === "draft" ? "draft" : nextVersion > 1 ? "resubmitted" : "submitted";

  const { data: created, error: insErr } = await admin
    .from("submissions")
    .insert({
      enrollment_id: wsCtx.enrollment.id,
      enrollment_project_id: ep.id,
      student_id: ctx.userId,
      project_id: project.id,
      project_version_id: project.active_version_id,
      version_number: nextVersion,
      project_title: p.project_title || project.title,
      description: p.description || "Draft submission",
      technologies_used: p.technologies_used,
      learning_outcomes: p.learning_outcomes || null,
      challenges_faced: p.challenges_faced || null,
      github_url: p.github_url || null,
      live_url: p.live_url || null,
      video_url: p.video_url || null,
      drive_url: p.drive_url || null,
      figma_url: p.figma_url || null,
      notes: p.notes || null,
      declaration_accepted: p.declaration_accepted,
      status: nextStatus,
      submitted_at: nowIso,
    })
    .select("*")
    .single();

  if (insErr || !created) {
    return NextResponse.json({ error: insErr?.message || "Failed to save submission" }, { status: 500 });
  }

  if (nextStatus !== "draft") {
    await admin
      .from("enrollment_projects")
      .update({ status: nextStatus, last_activity_at: nowIso })
      .eq("id", ep.id);

    await createNotification({
      userId: ctx.userId,
      eventType: "project_submission_received",
      title: `Submission Received: ${project.title}`,
      message: `Version ${nextVersion} has entered the review queue.`,
      linkUrl: "/intern/submissions",
    });

    await recordInternActivity({
      userId: ctx.userId,
      authorizedInternId: wsCtx.authIntern?.id,
      eventType: nextStatus === "resubmitted" ? "project_resubmitted" : "project_submitted",
      metadata: {
        project_id: project.id,
        project_title: project.title,
        submission_id: created.id,
        version_number: nextVersion,
      },
    });

    await writeAuditLog({
      actorId: ctx.userId,
      action: `submission.${nextStatus}`,
      entityType: "submission",
      entityId: created.id,
      updatedValues: { project_id: project.id, version_number: nextVersion },
    });
  }

  return NextResponse.json({ submission: created }, { status: 201 });
}
