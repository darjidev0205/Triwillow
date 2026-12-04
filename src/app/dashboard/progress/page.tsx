import Link from "next/link";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { calculateProgramProgress, formatDate, getDaysRemaining } from "@/lib/utils";
import { ProgressRing, HorizontalProgressBar } from "@/components/student/progress-ring";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";

export default async function StudentProgressPage() {
  const ctx = await requireAuthenticatedUser();
  const admin = createAdminSupabaseClient();

  const { data: enrollments } = await admin
    .from("enrollments")
    .select("*, program:programs(title), domain:domains(name)")
    .eq("student_id", ctx.userId)
    .order("created_at", { ascending: false });

  const active =
    (enrollments ?? []).find((e) => e.status === "active" || e.status === "completed") ?? null;

  if (!active) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Progress Tracking</h1>
        <EmptyState
          title="No active program"
          description="Your program progress appears once an administrator provisions your enrollment."
          action={
            <Button variant="outline" asChild>
              <Link href="/dashboard/support">Contact Support</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const { data: epRows } = await admin
    .from("enrollment_projects")
    .select("*, project:projects(code, title)")
    .eq("enrollment_id", active.id);

  const completed = (epRows ?? []).filter((p) => p.status === "approved");
  const pending = (epRows ?? []).filter((p) =>
    ["submitted", "under_review"].includes(p.status)
  );
  const remainingCount = Math.max(0, active.required_projects_count - completed.length);
  const progress = calculateProgramProgress(completed.length, active.required_projects_count);
  const daysLeft = getDaysRemaining(active.scheduled_end_date);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Progress Tracking</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Server-verified progress for {(active.program as { title?: string } | null)?.title}.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex items-center gap-6 rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <ProgressRing percentage={progress} size={108} />
          <div>
            <p className="text-xs font-semibold uppercase text-[#666666]">Overall Completion</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-[#171717]">
              {completed.length} / {active.required_projects_count}
            </p>
            <p className="mt-1 text-xs text-[#666666]">
              {remainingCount} more approved project{remainingCount === 1 ? "" : "s"} required
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-2">
          <HorizontalProgressBar percentage={progress} label="Program Milestone Progress" />
          <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-[#666666]">Completed</dt>
              <dd className="font-display text-lg font-bold text-[#34A853]">{completed.length}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#666666]">Pending Review</dt>
              <dd className="font-display text-lg font-bold text-[#FBBC05]">{pending.length}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#666666]">Remaining Required</dt>
              <dd className="font-display text-lg font-bold text-[#171717]">{remainingCount}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#666666]">Deadline</dt>
              <dd className="text-sm font-bold text-[#171717]">
                {formatDate(active.scheduled_end_date)} ({daysLeft}d)
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Activity Timeline */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <h2 className="font-display text-lg font-bold text-[#171717]">Project Status Timeline</h2>
        <div className="mt-4 divide-y divide-[#E5E7EB]">
          {(epRows ?? []).map((ep) => {
            const p = ep.project as { code: string; title: string } | null;
            return (
              <div key={ep.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <span className="font-mono text-xs font-bold text-[#4285F4]">{p?.code}</span>{" "}
                  <Link
                    href={`/dashboard/projects/${ep.id}`}
                    className="text-sm font-semibold text-[#171717] hover:underline"
                  >
                    {p?.title}
                  </Link>
                </div>
                <div className="flex items-center gap-3">
                  {ep.approved_at && (
                    <span className="text-xs text-[#666666]">
                      Approved {formatDate(ep.approved_at)}
                    </span>
                  )}
                  <Badge
                    variant={
                      ep.status === "approved"
                        ? "green"
                        : ep.status === "revision_required"
                          ? "red"
                          : "neutral"
                    }
                    className="capitalize"
                  >
                    {ep.status.replace(/_/g, " ")}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
