import Link from "next/link";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { formatDate } from "@/lib/utils";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";

export default async function StudentProgramsPage() {
  const ctx = await requireAuthenticatedUser();
  const admin = createAdminSupabaseClient();

  const [{ data: enrollments }, { data: applications }] = await Promise.all([
    admin
      .from("enrollments")
      .select("*, program:programs(title, credential_type), domain:domains(name)")
      .eq("student_id", ctx.userId)
      .order("created_at", { ascending: false }),
    admin
      .from("applications")
      .select("*, program:programs(title), domain:domains(name)")
      .eq("student_id", ctx.userId)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#171717]">My Programs</h1>
          <p className="text-sm text-[#666666]">
            Active enrollments, historical domain records, and application status.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/dashboard/support">Need Program Help?</Link>
        </Button>
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[#171717]">Enrollments</h2>
        {!enrollments || enrollments.length === 0 ? (
          <EmptyState
            title="No enrollments yet"
            description="Program enrollments are provisioned by administrators after campaign approval."
            action={
              <Button variant="outline" asChild>
                <Link href="/dashboard/support">Contact Support</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {enrollments.map((enr) => (
              <div
                key={enr.id}
                className="rounded-2xl border border-[#E5E7EB] bg-white p-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={enr.status === "completed" ? "green" : "blue"} className="capitalize">
                    {enr.status.replace(/_/g, " ")}
                  </Badge>
                  <span className="text-xs font-semibold text-[#171717]">
                    {enr.progress_percentage}% Complete
                  </span>
                </div>
                <h3 className="mt-3 font-display text-lg font-bold text-[#171717]">
                  {(enr.program as { title?: string } | null)?.title}
                </h3>
                <p className="mt-1 text-xs text-[#666666]">
                  Official Start: {formatDate(enr.official_start_date)} • Scheduled End:{" "}
                  {formatDate(enr.scheduled_end_date)}
                </p>
                <p className="mt-2 text-sm font-medium text-[#171717]">
                  Approved Projects: {enr.approved_projects_count} / {enr.required_projects_count}
                </p>
                <div className="mt-4 flex gap-2">
                  <Button variant="dark" size="sm" asChild>
                    <Link href="/dashboard/projects">View Projects</Link>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/dashboard/progress">Progress Details</Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[#171717]">Application History</h2>
        {!applications || applications.length === 0 ? (
          <p className="text-sm text-[#666666]">No applications submitted yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-xs uppercase text-[#666666]">
                <tr>
                  <th className="px-4 py-3">Program</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {applications.map((app) => (
                  <tr key={app.id}>
                    <td className="px-4 py-3 font-medium text-[#171717]">
                      {(app.program as { title?: string } | null)?.title}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          app.status === "approved"
                            ? "green"
                            : app.status === "rejected"
                              ? "red"
                              : "yellow"
                        }
                        className="capitalize"
                      >
                        {app.status.replace(/_/g, " ")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#666666]">
                      {formatDate(app.submitted_at || app.created_at)}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#666666]">
                      {app.reviewer_notes || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
