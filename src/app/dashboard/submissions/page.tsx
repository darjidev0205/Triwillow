import Link from "next/link";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { formatDate } from "@/lib/utils";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";

export default async function StudentSubmissionsPage() {
  const ctx = await requireAuthenticatedUser();
  const admin = createAdminSupabaseClient();

  const { data: submissions } = await admin
    .from("submissions")
    .select(
      "*, project:projects(code, title), reviews:submission_reviews(id, decision, total_score, feedback, reviewed_at), attachments:submission_attachments(id, file_name, file_kind)"
    )
    .eq("student_id", ctx.userId)
    .order("submitted_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">My Submissions</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Versioned submission history, uploaded artifacts, and mentor evaluation scores.
        </p>
      </div>

      {!submissions || submissions.length === 0 ? (
        <EmptyState
          title="No submissions recorded yet"
          description="Open any project in your library to submit your repository, live demo, or report."
          action={
            <Button variant="primary" asChild>
              <Link href="/dashboard/projects">Browse My Projects</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {submissions.map((sub) => {
            const proj = sub.project as { code: string; title: string } | null;
            const reviews = (sub.reviews ?? []) as {
              id: string;
              decision: string;
              total_score: number;
              feedback: string;
              reviewed_at: string;
            }[];
            const attachments = (sub.attachments ?? []) as {
              id: string;
              file_name: string;
              file_kind: string;
            }[];

            return (
              <div
                key={sub.id}
                className="rounded-2xl border border-[#E5E7EB] bg-white p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#4285F4]">
                      {proj?.code} • Version v{sub.version_number}
                    </span>
                    <h2 className="mt-1 font-display text-lg font-bold text-[#171717]">
                      {proj?.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#666666]">{formatDate(sub.submitted_at)}</span>
                    <Badge
                      variant={
                        sub.status === "approved"
                          ? "green"
                          : sub.status === "revision_required" || sub.status === "rejected"
                            ? "red"
                            : "yellow"
                      }
                      className="capitalize"
                    >
                      {sub.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                </div>

                <p className="mt-3 text-sm text-[#374151]">{sub.description}</p>

                <div className="mt-3 flex flex-wrap gap-3 text-xs">
                  {sub.github_url && (
                    <a
                      href={sub.github_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#4285F4] hover:underline"
                    >
                      GitHub Repo ↗
                    </a>
                  )}
                  {sub.live_url && (
                    <a
                      href={sub.live_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#34A853] hover:underline"
                    >
                      Live Demo ↗
                    </a>
                  )}
                  {attachments.map((att) => (
                    <a
                      key={att.id}
                      href={`/api/student/submissions/${sub.id}/attachments/${att.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#171717] underline"
                    >
                      {att.file_name}
                    </a>
                  ))}
                </div>

                {reviews.length > 0 && (
                  <div className="mt-4 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
                    {reviews.map((rev) => (
                      <div key={rev.id} className="text-sm">
                        <p className="font-bold text-[#171717]">
                          Mentor Score: {rev.total_score}/100 ({rev.decision.replace(/_/g, " ")})
                        </p>
                        <p className="mt-1 text-xs text-[#374151]">{rev.feedback}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-4">
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/dashboard/projects/${sub.enrollment_project_id}`}>
                      Open Project & Versions
                    </Link>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
