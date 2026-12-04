import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminTeamClient } from "@/components/admin/team-client";

export default async function AdminTeamPage() {
  const ctx = await requirePermission("team.manage");
  const admin = createAdminSupabaseClient();

  const [{ data: admins }, { data: roles }, { data: invitations }] = await Promise.all([
    admin
      .from("profiles")
      .select("id, full_name, email, account_status, created_at, last_login_at, user_roles(role:roles(id, name, slug))")
      .eq("account_type", "admin")
      .order("created_at", { ascending: true }),
    admin.from("roles").select("id, name, slug").order("name", { ascending: true }),
    admin.from("admin_invitations").select("id, email, full_name, status, expires_at").order("created_at", { ascending: false }).limit(20),
  ]);

  const members = (admins ?? []).map((a) => ({
    id: a.id,
    full_name: a.full_name,
    email: a.email,
    account_status: a.account_status,
    created_at: a.created_at,
    last_login_at: a.last_login_at,
    roles: ((a.user_roles ?? []) as unknown as { role: { id: string; name: string; slug: string } | null }[])
      .map((ur) => ur.role)
      .filter((r): r is { id: string; name: string; slug: string } => Boolean(r)),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Admin Team Management</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Invite administrators with secure expiring tokens, assign roles, and manage access status.
        </p>
      </div>
      <AdminTeamClient
        members={members}
        invitations={invitations ?? []}
        roles={roles ?? []}
        currentUserId={ctx.userId}
      />
    </div>
  );
}
