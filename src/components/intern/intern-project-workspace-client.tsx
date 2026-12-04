"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileText,
  ListChecks,
  Loader2,
  Play,
  PauseCircle,
  RotateCcw,
  Bookmark,
  Save,
  ShieldCheck,
  Award,
  Activity,
} from "lucide-react";
import { toast } from "sonner";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { cn, formatDate } from "@/lib/utils";

interface WorkspaceProps {
  domain: { name: string; accent_color: string };
  project: {
    id: string;
    code: string;
    title: string;
    overview: string;
    difficulty: string;
    estimated_hours: number;
    tech_stack: string[];
    skills_developed?: string[];
  };
  version: {
    problem_statement?: string;
    learning_objectives?: string[];
    required_features?: string[];
    step_by_step_requirements?: string[];
    advanced_challenges?: string[];
    expected_deliverables?: string[];
  } | null;
  milestones: Array<{
    id: string;
    title: string;
    description: string;
    phase_label: string;
    estimated_hours: number;
  }>;
  requirements: Array<{
    id: string;
    requirement_type: string;
    title: string;
    description: string;
  }>;
  resources: Array<{
    id: string;
    title: string;
    url: string;
    category: string;
    description: string;
    is_free: boolean;
  }>;
  deliverables: Array<{
    id: string;
    title: string;
    deliverable_type: string;
    description: string;
    is_required: boolean;
  }>;
  rubrics: Array<{
    id: string;
    criterion: string;
    description: string;
    max_points: number;
    weight_percentage: number;
  }>;
  assignment: {
    id: string;
    status: string;
    personal_progress_percentage: number;
    started_at: string | null;
    last_activity_at: string | null;
  } | null;
  initialMilestoneProgress: Record<string, { is_completed: boolean; completed_at: string | null }>;
  initialNotes: string;
  activityTimeline: Array<{
    id: string;
    event_type: string;
    created_at: string;
    metadata: Record<string, unknown>;
  }>;
}

export function InternProjectWorkspaceClient(props: WorkspaceProps) {
  const router = useRouter();
  const [assignment, setAssignment] = React.useState(props.assignment);
  const [milestoneProgress, setMilestoneProgress] = React.useState(
    props.initialMilestoneProgress
  );
  const [personalPct, setPersonalPct] = React.useState(
    props.assignment?.personal_progress_percentage ?? 0
  );
  const [notes, setNotes] = React.useState(props.initialNotes);
  const [busyAction, setBusyAction] = React.useState<string | null>(null);
  const [togglingMilestone, setTogglingMilestone] = React.useState<string | null>(null);
  const [savingNotes, setSavingNotes] = React.useState(false);

  const isStartedOrSelected = Boolean(assignment);
  const status = assignment?.status ?? "not_started";

  const handleProjectAction = async (action: "select" | "start" | "stop" | "restart") => {
    setBusyAction(action);
    try {
      const res = await fetch(`/api/intern/projects/${props.project.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Action failed.");
        return;
      }
      setAssignment(data.assignment);
      toast.success(
        action === "start" || action === "restart"
          ? "Project active in your workspace."
          : action === "stop"
          ? "Project paused/stopped."
          : "Project added to your selection."
      );
      router.refresh();
    } catch {
      toast.error("Network error.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleMilestone = async (milestoneId: string, nextVal: boolean) => {
    if (!isStartedOrSelected) {
      toast.error("Start the project first to track milestones.");
      return;
    }
    setTogglingMilestone(milestoneId);
    try {
      const res = await fetch(`/api/intern/projects/${props.project.id}/milestones`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ milestoneId, isCompleted: nextVal }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update milestone.");
        return;
      }
      setMilestoneProgress((prev) => ({
        ...prev,
        [milestoneId]: {
          is_completed: nextVal,
          completed_at: nextVal ? new Date().toISOString() : null,
        },
      }));
      setPersonalPct(data.personalProgress);
      toast.success(nextVal ? "Milestone completed (personal progress)." : "Milestone unchecked.");
    } catch {
      toast.error("Network error.");
    } finally {
      setTogglingMilestone(null);
    }
  };

  const handleSaveNotes = async () => {
    if (!isStartedOrSelected) return;
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/intern/projects/${props.project.id}/notes`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: notes }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save notes.");
        return;
      }
      toast.success("Personal notes saved.");
    } catch {
      toast.error("Network error.");
    } finally {
      setSavingNotes(false);
    }
  };

  const mandatoryReqs = props.requirements.filter((r) => r.requirement_type === "mandatory");
  const optionalReqs = props.requirements.filter((r) => r.requirement_type !== "mandatory");
  const completedCount = props.milestones.filter(
    (m) => milestoneProgress[m.id]?.is_completed
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/intern/projects"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/70 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Return to Project Library
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="#resources-section"
            className="border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/10"
          >
            View Resources
          </a>
          <a
            href="#requirements-section"
            className="border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/10"
          >
            View Requirements
          </a>
        </div>
      </div>

      {/* Header Card */}
      <GeometricCard
        accentColor={props.domain.accent_color}
        surface="dark"
        cut={22}
        interactive={false}
      >
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs font-bold text-white/80">
              {props.project.code}
            </span>
            <span
              className="px-2.5 py-0.5 text-xs font-bold uppercase"
              style={{
                backgroundColor: `${props.domain.accent_color}22`,
                color: props.domain.accent_color,
              }}
            >
              {props.domain.name}
            </span>
            <span className="border border-white/15 bg-white/5 px-2.5 py-0.5 text-xs font-semibold uppercase text-white/80">
              {props.project.difficulty}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-white/65">
              <Clock className="h-3.5 w-3.5" /> ~{props.project.estimated_hours} hours
            </span>
            <span className="border border-[#34A853]/40 bg-[#34A853]/15 px-2.5 py-0.5 text-xs font-bold uppercase text-[#34A853]">
              Status: {status.replace("_", " ")}
            </span>
          </div>

          <h1 className="mt-4 font-display text-2xl font-extrabold text-white sm:text-3xl">
            {props.project.title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/75">
            {props.project.overview}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {props.project.tech_stack.map((t) => (
              <span
                key={t}
                className="border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-white/85"
              >
                {t}
              </span>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {!isStartedOrSelected && (
              <>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleProjectAction("start")}
                  className="clip-diagonal-cut-sm inline-flex items-center gap-2 bg-[#4285F4] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#3367D6] disabled:opacity-60"
                >
                  {busyAction === "start" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                  Start Project
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleProjectAction("select")}
                  className="inline-flex items-center gap-2 border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/10 disabled:opacity-60"
                >
                  <Bookmark className="h-4 w-4" /> Select for Later
                </button>
              </>
            )}

            {status === "selected" && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => handleProjectAction("start")}
                className="clip-diagonal-cut-sm inline-flex items-center gap-2 bg-[#34A853] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#2B8A44]"
              >
                <Play className="h-4 w-4" /> Start Workspace Now
              </button>
            )}

            {status === "in_progress" && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => handleProjectAction("stop")}
                className="inline-flex items-center gap-2 border border-white/20 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white/80 hover:bg-white/10"
              >
                <PauseCircle className="h-4 w-4" /> Pause / Stop Project
              </button>
            )}

            {status === "stopped" && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => handleProjectAction("restart")}
                className="clip-diagonal-cut-sm inline-flex items-center gap-2 bg-[#34A853] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#2B8A44]"
              >
                <RotateCcw className="h-4 w-4" /> Restart Project
              </button>
            )}

            {isStartedOrSelected && (
              <Link
                href={`/intern/projects/${props.project.id}/submit`}
                className="clip-diagonal-cut-sm inline-flex items-center gap-2 bg-[#FBBC05] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#171717] hover:bg-[#E5AA04]"
              >
                {status === "revision_required"
                  ? "Resubmit Project"
                  : ["submitted", "under_review", "approved"].includes(status)
                  ? "View Submission"
                  : "Submit Project"}
              </Link>
            )}
          </div>
        </div>
      </GeometricCard>

      {/* Main Two-Column Workspace */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Problem, Milestones, Requirements, Deliverables, Rubrics */}
        <div className="space-y-6 lg:col-span-2">
          {/* Problem Statement & Objectives */}
          <GeometricCard accentColor="#4285F4" surface="dark" cut={16} interactive={false}>
            <div className="space-y-4 p-6">
              <h2 className="font-display text-lg font-bold text-white">Problem Statement</h2>
              <p className="text-sm leading-relaxed text-white/75">
                {props.version?.problem_statement || props.project.overview}
              </p>

              {(props.version?.learning_objectives?.length ?? 0) > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#4285F4]">
                    Learning Objectives
                  </h3>
                  <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                    {props.version?.learning_objectives?.map((obj) => (
                      <li key={obj} className="flex items-start gap-2 text-xs text-white/80">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#34A853]" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </GeometricCard>

          {/* Interactive Milestone Checklist */}
          <GeometricCard accentColor="#34A853" surface="dark" cut={16} interactive={false}>
            <div className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ListChecks className="h-5 w-5 text-[#34A853]" />
                  <h2 className="font-display text-lg font-bold text-white">
                    Project Roadmap & Milestones
                  </h2>
                </div>
                <span className="text-xs font-bold text-[#34A853]">
                  {completedCount} / {props.milestones.length} ({personalPct}% personal)
                </span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden bg-white/10">
                <div
                  className="h-full bg-[#34A853] transition-all duration-300"
                  style={{ width: `${personalPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-white/50">
                Self-reported learning milestones help you pace your work. Verified program completion requires Phase 3 administrator review.
              </p>

              <div className="mt-4 space-y-3">
                {props.milestones.map((m, idx) => {
                  const done = Boolean(milestoneProgress[m.id]?.is_completed);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      disabled={!isStartedOrSelected || togglingMilestone === m.id}
                      onClick={() => handleToggleMilestone(m.id, !done)}
                      className={cn(
                        "flex w-full items-start gap-3 border p-4 text-left transition",
                        done
                          ? "border-[#34A853]/40 bg-[#34A853]/10"
                          : "border-white/10 bg-white/[0.02] hover:border-white/25",
                        !isStartedOrSelected && "cursor-not-allowed opacity-70"
                      )}
                    >
                      {togglingMilestone === m.id ? (
                        <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-[#4285F4]" />
                      ) : done ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#34A853]" />
                      ) : (
                        <Circle className="mt-0.5 h-5 w-5 shrink-0 text-white/40" />
                      )}
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold text-white">
                            {idx + 1}. {m.title}
                          </span>
                          <span className="text-[11px] text-white/50">
                            {m.phase_label} · ~{m.estimated_hours}h
                          </span>
                        </div>
                        {m.description && (
                          <p className="mt-1 text-xs text-white/65">{m.description}</p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </GeometricCard>

          {/* Requirements */}
          <div id="requirements-section">
            <GeometricCard accentColor="#FBBC05" surface="dark" cut={16} interactive={false}>
              <div className="space-y-4 p-6">
                <h2 className="font-display text-lg font-bold text-white">
                  Project Requirements
                </h2>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#FBBC05]">
                    Mandatory Features
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-white/80">
                    {(mandatoryReqs.length > 0
                      ? mandatoryReqs.map((r) => r.title)
                      : props.version?.required_features ?? []
                    ).map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#FBBC05]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {(optionalReqs.length > 0 || (props.version?.advanced_challenges?.length ?? 0) > 0) && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white/60">
                      Optional Advanced Challenges
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs text-white/70">
                      {(optionalReqs.length > 0
                        ? optionalReqs.map((r) => r.title)
                        : props.version?.advanced_challenges ?? []
                      ).map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-white/40" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </GeometricCard>
          </div>

          {/* Expected Deliverables & Evaluation Rubric */}
          <div className="grid gap-6 md:grid-cols-2">
            <GeometricCard accentColor="#4285F4" surface="dark" cut={14} interactive={false}>
              <div className="p-5">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#4285F4]" />
                  <h2 className="font-display text-base font-bold text-white">
                    Expected Deliverables (Phase 3)
                  </h2>
                </div>
                <ul className="mt-3 space-y-2 text-xs text-white/75">
                  {(props.deliverables.length > 0
                    ? props.deliverables.map((d) => d.title)
                    : props.version?.expected_deliverables ?? []
                  ).map((d) => (
                    <li key={d} className="border-l-2 border-[#4285F4]/60 pl-2.5">
                      {d}
                    </li>
                  ))}
                </ul>
              </div>
            </GeometricCard>

            <GeometricCard accentColor="#EA4335" surface="dark" cut={14} interactive={false}>
              <div className="p-5">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-[#EA4335]" />
                  <h2 className="font-display text-base font-bold text-white">
                    Planned Evaluation Rubric
                  </h2>
                </div>
                <ul className="mt-3 space-y-2.5 text-xs">
                  {props.rubrics.map((r) => (
                    <li key={r.id} className="border-b border-white/10 pb-2 last:border-0">
                      <div className="flex justify-between font-bold text-white">
                        <span>{r.criterion}</span>
                        <span className="text-[#EA4335]">{r.max_points} pts</span>
                      </div>
                      <p className="mt-0.5 text-white/60">{r.description}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </GeometricCard>
          </div>
        </div>

        {/* Right Column: Personal Notes, Learning Resources, Activity Timeline */}
        <div className="space-y-6">
          {/* Personal Notes */}
          <GeometricCard accentColor="#34A853" surface="dark" cut={16} interactive={false}>
            <div className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-white">Personal Notes</h2>
                <ShieldCheck className="h-4 w-4 text-[#34A853]" />
              </div>
              <p className="mt-1 text-[11px] text-white/55">
                Private to your account. Synced across devices.
              </p>
              <textarea
                rows={7}
                value={notes}
                disabled={!isStartedOrSelected}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  isStartedOrSelected
                    ? "Jot down architecture decisions, commands, or blockers..."
                    : "Start this project to unlock personal notes."
                }
                className="mt-3 w-full border border-white/15 bg-[#0B0E14] p-3 text-xs text-white placeholder:text-white/35 focus:border-[#34A853] focus:outline-none disabled:opacity-50"
              />
              <button
                type="button"
                disabled={!isStartedOrSelected || savingNotes}
                onClick={handleSaveNotes}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 bg-[#34A853] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#2B8A44] disabled:opacity-50"
              >
                {savingNotes ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Save Notes
              </button>
            </div>
          </GeometricCard>

          {/* Learning Resources */}
          <div id="resources-section">
            <GeometricCard accentColor="#4285F4" surface="dark" cut={16} interactive={false}>
              <div className="p-5">
                <h2 className="font-display text-base font-bold text-white">
                  Learning Resources
                </h2>
                <ul className="mt-3 space-y-2.5">
                  {props.resources.map((res) => (
                    <li key={res.id}>
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group block border border-white/10 bg-white/[0.02] p-3 transition hover:border-[#4285F4]/50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white group-hover:text-[#4285F4]">
                            {res.title}
                          </span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-white/40 group-hover:text-[#4285F4]" />
                        </div>
                        <p className="mt-1 text-[11px] text-white/55">{res.description}</p>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </GeometricCard>
          </div>

          {/* Project Activity Timeline */}
          <GeometricCard accentColor="#FBBC05" surface="dark" cut={16} interactive={false}>
            <div className="p-5">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#FBBC05]" />
                <h2 className="font-display text-base font-bold text-white">
                  Project Activity
                </h2>
              </div>
              {props.activityTimeline.length === 0 ? (
                <p className="mt-3 text-xs text-white/50">No activity recorded yet.</p>
              ) : (
                <ul className="mt-3 space-y-2.5 text-xs">
                  {props.activityTimeline.map((a) => (
                    <li key={a.id} className="border-l-2 border-[#FBBC05]/50 pl-2.5">
                      <p className="font-semibold text-white">
                        {a.event_type.replaceAll("_", " ").toUpperCase()}
                      </p>
                      <p className="text-[10px] text-white/45">{formatDate(a.created_at)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </GeometricCard>
        </div>
      </div>
    </div>
  );
}
