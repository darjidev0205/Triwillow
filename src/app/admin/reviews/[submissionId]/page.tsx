import { notFound, redirect } from "next/navigation";
import { requireAdminUser, hasPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminReviewWorkspaceClient } from "@/components/admin/admin-review-workspace-client";

export default async function AdminReviewDetailPage({
  params,
}: {
  params: Promise<{ submissionId: string }>;
}) {
  const ctx = await requireAdminUser();
  const canGlobal = hasPermission(ctx, "reviews.perform") || hasPermission(ctx, "reviews.view");
  const { submissionId } = await params;
  const admin = createAdminSupabaseClient();

  const { data: sub } = await admin
    .from("submissions")
    .select(
      "*, student:profiles(full_name, email), project:projects(id, code, title, difficulty, domain:domains(name)), enrollment:enrollments(id, authorized_intern_id, program:programs(passing_score))"
    )
    .eq("id", submissionId)
    .maybeSingle();

  if (!sub) notFound();

  if (!canGlobal) {
    const { data: assigned } = await admin
      .from("mentor_assignments")
      .select("id")
      .eq("mentor_id", ctx.userId)
      .eq("enrollment_id", sub.enrollment_id)
      .eq("is_active", true)
      .maybeSingle();
    if (!assigned) redirect("/forbidden");
  }

  const [{ data: attachments }, { data: rubrics }, { data: history }, { data: authIntern }] =
    await Promise.all([
      admin.from("submission_attachments").select("*").eq("submission_id", sub.id),
      admin
        .from("review_rubrics")
        .select("criterion_key, criterion_label, description, max_points")
        .is("domain_id", null)
        .is("project_id", null)
        .eq("is_active", true)
        .order("display_order", { ascending: true }),
      admin
        .from("submissions")
        .select("id, version_number, status, submitted_at, reviews:submission_reviews(id, decision, total_score, feedback, reviewed_at)")
        .eq("enrollment_project_id", sub.enrollment_project_id)
        .order("version_number", { ascending: false }),
      admin
        .from("authorized_interns")
        .select("intern_id")
        .eq("user_id", sub.student_id)
        .maybeSingle(),
    ]);

  const signedAttachments = await Promise.all(
    (attachments ?? []).map(async (a) => {
      const { data: signed } = await admin.storage
        .from(a.storage_bucket || "submissions")
        .createSignedUrl(a.storage_path, 300);
      return {
        id: a.id,
        file_name: a.file_name,
        file_kind: a.file_kind,
        file_size_bytes: a.file_size_bytes,
        signed_url: signed?.signedUrl ?? null,
      };
    })
  );

  const proj = (Array.isArray(sub.project) ? sub.project[0] : sub.project) as {
    code: string;
    title: string;
    difficulty: string;
    domain?: { name: string } | { name: string }[] | null;
  } | null;
  const dom = proj?.domain
    ? Array.isArray(proj.domain)
      ? proj.domain[0]
      : proj.domain
    : null;
  const student = (Array.isArray(sub.student) ? sub.student[0] : sub.student) as {
    full_name: string;
    email: string;
  } | null;
  const enr = (Array.isArray(sub.enrollment) ? sub.enrollment[0] : sub.enrollment) as {
    program?: { passing_score?: number } | { passing_score?: number }[];
  } | null;
  const prog = enr?.program
    ? Array.isArray(enr.program)
      ? enr.program[0]
      : enr.program
    : null;

  return (
    <AdminReviewWorkspaceClient
      submission={{
        ...sub,
        technologies_used: Array.isArray(sub.technologies_used) ? sub.technologies_used : [],
      }}
      student={student ?? { full_name: "Intern", email: "—" }}
      internId={authIntern?.intern_id ?? null}
      domainName={dom?.name ?? "Assigned Track"}
      project={proj ?? { code: "PRJ", title: "Project", difficulty: "intermediate" }}
      passingScore={prog?.passing_score ?? 70}
      rubrics={rubrics ?? []}
      attachments={signedAttachments}
      history={
        (history ?? []).map((h) => ({
          ...h,
          reviews: Array.isArray(h.reviews) ? h.reviews : [],
        }))
      }
      canOverride={hasPermission(ctx, "reviews.override")}
    />
  );
}
