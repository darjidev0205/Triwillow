import { redirect } from "next/navigation";
import { requireAdminUser, hasPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  AdminReviewsDashboardClient,
  type AdminReviewQueueRow,
} from "@/components/admin/admin-reviews-dashboard-client";

export default async function AdminReviewsPage() {
  const ctx = await requireAdminUser();
  const canGlobalReview = hasPermission(ctx, "reviews.perform") || hasPermission(ctx, "reviews.view");
  const admin = createAdminSupabaseClient();

  let allowedEnrollmentIds: string[] | null = null;
  if (!canGlobalReview) {
    const { data: assignments } = await admin
      .from("mentor_assignments")
      .select("enrollment_id")
      .eq("mentor_id", ctx.userId)
      .eq("is_active", true);
    allowedEnrollmentIds = (assignments ?? []).map((a) => a.enrollment_id);
    if (allowedEnrollmentIds.length === 0) redirect("/forbidden");
  }

  let subQuery = admin
    .from("submissions")
    .select(
      "id, version_number, status, submitted_at, student:profiles(full_name, email), project:projects(code, title, difficulty, domain:domains(id, name)), reviews:submission_reviews(total_score, reviewed_at)"
    )
    .neq("status", "draft")
    .order("submitted_at", { ascending: false });

  if (allowedEnrollmentIds) {
    subQuery = subQuery.in("enrollment_id", allowedEnrollmentIds);
  }

  const [{ data: submissions }, { data: domains }] = await Promise.all([
    subQuery,
    admin
      .from("domains")
      .select("id, name")
      .is("deleted_at", null)
      .order("display_order", { ascending: true }),
  ]);

  let turnaroundSum = 0;
  let turnaroundCount = 0;

  const mapped: AdminReviewQueueRow[] = (submissions ?? []).map((s) => {
    const proj = (Array.isArray(s.project) ? s.project[0] : s.project) as {
      code: string;
      title: string;
      difficulty: string;
      domain?: { id: string; name: string } | { id: string; name: string }[] | null;
    } | null;
    const dom = proj?.domain
      ? Array.isArray(proj.domain)
        ? proj.domain[0]
        : proj.domain
      : null;
    const revs = Array.isArray(s.reviews) ? s.reviews : [];
    const latestRev = revs[0] as { total_score?: number; reviewed_at?: string } | undefined;

    if (latestRev?.reviewed_at && s.submitted_at) {
      const diffH =
        (new Date(latestRev.reviewed_at).getTime() - new Date(s.submitted_at).getTime()) /
        3600000;
      if (diffH >= 0) {
        turnaroundSum += diffH;
        turnaroundCount++;
      }
    }

    return {
      id: s.id,
      version_number: s.version_number,
      status: s.status,
      submitted_at: s.submitted_at,
      student: (Array.isArray(s.student) ? s.student[0] : s.student) as {
        full_name: string;
        email: string;
      } | null,
      project: proj ? { code: proj.code, title: proj.title, difficulty: proj.difficulty } : null,
      domain: dom ?? null,
      latest_score: latestRev?.total_score ?? null,
    };
  });

  const avgTurnaroundHours =
    turnaroundCount > 0 ? Math.round((turnaroundSum / turnaroundCount) * 10) / 10 : null;

  return (
    <AdminReviewsDashboardClient
      submissions={mapped}
      domains={domains ?? []}
      avgTurnaroundHours={avgTurnaroundHours}
    />
  );
}
