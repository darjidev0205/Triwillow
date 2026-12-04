import { requireActiveInternContext } from "@/lib/auth/session";
import { getDomainProjectsForIntern } from "@/services/phase2-intern-workspace";
import { InternPortalShell } from "@/components/intern/intern-portal-shell";
import { InternMyProjectsClient } from "@/components/intern/intern-my-projects-client";
import type { LibraryProjectItem } from "@/components/intern/intern-project-library-client";

export default async function InternMyProjectsPage() {
  const ctx = await requireActiveInternContext();
  const data = await getDomainProjectsForIntern(ctx.userId);

  return (
    <InternPortalShell>
      {!data ? (
        <div className="border border-white/15 bg-white/5 p-8 text-center">
          <h1 className="font-display text-xl font-bold text-white">No Active Enrollment</h1>
          <p className="mt-2 text-sm text-white/65">
            Contact your administrator to assign your domain enrollment.
          </p>
        </div>
      ) : (
        <InternMyProjectsClient
          domainName={data.ctx.domain.name}
          domainColor={data.ctx.domain.accent_color}
          projects={data.projects as LibraryProjectItem[]}
        />
      )}
    </InternPortalShell>
  );
}
