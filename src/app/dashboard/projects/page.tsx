import Link from "next/link";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { ProjectLibraryClient, type StudentProjectCardItem } from "@/components/student/project-library-client";
import { EmptyState } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";

export default async function StudentProjectsPage() {
  const ctx = await requireAuthenticatedUser();
  const admin = createAdminSupabaseClient();

  const { data: enrollmentProjects } = await admin
    .from("enrollment_projects")
    .select("id, status, is_mandatory, project:projects(id, code, title, overview, difficulty, estimated_hours, tech_stack)")
    .eq("student_id", ctx.userId)
    .order("created_at", { ascending: true });

  const items: StudentProjectCardItem[] = (enrollmentProjects ?? [])
    .filter((ep) => ep.project)
    .map((ep) => ({
      id: ep.id,
      status: ep.status,
      is_mandatory: ep.is_mandatory,
      project: ep.project as unknown as StudentProjectCardItem["project"],
    }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">My Project Library</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Search, filter, start, and submit projects assigned to your enrolled domains.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No assigned projects yet"
          description="Projects are assigned automatically when your enrollment is provisioned."
          action={
            <Button variant="outline" asChild>
              <Link href="/dashboard/support">Contact Support</Link>
            </Button>
          }
        />
      ) : (
        <ProjectLibraryClient items={items} />
      )}
    </div>
  );
}
