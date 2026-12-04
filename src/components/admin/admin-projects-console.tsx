"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Copy,
  Archive,
  Eye,
  Pencil,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { GeometricCard } from "@/components/ui/geometric-primitives";

interface AdminProjectRow {
  id: string;
  domain_id: string;
  code: string;
  title: string;
  difficulty: string;
  estimated_hours: number;
  is_published: boolean;
  is_archived: boolean;
  display_order: number;
  domain?: { name: string; accent_color: string } | null;
}

interface DomainOption {
  id: string;
  name: string;
  accent_color: string;
}

export function AdminProjectsConsole({
  projects,
  domains,
  initialDomainId = "all",
}: {
  projects: AdminProjectRow[];
  domains: DomainOption[];
  initialDomainId?: string;
}) {
  const router = useRouter();
  const [domainFilter, setDomainFilter] = React.useState(initialDomainId);
  const [query, setQuery] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (domainFilter !== "all" && p.domain_id !== domainFilter) return false;
      if (q && !`${p.code} ${p.title}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [projects, domainFilter, query]);

  const togglePublish = async (p: AdminProjectRow) => {
    const res = await fetch(`/api/admin/projects/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: !p.is_published }),
    });
    if (!res.ok) {
      toast.error("Failed to update publish status.");
      return;
    }
    toast.success(p.is_published ? "Project unpublished." : "Project published.");
    router.refresh();
  };

  const duplicateProject = async (id: string) => {
    const res = await fetch(`/api/admin/projects/${id}`, { method: "POST" });
    if (!res.ok) {
      toast.error("Failed to duplicate project.");
      return;
    }
    toast.success("Project duplicated as draft.");
    router.refresh();
  };

  const archiveProject = async (id: string) => {
    const res = await fetch(`/api/admin/projects/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Failed to archive project.");
      return;
    }
    toast.success("Project archived (historical records preserved).");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">
            Project Library Management
          </h1>
          <p className="mt-1 text-sm text-white/65">
            {projects.length} projects across {domains.length} domains.
          </p>
        </div>

        <Link
          href="/admin/projects/new"
          className="clip-diagonal-cut-sm inline-flex items-center gap-2 bg-[#4285F4] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#3367D6]"
        >
          <Plus className="h-4 w-4" /> New Project
        </Link>
      </div>

      <div className="grid gap-3 border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by project code or title..."
            className="w-full border border-white/15 bg-[#0B0E14] py-2 pr-3 pl-9 text-sm text-white"
          />
        </div>
        <select
          value={domainFilter}
          onChange={(e) => setDomainFilter(e.target.value)}
          className="border border-white/15 bg-[#0B0E14] px-3 py-2 text-sm text-white"
        >
          <option value="all">All Domains ({domains.length})</option>
          {domains.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      <GeometricCard accentColor="#4285F4" surface="dark" cut={16} interactive={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-white/[0.03] text-[11px] uppercase tracking-wider text-white/60">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Domain</th>
                <th className="px-4 py-3">Difficulty</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-mono font-bold text-white/85">{p.code}</td>
                  <td className="px-4 py-3 font-semibold text-white">{p.title}</td>
                  <td className="px-4 py-3 text-white/70">{p.domain?.name ?? "—"}</td>
                  <td className="px-4 py-3 uppercase text-white/70">{p.difficulty}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => togglePublish(p)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase ${
                        p.is_archived
                          ? "bg-white/10 text-white/50"
                          : p.is_published
                          ? "bg-[#34A853]/20 text-[#34A853]"
                          : "bg-[#FBBC05]/20 text-[#FBBC05]"
                      }`}
                    >
                      {p.is_published ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      {p.is_archived ? "Archived" : p.is_published ? "Published" : "Draft"}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      <Link
                        href={`/admin/projects/${p.id}`}
                        className="border border-white/15 p-1.5 text-white/75 hover:text-white"
                        title="Preview"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href={`/admin/projects/${p.id}/edit`}
                        className="border border-white/15 p-1.5 text-white/75 hover:text-white"
                        title="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => duplicateProject(p.id)}
                        className="border border-white/15 p-1.5 text-white/75 hover:text-white"
                        title="Duplicate"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      {!p.is_archived && (
                        <button
                          type="button"
                          onClick={() => archiveProject(p.id)}
                          className="border border-white/15 p-1.5 text-[#EA4335]/80 hover:text-[#EA4335]"
                          title="Archive"
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GeometricCard>
    </div>
  );
}
