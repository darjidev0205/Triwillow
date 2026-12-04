import Link from "next/link";
import {
  Calendar,
  Clock,
  Layers,
  FolderKanban,
  Compass,
  BookOpen,
  TrendingUp,
  Activity,
  Lock,
} from "lucide-react";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { formatDate } from "@/lib/utils";

export interface Phase1InternPortalProps {
  fullName: string;
  email: string;
  internId: string;
  domainName: string;
  domainColor: string;
  programName: string;
  durationDays: number;
  startDate: string;
  endDate: string;
  daysRemaining: number | null;
  enrollmentStatus: string;
  batchName: string | null;
  unreadNotifications: number;
  availableProjectsCount: number;
  requiredProjectsCount: number;
  selectedProjectsCount: number;
  startedProjectsCount: number;
  approvedProjectsCount: number;
  verifiedProgressPct: number;
  recentActivity: Array<{
    id: string;
    event_type: string;
    created_at: string;
    metadata: Record<string, unknown>;
  }>;
}

export function Phase1InternDashboard(props: Phase1InternPortalProps) {
  const firstName = props.fullName.split(" ")[0] || props.fullName;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <GeometricCard accentColor={props.domainColor} surface="dark" cut={22} interactive={false}>
        <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="border border-[#34A853]/40 bg-[#34A853]/15 px-2.5 py-0.5 font-mono text-xs font-bold text-[#34A853]">
                {props.internId}
              </span>
              <span
                className="px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: `${props.domainColor}22`,
                  color: props.domainColor,
                }}
              >
                {props.domainName}
              </span>
              <span className="border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-white/80">
                {props.enrollmentStatus.replace("_", " ")}
              </span>
              {props.batchName && (
                <span className="border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] text-white/70">
                  Batch: {props.batchName}
                </span>
              )}
            </div>

            <h1 className="mt-4 font-display text-2xl font-extrabold text-white sm:text-3xl">
              Welcome back, {firstName}! Your next big idea starts here.
            </h1>
            <p className="mt-1.5 text-sm text-white/65">
              {props.programName} · Registered Email:{" "}
              <span className="text-white/90">{props.email}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/intern/projects"
              className="clip-diagonal-cut-sm inline-flex items-center gap-2 bg-[#4285F4] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#3367D6]"
            >
              <Compass className="h-4 w-4" />
              Explore Projects
            </Link>
            <Link
              href="/intern/my-projects"
              className="clip-diagonal-cut-sm inline-flex items-center gap-2 border border-white/20 bg-white/5 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-white/10"
            >
              <FolderKanban className="h-4 w-4" />
              My Projects ({props.startedProjectsCount})
            </Link>
          </div>
        </div>
      </GeometricCard>

      {/* Summary Metrics (Horizontal Scroll on Mobile, Grid on Desktop) */}
      <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-2 md:overflow-visible lg:grid-cols-4">
        <div className="min-w-[230px] snap-start md:min-w-0">
          <GeometricCard accentColor="#4285F4" surface="dark" cut={14}>
            <div className="p-5">
              <div className="flex items-center justify-between text-white/60">
                <span className="text-[11px] font-bold uppercase tracking-wider">Domain Projects</span>
                <Compass className="h-4 w-4 text-[#4285F4]" />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-white">
                {props.availableProjectsCount} Available
              </p>
              <p className="mt-1 text-xs text-white/55">
                {props.requiredProjectsCount} approved required for completion
              </p>
            </div>
          </GeometricCard>
        </div>

        <div className="min-w-[230px] snap-start md:min-w-0">
          <GeometricCard accentColor="#FBBC05" surface="dark" cut={14}>
            <div className="p-5">
              <div className="flex items-center justify-between text-white/60">
                <span className="text-[11px] font-bold uppercase tracking-wider">Active Workspace</span>
                <FolderKanban className="h-4 w-4 text-[#FBBC05]" />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-white">
                {props.startedProjectsCount} Started
              </p>
              <p className="mt-1 text-xs text-white/55">
                {props.selectedProjectsCount} selected in your queue
              </p>
            </div>
          </GeometricCard>
        </div>

        <div className="min-w-[230px] snap-start md:min-w-0">
          <GeometricCard accentColor="#34A853" surface="dark" cut={14}>
            <div className="p-5">
              <div className="flex items-center justify-between text-white/60">
                <span className="text-[11px] font-bold uppercase tracking-wider">Program Schedule</span>
                <Clock className="h-4 w-4 text-[#34A853]" />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-white">
                {props.daysRemaining !== null ? `${props.daysRemaining} Days Left` : `${props.durationDays} Days`}
              </p>
              <p className="mt-1 text-xs text-white/55">
                {formatDate(props.startDate)} → {formatDate(props.endDate)}
              </p>
            </div>
          </GeometricCard>
        </div>

        <div className="min-w-[230px] snap-start md:min-w-0">
          <GeometricCard accentColor="#EA4335" surface="dark" cut={14}>
            <div className="p-5">
              <div className="flex items-center justify-between text-white/60">
                <span className="text-[11px] font-bold uppercase tracking-wider">Verified Progress</span>
                <TrendingUp className="h-4 w-4 text-[#EA4335]" />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-white">
                {props.verifiedProgressPct}%
              </p>
              <p className="mt-1 text-xs text-white/55">
                {props.approvedProjectsCount} / {props.requiredProjectsCount} approved (Phase 3 review)
              </p>
            </div>
          </GeometricCard>
        </div>
      </div>

      {/* Main Workspace Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Quick Actions & Locked Modules */}
        <div className="space-y-4 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <Link href="/intern/projects" className="group block">
              <GeometricCard accentColor="#4285F4" surface="dark" cut={14}>
                <div className="p-5">
                  <div className="flex items-center gap-2 text-[#4285F4]">
                    <Layers className="h-4 w-4" />
                    <span className="text-xs font-bold uppercase tracking-wider">Project Library</span>
                  </div>
                  <p className="mt-2 text-base font-bold text-white group-hover:text-[#4285F4]">
                    Browse {props.domainName} Projects
                  </p>
                  <p className="mt-1 text-xs text-white/60">
                    Filter by difficulty, tech stack, and duration. Start any project in your personal workspace.
                  </p>
                </div>
              </GeometricCard>
            </Link>

            <Link href="/intern/resources" className="group block">
              <GeometricCard accentColor="#34A853" surface="dark" cut={14}>
                <div className="p-5">
                  <div className="flex items-center gap-2 text-[#34A853]">
                    <BookOpen className="h-4 w-4" />
                    <span className="text-xs font-bold uppercase tracking-wider">Learning Resources</span>
                  </div>
                  <p className="mt-2 text-base font-bold text-white group-hover:text-[#34A853]">
                    Curated Docs & Tools
                  </p>
                  <p className="mt-1 text-xs text-white/60">
                    Official documentation, datasets, and free-tier developer references for your track.
                  </p>
                </div>
              </GeometricCard>
            </Link>
          </div>

          <GeometricCard accentColor="#FBBC05" surface="dark" cut={14} interactive={false}>
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2 text-[#FBBC05]">
                  <Lock className="h-4 w-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Submissions & Certificate Issuance
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-white">
                  Project reviews unlock in Phase 3; Certificates unlock after verified completion.
                </p>
                <p className="mt-1 text-xs text-white/60">
                  Self-checked milestones track your personal learning pace and do not count as verified approvals.
                </p>
              </div>
              <Link
                href="/intern/certificates"
                className="shrink-0 border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-white/85 hover:bg-white/10"
              >
                View Requirements
              </Link>
            </div>
          </GeometricCard>
        </div>

        {/* Recent Activity */}
        <GeometricCard accentColor="#4285F4" surface="dark" cut={16} interactive={false}>
          <div className="p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#4285F4]" />
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                  Recent Activity
                </h2>
              </div>
              <Calendar className="h-4 w-4 text-white/40" />
            </div>

            {props.recentActivity.length === 0 ? (
              <div className="mt-6 border border-dashed border-white/15 p-5 text-center">
                <p className="text-xs text-white/60">
                  No project activity yet. Explore your domain library and start your first project.
                </p>
                <Link
                  href="/intern/projects"
                  className="mt-3 inline-block text-xs font-bold text-[#4285F4] hover:underline"
                >
                  Open Project Library →
                </Link>
              </div>
            ) : (
              <ul className="mt-4 space-y-3">
                {props.recentActivity.map((act) => {
                  const title =
                    (act.metadata?.project_title as string) ||
                    (act.metadata?.milestone_title as string) ||
                    act.event_type.replaceAll("_", " ");
                  return (
                    <li
                      key={act.id}
                      className="border-l-2 border-[#4285F4]/60 pl-3 text-xs"
                    >
                      <p className="font-semibold text-white">
                        {act.event_type.replaceAll("_", " ").toUpperCase()}
                      </p>
                      <p className="truncate text-white/65">{title}</p>
                      <p className="mt-0.5 text-[10px] text-white/40">
                        {formatDate(act.created_at)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </GeometricCard>
      </div>
    </div>
  );
}
