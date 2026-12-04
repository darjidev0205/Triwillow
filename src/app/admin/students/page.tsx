import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { formatDate } from "@/lib/utils";
import { Badge, EmptyState } from "@/components/ui/primitives";

export default async function AdminStudentsPage() {
  await requirePermission("students.view");
  const admin = createAdminSupabaseClient();

  const { data: students } = await admin
    .from("profiles")
    .select("*")
    .eq("account_type", "student")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Students Directory</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Registered student accounts ({students?.length ?? 0}).
        </p>
      </div>

      {!students || students.length === 0 ? (
        <EmptyState title="No students registered yet" description="Student accounts appear here after signup." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-xs uppercase text-[#666666]">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">College / Course</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {students.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-semibold text-[#171717]">{s.full_name}</td>
                  <td className="px-4 py-3 text-xs text-[#666666]">{s.email}</td>
                  <td className="px-4 py-3 text-xs text-[#666666]">
                    {s.college || "—"} {s.course ? `• ${s.course}` : ""}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={s.account_status === "active" ? "green" : "red"} className="capitalize">
                      {s.account_status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#666666]">{formatDate(s.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
