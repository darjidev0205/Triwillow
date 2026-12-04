import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { requireActiveInternContext } from "@/lib/auth/session";
import { getProjectWorkspaceForIntern } from "@/services/phase2-intern-workspace";
import { InternPortalShell } from "@/components/intern/intern-portal-shell";
import { InternProjectWorkspaceClient } from "@/components/intern/intern-project-workspace-client";

export default async function InternProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const ctx = await requireActiveInternContext();
  const { projectId } = await params;
  const result = await getProjectWorkspaceForIntern(ctx.userId, projectId);

  return (
    <InternPortalShell>
      {result.status === "forbidden_domain" ? (
        <div className="mx-auto max-w-lg border border-[#EA4335]/40 bg-[#EA4335]/10 p-8 text-center">
          <ShieldAlert className="mx-auto h-8 w-8 text-[#EA4335]" />
          <h1 className="mt-3 font-display text-xl font-bold text-white">
            Domain Access Restricted
          </h1>
          <p className="mt-2 text-sm text-white/70">
            This project belongs to a different domain than your active enrollment. You can only access projects within your assigned domain.
          </p>
          <Link
            href="/intern/projects"
            className="mt-5 inline-block bg-[#4285F4] px-5 py-2.5 text-xs font-bold uppercase text-white"
          >
            Return to Your Domain Library
          </Link>
        </div>
      ) : result.status !== "ok" ? (
        <div className="mx-auto max-w-lg border border-white/15 bg-white/5 p-8 text-center">
          <h1 className="font-display text-xl font-bold text-white">Project Not Found</h1>
          <p className="mt-2 text-sm text-white/65">
            This project may be unpublished or unavailable.
          </p>
          <Link
            href="/intern/projects"
            className="mt-5 inline-block bg-[#4285F4] px-5 py-2.5 text-xs font-bold uppercase text-white"
          >
            Return to Project Library
          </Link>
        </div>
      ) : (
        <InternProjectWorkspaceClient
          domain={result.ctx.domain}
          project={{
            ...result.project,
            tech_stack: Array.isArray(result.project.tech_stack)
              ? (result.project.tech_stack as string[])
              : [],
          }}
          version={result.version}
          milestones={result.milestones}
          requirements={result.requirements}
          resources={result.resources}
          deliverables={result.deliverables}
          rubrics={result.rubrics}
          assignment={result.assignment}
          initialMilestoneProgress={result.milestoneProgress}
          initialNotes={result.notes}
          activityTimeline={result.activityTimeline}
        />
      )}
    </InternPortalShell>
  );
}
