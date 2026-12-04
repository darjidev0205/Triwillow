import { requirePermission } from "@/lib/auth/session";
import { AdminCertificateTemplatesClient } from "@/components/admin/admin-certificate-templates-client";

export default async function AdminCertificateTemplatesPage() {
  await requirePermission("certificates.manage");
  return <AdminCertificateTemplatesClient />;
}
