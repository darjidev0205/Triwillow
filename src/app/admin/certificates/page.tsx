import { requirePermission, hasPermission } from "@/lib/auth/session";
import { AdminCertificatesPhase5Client } from "@/components/admin/admin-certificates-phase5-client";

export default async function AdminCertificatesPage() {
  const ctx = await requirePermission("certificates.view");
  return (
    <AdminCertificatesPhase5Client canManage={hasPermission(ctx, "certificates.manage")} />
  );
}
