import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminAnalyticsCharts } from "@/components/admin/admin-analytics-charts";

export default async function AdminAnalyticsPage() {
  await requirePermission("analytics.view");
  const admin = createAdminSupabaseClient();

  const [{ data: regs }, { data: enrollments }, { data: submissions }, { data: enquiries }, { data: reviews }] =
    await Promise.all([
      admin.from("profiles").select("created_at").eq("account_type", "student"),
      admin.from("enrollments").select("progress_percentage, status, domain:domains(name)"),
      admin.from("submissions").select("status").neq("status", "draft"),
      admin.from("service_enquiries").select("status"),
      admin.from("submission_reviews").select("total_score, decision"),
    ]);

  const monthCounts = new Map<string, number>();
  for (const r of regs ?? []) {
    const label = new Date(r.created_at).toLocaleString("en-US", { month: "short", year: "2-digit" });
    monthCounts.set(label, (monthCounts.get(label) ?? 0) + 1);
  }
  const registrationTrend = Array.from(monthCounts.entries()).map(([month, count]) => ({ month, count }));

  const domCounts = new Map<string, number>();
  for (const e of enrollments ?? []) {
    const name = (e.domain as unknown as { name?: string } | null)?.name || "Other";
    domCounts.set(name, (domCounts.get(name) ?? 0) + 1);
  }
  const domainPopularity = Array.from(domCounts.entries()).map(([name, count]) => ({ name, count }));

  const subCounts = new Map<string, number>();
  for (const s of submissions ?? []) {
    subCounts.set(s.status, (subCounts.get(s.status) ?? 0) + 1);
  }
  const submissionDistribution = Array.from(subCounts.entries()).map(([status, count]) => ({ status, count }));

  const acceptedEnquiries = (enquiries ?? []).filter((e) =>
    ["accepted", "completed"].includes(e.status)
  ).length;
  const totalEnquiries = (enquiries ?? []).length;
  const conversionRate = totalEnquiries > 0 ? Math.round((acceptedEnquiries / totalEnquiries) * 100) : 0;

  const avgCompletion =
    (enrollments ?? []).length > 0
      ? Math.round(
          (enrollments ?? []).reduce((acc, e) => acc + (e.progress_percentage ?? 0), 0) /
            (enrollments ?? []).length
        )
      : 0;

  const revList = reviews ?? [];
  const avgScore =
    revList.length > 0
      ? Math.round(revList.reduce((acc, r) => acc + (r.total_score ?? 0), 0) / revList.length)
      : null;
  const approvedSubCount = (submissions ?? []).filter((s) => s.status === "approved").length;
  const approachingCompletion = (enrollments ?? []).filter(
    (e) => (e.progress_percentage ?? 0) >= 60 && (e.progress_percentage ?? 0) < 100
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Platform Analytics</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Real database-derived metrics—zero synthetic projections.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#666666]">Avg Enrollment Progress</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#34A853]">{avgCompletion}%</p>
        </div>
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#666666]">Approved Submissions</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#34A853]">{approvedSubCount}</p>
        </div>
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#666666]">Avg Evaluation Score</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#4285F4]">
            {avgScore !== null ? `${avgScore}/100` : "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#666666]">Approaching Completion</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#FBBC05]">{approachingCompletion}</p>
        </div>
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#666666]">Total Client Enquiries</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#171717]">{totalEnquiries}</p>
        </div>
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#666666]">Enquiry Conversion Rate</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#4285F4]">{conversionRate}%</p>
        </div>
      </div>

      <AdminAnalyticsCharts
        registrationTrend={registrationTrend}
        domainPopularity={domainPopularity}
        submissionDistribution={submissionDistribution}
      />
    </div>
  );
}
