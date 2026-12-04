import { NextResponse } from "next/server";
import { assertApiPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const auth = await assertApiPermission("enrollments.view");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const url = new URL(request.url);
  const search = (url.searchParams.get("search") || "").trim().toLowerCase();
  const domainId = url.searchParams.get("domainId") || "";
  const completionStatus = url.searchParams.get("completionStatus") || "";
  const format = url.searchParams.get("format") || "json";

  const admin = createAdminSupabaseClient();

  const [{ data: enrollments }, { data: authInterns }, { data: domains }, { data: results }] =
    await Promise.all([
      admin
        .from("enrollments")
        .select(
          "id, student_id, authorized_intern_id, domain_id, status, completion_status, official_start_date, scheduled_end_date, actual_completion_date, required_projects_count, approved_projects_count, progress_percentage, certificate_eligible, domain:domains(id, name, slug, accent_color), submissions(status, submission_reviews(total_score, decision))"
        )
        .order("updated_at", { ascending: false }),
      admin
        .from("authorized_interns")
        .select("id, user_id, intern_id, full_name, email, batch_name"),
      admin.from("domains").select("id, name, slug").order("name"),
      admin
        .from("assessment_results")
        .select("enrollment_id, percentage, passed, grading_status")
        .order("graded_at", { ascending: false }),
    ]);

  const internByUserId = new Map((authInterns ?? []).map((i) => [i.user_id, i]));
  const internById = new Map((authInterns ?? []).map((i) => [i.id, i]));

  const rows = (enrollments ?? []).map((e) => {
    const intern =
      (e.authorized_intern_id ? internById.get(e.authorized_intern_id) : null) ??
      internByUserId.get(e.student_id) ??
      null;
    const domainObj = (Array.isArray(e.domain) ? e.domain[0] : e.domain) as {
      id: string;
      name: string;
      slug: string;
      accent_color: string;
    } | null;

    const approvedSubs = (Array.isArray(e.submissions) ? e.submissions : []).filter(
      (s) => s.status === "approved"
    );
    const scores: number[] = [];
    for (const s of approvedSubs) {
      const revs = Array.isArray(s.submission_reviews) ? s.submission_reviews : [];
      const r = revs.find((rv) => rv.decision === "approved");
      if (r && typeof r.total_score === "number") scores.push(r.total_score);
    }
    const avgScore =
      scores.length > 0
        ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1))
        : null;

    const envResults = (results ?? []).filter((r) => r.enrollment_id === e.id);
    const passedRes = envResults.find((r) => r.passed);
    const latestRes = envResults[0] ?? null;

    return {
      enrollment_id: e.id,
      student_id: e.student_id,
      intern_id: intern?.intern_id ?? "N/A",
      full_name: intern?.full_name ?? "Intern",
      email: intern?.email ?? "",
      batch_name: intern?.batch_name ?? "—",
      domain_id: e.domain_id,
      domain_name: domainObj?.name ?? "Unknown",
      required_projects_count: e.required_projects_count,
      approved_projects_count: e.approved_projects_count,
      progress_percentage: e.progress_percentage,
      average_project_score: avgScore,
      assessment_result: passedRes
        ? `Passed (${passedRes.percentage}%)`
        : latestRes
        ? `${latestRes.grading_status === "pending_manual_review" ? "Pending Review" : "Failed"} (${latestRes.percentage}%)`
        : "Not Attempted",
      official_start_date: e.official_start_date,
      scheduled_end_date: e.scheduled_end_date,
      actual_completion_date: e.actual_completion_date,
      enrollment_status: e.status,
      completion_status: e.completion_status || "in_progress",
      certificate_eligible: e.certificate_eligible,
    };
  });

  const filtered = rows.filter((r) => {
    if (domainId && r.domain_id !== domainId) return false;
    if (completionStatus && r.completion_status !== completionStatus) return false;
    if (search) {
      const hay = `${r.intern_id} ${r.full_name} ${r.email}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const stats = {
    totalActive: rows.filter((r) => r.enrollment_status === "active").length,
    fullProjectProgress: rows.filter((r) => r.progress_percentage >= 100).length,
    assessmentPending: rows.filter((r) => r.completion_status === "assessment_pending").length,
    assessmentFailed: rows.filter((r) => r.completion_status === "assessment_failed").length,
    awaitingApproval: rows.filter((r) => r.completion_status === "awaiting_final_approval").length,
    completed: rows.filter(
      (r) => r.enrollment_status === "completed" || r.completion_status === "certificate_eligible"
    ).length,
    certificateEligible: rows.filter((r) => r.certificate_eligible).length,
    expired: rows.filter((r) => r.enrollment_status === "expired").length,
  };

  if (format === "csv") {
    const header = [
      "Intern ID",
      "Name",
      "Email",
      "Domain",
      "Batch",
      "Required Projects",
      "Approved Projects",
      "Verified Progress %",
      "Avg Score",
      "Assessment",
      "Start Date",
      "End Date",
      "Actual Completion",
      "Completion Status",
      "Certificate Eligible",
    ].join(",");

    const csvLines = filtered.map((r) =>
      [
        r.intern_id,
        `"${r.full_name.replace(/"/g, '""')}"`,
        r.email,
        `"${r.domain_name.replace(/"/g, '""')}"`,
        `"${r.batch_name.replace(/"/g, '""')}"`,
        r.required_projects_count,
        r.approved_projects_count,
        r.progress_percentage,
        r.average_project_score ?? "",
        `"${r.assessment_result}"`,
        r.official_start_date.slice(0, 10),
        r.scheduled_end_date.slice(0, 10),
        r.actual_completion_date ? r.actual_completion_date.slice(0, 10) : "",
        r.completion_status,
        r.certificate_eligible ? "Yes" : "No",
      ].join(",")
    );

    return new NextResponse([header, ...csvLines].join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="triwillo-completions.csv"',
      },
    });
  }

  return NextResponse.json({
    stats,
    domains: domains ?? [],
    rows: filtered,
  });
}
