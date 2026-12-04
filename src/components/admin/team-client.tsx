"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

interface AdminMemberRow {
  id: string;
  full_name: string;
  email: string;
  account_status: string;
  created_at: string;
  last_login_at: string | null;
  roles: { id: string; name: string; slug: string }[];
}

export function AdminTeamClient({
  members,
  invitations,
  roles,
  currentUserId,
}: {
  members: AdminMemberRow[];
  invitations: { id: string; email: string; full_name: string; status: string; expires_at: string }[];
  roles: { id: string; name: string; slug: string }[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [roleId, setRoleId] = React.useState(roles[0]?.id ?? "");
  const [lastInviteUrl, setLastInviteUrl] = React.useState<string | null>(null);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, full_name: fullName, role_id: roleId }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error(d.error || "Failed to send invite");
      return;
    }
    toast.success("Administrator invitation created.");
    setLastInviteUrl(d.inviteUrl || null);
    setEmail("");
    setFullName("");
    router.refresh();
  };

  const handleAction = async (userId: string, action: string, newRoleId?: string) => {
    const res = await fetch("/api/admin/team", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, action, role_id: newRoleId }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error(d.error || "Operation failed");
      return;
    }
    toast.success("Administrator updated.");
    router.refresh();
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleInvite} className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#171717]">
          <UserPlus className="h-4 w-4 text-[#EA4335]" /> Invite Administrator
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Full Name</Label>
            <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Work Email</Label>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Assigned Role</Label>
            <select
              value={roleId}
              onChange={(e) => setRoleId(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <Button type="submit" variant="primary" size="sm">
          Create Expiring Invite
        </Button>

        {lastInviteUrl && (
          <div className="rounded-xl border border-[#4285F4]/30 bg-[#4285F4]/5 p-3 text-xs">
            <p className="font-semibold text-[#171717]">
              Email provider not configured — share this secure 48h invite link directly:
            </p>
            <p className="mt-1 break-all font-mono text-[#1967d2]">{lastInviteUrl}</p>
          </div>
        )}
      </form>

      <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-xs uppercase text-[#666666]">
            <tr>
              <th className="px-4 py-3">Administrator</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Last Login</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {members.map((m) => (
              <tr key={m.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-[#171717]">{m.full_name}</p>
                  <p className="text-xs text-[#666666]">{m.email}</p>
                </td>
                <td className="px-4 py-3">
                  <select
                    disabled={m.id === currentUserId}
                    value={m.roles[0]?.id ?? ""}
                    onChange={(e) => handleAction(m.id, "assign_role", e.target.value)}
                    className="h-8 rounded border border-[#E5E7EB] bg-white px-2 text-xs"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={m.account_status === "active" ? "green" : "red"} className="capitalize">
                    {m.account_status}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-xs text-[#666666]">{formatDate(m.last_login_at)}</td>
                <td className="px-4 py-3">
                  {m.id !== currentUserId && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        handleAction(m.id, m.account_status === "active" ? "suspend" : "reactivate")
                      }
                    >
                      {m.account_status === "active" ? "Suspend" : "Reactivate"}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {invitations.length > 0 && (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <h3 className="font-display text-base font-bold text-[#171717]">Recent Invitations</h3>
          <div className="mt-3 divide-y divide-[#E5E7EB] text-xs">
            {invitations.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between py-2.5">
                <span>
                  <strong>{inv.full_name}</strong> ({inv.email})
                </span>
                <div className="flex items-center gap-2">
                  <Badge variant="neutral" className="capitalize">{inv.status}</Badge>
                  <span className="text-[#666666]">Expires {formatDate(inv.expires_at)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
