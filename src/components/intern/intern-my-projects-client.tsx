"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Clock, FolderKanban } from "lucide-react";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { formatDate } from "@/lib/utils";
import type { LibraryProjectItem } from "./intern-project-library-client";

interface Props {
  domainName: string;
  domainColor: string;
  projects: LibraryProjectItem[];
}

export function InternMyProjectsClient({ domainName, domainColor, projects }: Props) {
  const [tab, setTab] = React.useState<"all" | "in_progress">("all");

  const activeProjects = React.useMemo(
    () =>
      projects.filter((p) =>
        ["selected", "in_progress", "stopped", "submitted", "under_review", "revision_required", "approved", "rejected"].includes(
          p.assignment_status
        )
      ),
    [projects]
  );

  const displayed = React.useMemo(() => {
    if (tab === "in_progress") {
      return activeProjects.filter((p) => p.assignment_status === "in_progress");
    }
    return activeProjects;
  }, [activeProjects, tab]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
            My Projects
          </h1>
          <p className="mt-1 text-sm text-white/65">
            Track your selected and in-progress {domainName} projects.
          </p>
        </div>

        <Link
          href="/intern/projects"
          className="clip-diagonal-cut-sm inline-flex items-center gap-2 bg-[#4285F4] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#3367D6]"
        >
          Explore Domain Library <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Tabs (future Submitted / Approved tabs hidden until Phase 3) */}
      <div className="flex gap-2 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setTab("all")}
          className={`px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
            tab === "all"
              ? "bg-[#EA4335] text-white"
              : "bg-white/5 text-white/65 hover:text-white"
          }`}
        >
          All Projects ({activeProjects.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("in_progress")}
          className={`px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
            tab === "in_progress"
              ? "bg-[#EA4335] text-white"
              : "bg-white/5 text-white/65 hover:text-white"
          }`}
        >
          In Progress ({activeProjects.filter((p) => p.assignment_status === "in_progress").length})
        </button>
      </div>

      {displayed.length === 0 ? (
        <GeometricCard accentColor={domainColor} surface="dark" cut={18} interactive={false}>
          <div className="p-10 text-center">
            <FolderKanban className="mx-auto h-10 w-10 text-white/35" />
            <h2 className="mt-3 font-display text-lg font-bold text-white">
              No projects started yet
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs text-white/60">
              Browse your {domainName} project library, choose a project that matches your skill level, and start building in your personal workspace.
            </p>
            <Link
              href="/intern/projects"
              className="mt-5 inline-flex items-center gap-2 bg-[#4285F4] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#3367D6]"
            >
              Browse Project Library <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </GeometricCard>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {displayed.map((p) => (
            <GeometricCard key={p.id} accentColor={domainColor} surface="dark" cut={16}>
              <div className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-white/75">{p.code}</span>
                  <div className="flex items-center gap-2">
                    <span className="border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase text-white/80">
                      {p.difficulty}
                    </span>
                    <span className="border border-[#34A853]/40 bg-[#34A853]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#34A853]">
                      {p.assignment_status.replace("_", " ")}
                    </span>
                  </div>
                </div>

                <h3 className="mt-3 font-display text-lg font-bold text-white">{p.title}</h3>

                <div className="mt-4">
                  <div className="flex justify-between text-[11px] text-white/65">
                    <span>Personal Milestone Progress</span>
                    <span className="font-bold text-[#34A853]">
                      {p.personal_progress_percentage}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full bg-white/10">
                    <div
                      className="h-full bg-[#34A853] transition-all"
                      style={{ width: `${p.personal_progress_percentage}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-white/55">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {(p as unknown as { started_at?: string | null }).started_at
                      ? `Started ${formatDate((p as unknown as { started_at: string }).started_at)}`
                      : "Selected"}
                  </span>
                  <Link
                    href={`/intern/projects/${p.id}`}
                    className="inline-flex items-center gap-1 bg-[#4285F4] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#3367D6]"
                  >
                    Continue Project <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </GeometricCard>
          ))}
        </div>
      )}
    </div>
  );
}
