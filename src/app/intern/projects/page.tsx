import { requireActiveInternContext } from "@/lib/auth/session";
import { getDomainProjectsForIntern } from "@/services/phase2-intern-workspace";
import { InternPortalShell } from "@/components/intern/intern-portal-shell";
import {
  InternProjectLibraryClient,
  type LibraryProjectItem,
} from "@/components/intern/intern-project-library-client";

export default async function InternProjectsPage() {
  const ctx = await requireActiveInternContext();
  const data = await getDomainProjectsForIntern(ctx.userId);

  return (
    <InternPortalShell>
      {!data ? (
        <div className="border border-white/15 bg-white/5 p-8 text-center">
          <h1 className="font-display text-xl font-bold text-white">No Active Domain Assigned</h1>
          <p className="mt-2 text-sm text-white/65">
            Contact your Triwiilow administrator to assign your internship domain and enrollment.
          </p>
        </div>
      ) : (
        <InternProjectLibraryClient
          domainName={data.ctx.domain.name}
          domainColor={data.ctx.domain.accent_color}
          requiredCount={data.ctx.requirements.required_projects_count}
          projects={data.projects as LibraryProjectItem[]}
        />
      )}
    </InternPortalShell>
  );
}
