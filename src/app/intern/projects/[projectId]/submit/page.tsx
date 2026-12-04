import Link from "next/link";
import { requireActiveInternContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getProjectWorkspaceForIntern } from "@/services/phase2-intern-workspace";
import { getEffectiveSubmissionConfig } from "@/services/phase3-submission-service";
import { InternPortalShell } from "@/components/intern/intern-portal-shell";
import { InternSubmitProjectClient } from "@/components/intern/intern-submit-project-client";

export default async function InternSubmitProjectPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const ctx = await requireActiveInternContext();
  const { projectId } = await params;
  const ws = await getProjectWorkspaceForIntern(ctx.userId, projectId);

  if (ws.status !== "ok") {
    return (
      <InternPortalShell>
        <div className="border border-white/15 bg-white/5 p-8 text-center">
          <h1 className="font-display text-xl font-bold text-white">Access Unavailable</h1>
          <p className="mt-2 text-sm text-white/65">
            You can only submit projects belonging to your assigned domain.
          </p>
          <Link
            href="/intern/projects"
            className="mt-4 inline-block bg-[#4285F4] px-4 py-2 text-xs font-bold text-white"
          >
            Back to Project Library
          </Link>
        </div>
      </InternPortalShell>
    );
  }

  const admin = createAdminSupabaseClient();
  const config = await getEffectiveSubmissionConfig(ws.ctx.domain.slug, ws.project.id);

  const { data: latestSub } = await admin
    .from("submissions")
    .select("*")
    .eq("student_id", ctx.userId)
    .eq("project_id", ws.project.id)
    .eq("enrollment_id", ws.ctx.enrollment.id)
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  const [{ data: attachments }, { data: latestReview }] = await Promise.all([
    latestSub
      ? admin.from("submission_attachments").select("*").eq("submission_id", latestSub.id)
      : Promise.resolve({ data: [] }),
    latestSub
      ? admin
          .from("submission_reviews")
          .select("decision, total_score, feedback")
          .eq("submission_id", latestSub.id)
          .order("reviewed_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return (
    <InternPortalShell>
      <InternSubmitProjectClient
        project={{
          id: ws.project.id,
          code: ws.project.code,
          title: ws.project.title,
          difficulty: ws.project.difficulty,
        }}
        domain={ws.ctx.domain}
        config={config}
        initialSubmission={latestSub}
        initialAttachments={attachments ?? []}
        latestFeedback={latestReview}
      />
    </InternPortalShell>
  );
}
