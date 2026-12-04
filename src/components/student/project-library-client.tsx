"use client";

import * as React from "react";
import Link from "next/link";
import { Search, Clock, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";

export interface StudentProjectCardItem {
  id: string; // enrollment_project id
  status: string;
  is_mandatory: boolean;
  project: {
    id: string;
    code: string;
    title: string;
    overview: string;
    difficulty: string;
    estimated_hours: number;
    tech_stack: string[];
  };
}

const STATUS_BADGE: Record<string, "neutral" | "blue" | "yellow" | "green" | "red"> = {
  available: "neutral",
  in_progress: "blue",
  submitted: "yellow",
  under_review: "yellow",
  revision_required: "red",
  approved: "green",
  rejected: "red",
};

export function ProjectLibraryClient({ items }: { items: StudentProjectCardItem[] }) {
  const [search, setSearch] = React.useState("");
  const [difficulty, setDifficulty] = React.useState("all");
  const [status, setStatus] = React.useState("all");
  const [techFilter, setTechFilter] = React.useState("all");
  const [sortBy, setSortBy] = React.useState<"code" | "hours" | "difficulty">("code");

  const allTechs = React.useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => (i.project.tech_stack ?? []).forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [items]);

  const filtered = React.useMemo(() => {
    const q = search.toLowerCase().trim();
    return items
      .filter((item) => {
        if (q) {
          const match =
            item.project.title.toLowerCase().includes(q) ||
            item.project.code.toLowerCase().includes(q) ||
            item.project.overview.toLowerCase().includes(q);
          if (!match) return false;
        }
        if (difficulty !== "all" && item.project.difficulty !== difficulty) return false;
        if (status !== "all" && item.status !== status) return false;
        if (techFilter !== "all" && !(item.project.tech_stack ?? []).includes(techFilter)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "hours") return a.project.estimated_hours - b.project.estimated_hours;
        if (sortBy === "difficulty") return a.project.difficulty.localeCompare(b.project.difficulty);
        return a.project.code.localeCompare(b.project.code);
      });
  }, [items, search, difficulty, status, techFilter, sortBy]);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="absolute top-3 left-3 h-4 w-4 text-[#666666]" />
          <Input
            placeholder="Search projects by title, ID, or keyword..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          aria-label="Filter by difficulty"
          className="h-10 rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
        >
          <option value="all">All Difficulties</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter by status"
          className="h-10 rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
        >
          <option value="all">All Statuses</option>
          <option value="available">Available</option>
          <option value="in_progress">In Progress</option>
          <option value="submitted">Submitted</option>
          <option value="under_review">Under Review</option>
          <option value="revision_required">Revision Required</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>

        <div className="flex gap-2">
          <select
            value={techFilter}
            onChange={(e) => setTechFilter(e.target.value)}
            aria-label="Filter by technology"
            className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-sm"
          >
            <option value="all">All Tech</option>
            {allTechs.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "code" | "hours" | "difficulty")}
            aria-label="Sort projects"
            className="h-10 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-sm"
          >
            <option value="code">Order</option>
            <option value="hours">Hours</option>
            <option value="difficulty">Level</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching projects"
          description="Try clearing your search or filter selections."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#4285F4]">
                    {item.project.code}
                  </span>
                  <Badge variant={STATUS_BADGE[item.status] ?? "neutral"} className="capitalize">
                    {item.status.replace(/_/g, " ")}
                  </Badge>
                </div>
                <h3 className="mt-3 font-display text-lg font-bold text-[#171717]">
                  {item.project.title}
                </h3>
                <p className="mt-1.5 text-sm text-[#666666] line-clamp-2">
                  {item.project.overview}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#666666]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {item.project.estimated_hours}h
                  </span>
                  <span>•</span>
                  <span className="capitalize">{item.project.difficulty}</span>
                  {item.is_mandatory && <Badge variant="red">Mandatory</Badge>}
                </div>
              </div>

              <div className="mt-5 border-t border-[#E5E7EB] pt-4">
                <Button variant="dark" size="sm" className="w-full" asChild>
                  <Link href={`/dashboard/projects/${item.id}`}>
                    Open Project Brief <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
