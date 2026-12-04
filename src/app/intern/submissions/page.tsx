import { requireActiveInternContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { InternPortalShell } from "@/components/intern/intern-portal-shell";
import {
  InternSubmissionsClient,
  type InternSubmissionRow,
} from "@/components/intern/intern-submissions-client";

export default async function InternSubmissionsPage() {
  const ctx = await requireActiveInternContext();
  const admin = createAdminSupabaseClient();

  const { data: submissions } = await admin
    .from("submissions")
    .select(
      "id, project_id, version_number, status, submitted_at, project:projects(id, code, title, difficulty), attachments:submission_attachments(id, file_name), reviews:submission_reviews(id, decision, total_score, feedback, reviewed_at)"
    )
    .eq("student_id", ctx.userId)
    .order("created_at", { ascending: false });

  const mapped: InternSubmissionRow[] = (submissions ?? []).map((s) => ({
    ...s,
    project: Array.isArray(s.project) ? s.project[0] : s.project,
    reviews: Array.isArray(s.reviews) ? s.reviews : [],
    attachments: Array.isArray(s.attachments) ? s.attachments : [],
  }));

  return (
    <InternPortalShell>
      <InternSubmissionsClient submissions={mapped} />
    </InternPortalShell>
  );
}
