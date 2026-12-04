"use client";

import * as React from "react";
import { Layers, Code2, Bot, Film } from "lucide-react";
import type { PortfolioItemView } from "@/components/public/perspective-project-carousel";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { ResponsiveVideo } from "@/components/ui/responsive-video";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { designTokens } from "@/config/design-tokens";
import { cn } from "@/lib/utils";

const PILLAR_ACCENTS = ["#4285F4", "#34A853", "#EA4335", "#FBBC05"];

const CONCEPT_SHOWCASES = [
  {
    id: "demo-web",
    tag: "CONCEPT DEMONSTRATION",
    category: "Website & SaaS Architecture",
    title: "Modular Brand & Portal Flagship",
    desc: "Illustrative interactive architecture demonstrating high-speed Next.js App Router performance, PostgreSQL security policies, and Swiss editorial design.",
    color: "#4285F4",
    icon: <Code2 className="h-6 w-6 text-[#4285F4]" />,
  },
  {
    id: "demo-ai",
    tag: "CONCEPT DEMONSTRATION",
    category: "AI Agents & Process Automation",
    title: "Grounded Knowledge & CRM Orchestration",
    desc: "Illustrative workflow showcase pairing vector retrieval guardrails with idempotent webhooks and automated client notifications.",
    color: "#34A853",
    icon: <Bot className="h-6 w-6 text-[#34A853]" />,
  },
  {
    id: "demo-ugc",
    tag: "CONCEPT DEMONSTRATION",
    category: "Creative & Video Production",
    title: "Short-Form Motion & Editorial Reels",
    desc: "Illustrative creative showcase modeling 9:16 vertical storytelling, UI motion overlays, and crisp multi-hook video pacing.",
    color: "#EA4335",
    icon: <Film className="h-6 w-6 text-[#EA4335]" />,
  },
];

export function ProjectsExplorer({ projects }: { projects: PortfolioItemView[] }) {
  const categories = React.useMemo(() => {
    const unique = Array.from(new Set(projects.map((p) => p.category)));
    return ["All", ...unique];
  }, [projects]);

  const [selectedCategory, setSelectedCategory] = React.useState("All");

  if (projects.length === 0) {
    return (
      <div className="space-y-12">
        <GeometricCard
          accentColor="#4285F4"
          surface="light"
          cut={26}
          interactive={false}
          innerClassName="p-8 sm:p-10 text-center"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center bg-[#0B0E14] text-white clip-hexagon">
            <Layers className="h-5 w-5 text-[#4285F4]" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-extrabold text-[#111111]">
            No published case studies yet
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[#52525B]">
            Our portfolio displays only verified, admin-published projects from our live database—never
            fabricated client logos or artificial metrics. Administrators can publish projects directly
            from the Admin Portal.
          </p>
          <div className="mt-6 flex justify-center">
            <TriwiilowButton variant="primary" size="md" href="/contact" arrow="diagonal">
              Start a Project With Us
            </TriwiilowButton>
          </div>
        </GeometricCard>

        {/* Explicitly Labeled Illustrative Studio Concept Demonstrations */}
        <div>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#EA4335]">
                Illustrative Studio Concepts
              </span>
              <h3 className="mt-1 font-display text-xl font-extrabold text-[#111111]">
                Concept Architecture Demonstrations
              </h3>
            </div>
            <span className="border border-[#111111]/15 bg-white px-3 py-1 font-mono text-[10px] font-bold uppercase text-[#52525B]">
              Concept UI — Not Client Work
            </span>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {CONCEPT_SHOWCASES.map((demo) => (
              <GeometricCard
                key={demo.id}
                accentColor={demo.color}
                surface="dark"
                cut={22}
                innerClassName="p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className="font-mono text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: demo.color }}
                    >
                      {demo.tag}
                    </span>
                    {demo.icon}
                  </div>
                  <p className="mt-3 font-mono text-xs text-[#A1A1AA]">{demo.category}</p>
                  <h4 className="mt-1 font-display text-xl font-bold text-white">
                    {demo.title}
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">{demo.desc}</p>
                </div>

                <TriwiilowButton
                  variant="secondary"
                  size="sm"
                  href="/contact"
                  arrow="diagonal"
                >
                  Request Custom Build
                </TriwiilowButton>
              </GeometricCard>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const filtered =
    selectedCategory === "All"
      ? projects
      : projects.filter((p) => p.category === selectedCategory);

  return (
    <div className="space-y-10">
      {/* Interactive Category Filters */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              style={{
                ["--cut" as string]: "8px",
                clipPath: designTokens.shapes.diagonalCut,
              }}
              className={cn(
                "cursor-pointer border px-4 py-2 text-xs font-bold transition-colors",
                active
                  ? "border-[#4285F4] bg-[#0B0E14] text-white"
                  : "border-[#111111]/12 bg-white text-[#111111] hover:bg-[#11151D] hover:text-white"
              )}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Alternating Horizontal Editorial Project Showcases */}
      <div className="space-y-8">
        {filtered.map((project, idx) => {
          const accent = PILLAR_ACCENTS[idx % PILLAR_ACCENTS.length];
          const reversed = idx % 2 === 1;

          return (
            <GeometricCard
              key={project.id}
              accentColor={accent}
              surface="dark"
              cut={26}
              innerClassName="p-6 sm:p-9"
            >
              <div className="grid items-center gap-8 lg:grid-cols-12">
                <div className={cn("space-y-4 lg:col-span-6", reversed && "lg:order-2")}>
                  <div className="flex items-center gap-3">
                    <span
                      className="font-mono text-xs font-extrabold"
                      style={{ color: accent }}
                    >
                      0{idx + 1}
                    </span>
                    <span className="border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white/85">
                      {project.category}
                    </span>
                  </div>

                  <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                    {project.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
                    {project.summary}
                  </p>

                  {project.impact && (
                    <p className="border-l-2 pl-3 text-xs font-medium text-white/85" style={{ borderColor: accent }}>
                      {project.impact}
                    </p>
                  )}

                  <div className="pt-2">
                    <TriwiilowButton
                      variant="primary"
                      size="md"
                      href={`/projects/${project.slug}`}
                      arrow="diagonal"
                    >
                      View Case Study
                    </TriwiilowButton>
                  </div>
                </div>

                <div
                  className={cn(
                    "h-56 overflow-hidden border border-white/10 lg:col-span-6 lg:h-64",
                    reversed && "lg:order-1"
                  )}
                  style={{
                    ["--cut" as string]: "20px",
                    clipPath: designTokens.shapes.diagonalCut,
                  }}
                >
                  <ResponsiveVideo
                    ariaLabel={`${project.title} preview`}
                    slotTag={`project-${project.slug}`}
                    fallbackVisual={
                      <div
                        className="flex h-full w-full flex-col justify-between bg-[#171C25] p-6"
                        style={{
                          backgroundImage: `radial-gradient(circle at 80% 20%, ${accent}25, transparent 60%)`,
                        }}
                      >
                        <span className="font-mono text-[10px] uppercase tracking-wider" style={{ color: accent }}>
                          {project.category}
                        </span>
                        <p className="font-display text-lg font-bold text-white">{project.title}</p>
                        <span className="font-mono text-[11px] text-[#A1A1AA]">
                          Verified Studio Deliverable
                        </span>
                      </div>
                    }
                  />
                </div>
              </div>
            </GeometricCard>
          );
        })}
      </div>
    </div>
  );
}
