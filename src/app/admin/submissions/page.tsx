import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { formatDate } from "@/lib/utils";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";

export default async function AdminSubmissionsPage() {
  await requirePermission("submissions.view");
  const admin = createAdminSupabaseClient();

  const { data: submissions } = await admin
    .from("submissions")
    .select("*, student:profiles(full_name, email), project:projects(code, title)")
    .order("submitted_at", { ascending: false })
    .limit(100);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#171717]">Submissions</h1>
          <p className="mt-1 text-sm text-[#666666]">All incoming student project versions.</p>
        </div>
        <Button variant="primary" asChild>
          <Link href="/admin/reviews">Open Review Queue</Link>
        </Button>
      </div>

      {!submissions || submissions.length === 0 ? (
        <EmptyState title="No submissions yet" description="Student submissions appear here for mentor evaluation." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-xs uppercase text-[#666666]">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {submissions.map((s) => {
                const st = s.student as { full_name: string } | null;
                const pr = s.project as { code: string; title: string } | null;
                return (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-medium text-[#171717]">{st?.full_name}</td>
                    <td className="px-4 py-3 text-xs text-[#666666]">
                      <span className="font-mono font-bold text-[#4285F4]">{pr?.code}</span> {pr?.title}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">v{s.version_number}</td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          s.status === "approved"
                            ? "green"
                            : s.status === "revision_required" || s.status === "rejected"
                              ? "red"
                              : "yellow"
                        }
                        className="capitalize"
                      >
                        {s.status.replace(/_/g, " ")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#666666]">{formatDate(s.submitted_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
