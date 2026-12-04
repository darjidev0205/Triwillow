"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/primitives";

interface RoleItem {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  is_system: boolean;
  permissionIds: string[];
}

interface PermItem {
  id: string;
  code: string;
  module: string;
  description: string | null;
}

export function AdminRolesClient({
  roles,
  permissions,
}: {
  roles: RoleItem[];
  permissions: PermItem[];
}) {
  const router = useRouter();
  const [newRoleName, setNewRoleName] = React.useState("");
  const [newRoleDesc, setNewRoleDesc] = React.useState("");
  const [selectedRoleId, setSelectedRoleId] = React.useState(roles[0]?.id ?? "");

  const selectedRole = roles.find((r) => r.id === selectedRoleId);
  const [checkedIds, setCheckedIds] = React.useState<string[]>(selectedRole?.permissionIds ?? []);

  React.useEffect(() => {
    const r = roles.find((item) => item.id === selectedRoleId);
    setCheckedIds(r?.permissionIds ?? []);
  }, [selectedRoleId, roles]);

  const createRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newRoleName, description: newRoleDesc, permission_ids: [] }),
    });
    if (res.ok) {
      toast.success("Custom role created.");
      setNewRoleName("");
      setNewRoleDesc("");
      router.refresh();
    } else {
      const d = await res.json();
      toast.error(d.error || "Could not create role.");
    }
  };

  const savePermissions = async () => {
    if (!selectedRole) return;
    const res = await fetch("/api/admin/roles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role_id: selectedRole.id, permission_ids: checkedIds }),
    });
    if (res.ok) {
      toast.success(`Permissions updated for ${selectedRole.name}`);
      router.refresh();
    } else {
      toast.error("Failed to save permissions.");
    }
  };

  const togglePerm = (id: string) => {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-8">
      <form onSubmit={createRole} className="grid gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label>New Custom Role Name</Label>
          <Input required placeholder="e.g. Operations Auditor" value={newRoleName} onChange={(e) => setNewRoleName(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Description</Label>
          <Input placeholder="Optional summary" value={newRoleDesc} onChange={(e) => setNewRoleDesc(e.target.value)} />
        </div>
        <div className="flex items-end">
          <Button type="submit" variant="primary" className="w-full">
            Create Custom Role
          </Button>
        </div>
      </form>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {roles.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRoleId(r.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  r.id === selectedRoleId
                    ? "border-[#EA4335] bg-[#EA4335] text-white"
                    : "border-[#E5E7EB] bg-[#F8F9FA] text-[#171717]"
                }`}
              >
                {r.name}
              </button>
            ))}
          </div>
          {selectedRole && (
            <Button variant="dark" size="sm" onClick={savePermissions}>
              Save {selectedRole.name} Permissions
            </Button>
          )}
        </div>

        {selectedRole && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {permissions.map((perm) => (
              <label
                key={perm.id}
                className="flex items-start gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3 text-xs cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checkedIds.includes(perm.id)}
                  onChange={() => togglePerm(perm.id)}
                  className="mt-0.5 h-4 w-4 accent-[#4285F4]"
                />
                <div>
                  <p className="font-mono font-bold text-[#171717]">{perm.code}</p>
                  <p className="text-[#666666]">{perm.description}</p>
                  <Badge variant="neutral" className="mt-1">{perm.module}</Badge>
                </div>
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
