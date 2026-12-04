import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminRolesClient } from "@/components/admin/roles-client";

export default async function AdminRolesPage() {
  await requirePermission("roles.manage");
  const admin = createAdminSupabaseClient();

  const [{ data: roles }, { data: permissions }, { data: rp }] = await Promise.all([
    admin.from("roles").select("*").order("is_system", { ascending: false }),
    admin.from("permissions").select("*").order("module", { ascending: true }),
    admin.from("role_permissions").select("role_id, permission_id"),
  ]);

  const map = new Map<string, string[]>();
  for (const row of rp ?? []) {
    const arr = map.get(row.role_id) ?? [];
    arr.push(row.permission_id);
    map.set(row.role_id, arr);
  }

  const enrichedRoles = (roles ?? []).map((r) => ({
    ...r,
    permissionIds: map.get(r.id) ?? [],
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">
          Roles & Granular Permissions
        </h1>
        <p className="mt-1 text-sm text-[#666666]">
          Configure system roles or create custom roles with least-privilege permissions.
        </p>
      </div>
      <AdminRolesClient roles={enrichedRoles} permissions={permissions ?? []} />
    </div>
  );
}
