import { InternPortalShell } from "@/components/intern/intern-portal-shell";
import { InternDashboardLoader } from "@/components/intern/intern-dashboard-loader";

export default async function InternDashboardPage() {
  return (
    <InternPortalShell>
      <InternDashboardLoader />
    </InternPortalShell>
  );
}
