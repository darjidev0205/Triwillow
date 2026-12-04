"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Clock,
  ArrowRight,
  Play,
  Sparkles,
  Filter,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { cn } from "@/lib/utils";

export interface LibraryProjectItem {
  id: string;
  code: string;
  title: string;
  short_description?: string | null;
  overview: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimated_hours: number;
  tech_stack: string[];
  skills_developed: string[];
  is_featured: boolean;
  is_recommended: boolean;
  is_mandatory: boolean;
  assignment_status: string;
  personal_progress_percentage: number;
}

interface Props {
  domainName: string;
  domainColor: string;
  requiredCount: number;
  projects: LibraryProjectItem[];
}

const DIFFICULTY_STYLES: Record<string, string> = {
  beginner: "border-[#34A853]/40 bg-[#34A853]/15 text-[#34A853]",
  intermediate: "border-[#4285F4]/40 bg-[#4285F4]/15 text-[#4285F4]",
  advanced: "border-[#EA4335]/40 bg-[#EA4335]/15 text-[#EA4335]",
};

export function InternProjectLibraryClient({
  domainName,
  domainColor,
  requiredCount,
  projects,
}: Props) {
  const router = useRouter();
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedQuery, setDebouncedQuery] = React.useState("");
  const [difficulty, setDifficulty] = React.useState<string>("all");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [durationFilter, setDurationFilter] = React.useState<string>("all");
  const [sortBy, setSortBy] = React.useState<string>("order");
  const [startingId, setStartingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchInput.trim().toLowerCase()), 200);
    return () => clearTimeout(t);
  }, [searchInput]);

  const handleStartProject = async (projectId: string) => {
    setStartingId(projectId);
    try {
      const res = await fetch(`/api/intern/projects/${projectId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not start project.");
        return;
      }
      toast.success("Project started in your workspace.");
      router.push(`/intern/projects/${projectId}`);
      router.refresh();
    } catch {
      toast.error("Network error starting project.");
    } finally {
      setStartingId(null);
    }
  };

  const featuredProjects = React.useMemo(
    () => projects.filter((p) => p.is_featured).slice(0, 6),
    [projects]
  );

  const recommendedBeginner = React.useMemo(
    () => projects.filter((p) => p.difficulty === "beginner" || p.is_recommended).slice(0, 6),
    [projects]
  );

  const filtered = React.useMemo(() => {
    const list = projects.filter((p) => {
      if (difficulty !== "all" && p.difficulty !== difficulty) return false;
      if (statusFilter !== "all" && p.assignment_status !== statusFilter) return false;
      if (durationFilter === "short" && p.estimated_hours > 12) return false;
      if (durationFilter === "medium" && (p.estimated_hours <= 12 || p.estimated_hours > 18))
        return false;
      if (durationFilter === "long" && p.estimated_hours <= 18) return false;

      if (debouncedQuery) {
        const hay = [
          p.code,
          p.title,
          p.short_description ?? p.overview,
          ...p.tech_stack,
          ...p.skills_developed,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(debouncedQuery)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === "hours_asc") sorted.sort((a, b) => a.estimated_hours - b.estimated_hours);
    else if (sortBy === "hours_desc") sorted.sort((a, b) => b.estimated_hours - a.estimated_hours);
    else if (sortBy === "title") sorted.sort((a, b) => a.title.localeCompare(b.title));
    else if (sortBy === "difficulty") {
      const rank = { beginner: 1, intermediate: 2, advanced: 3 };
      sorted.sort((a, b) => rank[a.difficulty] - rank[b.difficulty]);
    }
    return sorted;
  }, [projects, difficulty, statusFilter, durationFilter, debouncedQuery, sortBy]);

  const renderProjectCard = (p: LibraryProjectItem, compact = false) => {
    const isStarted = ["in_progress", "submitted", "under_review", "revision_required", "approved"].includes(
      p.assignment_status
    );
    const isSelected = p.assignment_status === "selected";

    return (
      <GeometricCard
        key={p.id}
        accentColor={domainColor}
        surface="dark"
        cut={14}
        className="flex h-full flex-col justify-between"
      >
        <div className="flex flex-1 flex-col p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold text-white/80">{p.code}</span>
            <div className="flex items-center gap-1.5">
              {p.is_mandatory && (
                <span className="border border-[#FBBC05]/40 bg-[#FBBC05]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#FBBC05]">
                  Mandatory
                </span>
              )}
              <span
                className={cn(
                  "border px-2 py-0.5 text-[10px] font-bold uppercase",
                  DIFFICULTY_STYLES[p.difficulty] ?? "border-white/20 text-white/70"
                )}
              >
                {p.difficulty}
              </span>
            </div>
          </div>

          <h3 className="mt-3 font-display text-base font-bold leading-snug text-white">
            {p.title}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/65">
            {p.short_description || p.overview}
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {p.tech_stack.slice(0, compact ? 3 : 4).map((tech) => (
              <span
                key={tech}
                className="border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-white/75"
              >
                {tech}
              </span>
            ))}
          </div>

          {!compact && p.skills_developed.length > 0 && (
            <p className="mt-3 text-[11px] text-white/50">
              Skills: {p.skills_developed.slice(0, 3).join(" · ")}
            </p>
          )}
        </div>

        <div className="border-t border-white/10 px-5 py-3.5">
          <div className="mb-3 flex items-center justify-between text-[11px] text-white/60">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> ~{p.estimated_hours}h
            </span>
            <span className="inline-flex items-center gap-1 font-semibold uppercase text-white/80">
              {isStarted && <CheckCircle2 className="h-3.5 w-3.5 text-[#34A853]" />}
              {p.assignment_status.replace("_", " ")}
              {isStarted ? ` (${p.personal_progress_percentage}%)` : ""}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/intern/projects/${p.id}`}
              className="flex-1 border border-white/15 bg-white/5 px-3 py-2 text-center text-xs font-bold text-white transition hover:bg-white/10"
            >
              Explore Project
            </Link>

            {isStarted || isSelected ? (
              <Link
                href={`/intern/projects/${p.id}`}
                className="inline-flex items-center gap-1 bg-[#34A853] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#2B8A44]"
              >
                Continue <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <button
                type="button"
                disabled={startingId === p.id}
                onClick={() => handleStartProject(p.id)}
                className="inline-flex items-center gap-1 bg-[#4285F4] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#3367D6] disabled:opacity-60"
              >
                {startingId === p.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                Start
              </button>
            )}
          </div>
        </div>
      </GeometricCard>
    );
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span
            className="inline-block px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider"
            style={{ backgroundColor: `${domainColor}22`, color: domainColor }}
          >
            {domainName} Track
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Domain Project Library
          </h1>
          <p className="mt-1 text-sm text-white/65">
            {projects.length} curated projects available in your domain · Minimum{" "}
            {requiredCount} approved projects required for program completion.
          </p>
        </div>
      </div>

      {/* Featured Carousel (Mobile swipe + Desktop 3-col) */}
      {featuredProjects.length > 0 && !debouncedQuery && difficulty === "all" && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FBBC05]">
            <Sparkles className="h-4 w-4" /> Featured & Recommended Projects
          </div>
          <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 lg:grid lg:grid-cols-3 lg:overflow-visible">
            {featuredProjects.slice(0, 3).map((p) => (
              <div key={p.id} className="min-w-[280px] snap-start sm:min-w-[320px] lg:min-w-0">
                {renderProjectCard(p, true)}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recommended Beginner Carousel on Mobile */}
      {recommendedBeginner.length > 0 && !debouncedQuery && difficulty === "all" && (
        <section className="space-y-3 lg:hidden">
          <div className="text-xs font-bold uppercase tracking-wider text-[#34A853]">
            Recommended Beginner Projects
          </div>
          <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
            {recommendedBeginner.map((p) => (
              <div key={p.id} className="min-w-[270px] snap-start">
                {renderProjectCard(p, true)}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search & Filters */}
      <div className="grid gap-3 border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by title, code, or technology..."
            className="w-full border border-white/15 bg-[#0B0E14] py-2 pr-3 pl-9 text-sm text-white placeholder:text-white/40 focus:border-[#4285F4] focus:outline-none"
          />
        </div>

        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          aria-label="Filter by difficulty"
          className="border border-white/15 bg-[#0B0E14] px-3 py-2 text-sm text-white focus:border-[#4285F4] focus:outline-none"
        >
          <option value="all">All Difficulties</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="border border-white/15 bg-[#0B0E14] px-3 py-2 text-sm text-white focus:border-[#4285F4] focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="not_started">Not Started</option>
          <option value="selected">Selected</option>
          <option value="in_progress">In Progress</option>
          <option value="stopped">Stopped</option>
        </select>

        <div className="flex gap-2">
          <select
            value={durationFilter}
            onChange={(e) => setDurationFilter(e.target.value)}
            aria-label="Filter by duration"
            className="w-1/2 border border-white/15 bg-[#0B0E14] px-2 py-2 text-xs text-white focus:border-[#4285F4] focus:outline-none"
          >
            <option value="all">Any Hours</option>
            <option value="short">≤ 12h</option>
            <option value="medium">13–18h</option>
            <option value="long">19h+</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort projects"
            className="w-1/2 border border-white/15 bg-[#0B0E14] px-2 py-2 text-xs text-white focus:border-[#4285F4] focus:outline-none"
          >
            <option value="order">Curriculum Order</option>
            <option value="difficulty">Difficulty</option>
            <option value="hours_asc">Hours: Low → High</option>
            <option value="hours_desc">Hours: High → Low</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Complete Library Grid */}
      {filtered.length === 0 ? (
        <div className="border border-dashed border-white/15 p-10 text-center">
          <Filter className="mx-auto h-6 w-6 text-white/40" />
          <p className="mt-2 text-sm font-semibold text-white">No matching projects found</p>
          <p className="mt-1 text-xs text-white/55">
            Try clearing your search or difficulty filters.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => renderProjectCard(p, false))}
        </div>
      )}
    </div>
  );
}
