import { requireAuthenticatedUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { brandConfig } from "@/config/brand";
import { StudentCertificatesClient } from "@/components/student/certificates-client";

export default async function StudentCertificatesPage() {
  const ctx = await requireAuthenticatedUser();
  const admin = createAdminSupabaseClient();

  const [{ data: certificates }, { data: enrollments }] = await Promise.all([
    admin
      .from("certificates")
      .select("*")
      .eq("student_id", ctx.userId)
      .order("created_at", { ascending: false }),
    admin
      .from("enrollments")
      .select("id, approved_projects_count, required_projects_count, certificate_eligible, admin_restriction, program:programs(title)")
      .eq("student_id", ctx.userId)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Certificates</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Track credential eligibility, download verified PDFs, and share your public verification URL.
        </p>
      </div>
      <StudentCertificatesClient
        certificates={certificates ?? []}
        enrollments={(enrollments ?? []).map((e) => ({
          ...e,
          program: e.program as unknown as { title: string } | null,
        }))}
        appUrl={brandConfig.domain}
      />
    </div>
  );
}
