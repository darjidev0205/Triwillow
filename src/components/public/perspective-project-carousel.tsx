"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Code2, Bot, Film, Cpu } from "lucide-react";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { ResponsiveVideo } from "@/components/ui/responsive-video";
import { MobileSwipeCarousel } from "@/components/ui/mobile-swipe-carousel";
import { designTokens } from "@/config/design-tokens";
import { cn } from "@/lib/utils";

export interface PortfolioItemView {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  live_url?: string | null;
  challenge?: string | null;
  solution?: string | null;
  impact?: string | null;
  isConceptDemo?: boolean;
}

const CONCEPT_DEMONSTRATIONS: PortfolioItemView[] = [
  {
    id: "concept-web",
    slug: "",
    title: "Modular SaaS & Brand Architecture",
    category: "Website & Web App Engineering",
    summary:
      "Illustrative concept preview demonstrating high-speed Next.js storefronts, type-safe PostgreSQL telemetry, and geometric brand systems.",
    isConceptDemo: true,
  },
  {
    id: "concept-ai",
    slug: "",
    title: "Grounded AI Agent & Workflow Hub",
    category: "AI Automation & CRM Sync",
    summary:
      "Illustrative concept demonstration of retrieval-augmented customer triage paired with idempotent CRM webhook execution.",
    isConceptDemo: true,
  },
  {
    id: "concept-ugc",
    slug: "",
    title: "Vertical Short-Form UGC Studio Reel",
    category: "Creative & Video Production",
    summary:
      "Illustrative creative showcase representing hook-tested 9:16 social edits, kinetic UI callouts, and color-graded product launches.",
    isConceptDemo: true,
  },
  {
    id: "concept-cloud",
    slug: "",
    title: "Zero-Downtime Edge Platform Stack",
    category: "Cloud & Software Systems",
    summary:
      "Illustrative infrastructure visualization showing automated CI gates, Cloudflare edge caching, and audit-logged multi-role access.",
    isConceptDemo: true,
  },
];

function ProjectPreviewVisual({
  item,
  index,
  isActive,
}: {
  item: PortfolioItemView;
  index: number;
  isActive: boolean;
}) {
  const colors = ["#4285F4", "#34A853", "#EA4335", "#FBBC05"];
  const accent = colors[index % colors.length];
  const reduceMotion = useReducedMotion();

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between bg-[#0B0E14] p-5"
      style={{
        backgroundImage: `radial-gradient(circle at 80% 20%, ${accent}25, transparent 58%)`,
      }}
    >
      <div className="flex items-center justify-between">
        <span
          className="font-mono text-[10px] font-bold uppercase tracking-widest"
          style={{ color: accent }}
        >
          {item.isConceptDemo ? "CONCEPT DEMONSTRATION" : item.category}
        </span>
        <span className="border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-[#A1A1AA]">
          0{index + 1}
        </span>
      </div>

      <div className="my-auto flex items-center justify-center py-4">
        <motion.div
          animate={
            reduceMotion || !isActive
              ? { scale: 1 }
              : { scale: [1, 1.04, 1], y: [0, -4, 0] }
          }
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
          className="flex h-24 w-28 items-center justify-center border"
          style={{
            borderColor: accent,
            backgroundColor: `${accent}18`,
            ["--cut" as string]: "16px",
            clipPath:
              index % 4 === 0
                ? designTokens.shapes.diagonalCut
                : index % 4 === 1
                  ? designTokens.shapes.hexagon
                  : index % 4 === 2
                    ? designTokens.shapes.triangle
                    : designTokens.shapes.trapezoid,
          }}
        >
          {index % 4 === 0 && <Code2 className="h-7 w-7 text-[#4285F4]" />}
          {index % 4 === 1 && <Bot className="h-7 w-7 text-[#34A853]" />}
          {index % 4 === 2 && <Film className="mt-3 h-7 w-7 text-[#EA4335]" />}
          {index % 4 === 3 && <Cpu className="h-7 w-7 text-[#FBBC05]" />}
        </motion.div>
      </div>

      <div className="space-y-1.5">
        <div className="h-1.5 w-full overflow-hidden bg-white/10">
          <div style={{ width: isActive ? "82%" : "45%", backgroundColor: accent }} className="h-full transition-all duration-500" />
        </div>
        <p className="font-mono text-[10px] text-[#A1A1AA]">
          {item.isConceptDemo
            ? "Illustrative capability showcase — publish real projects in Admin"
            : "Verified Triwiilow Portfolio Deliverable"}
        </p>
      </div>
    </div>
  );
}

export function PerspectiveProjectCarousel({
  portfolio,
}: {
  portfolio: PortfolioItemView[];
}) {
  const hasRealPortfolio = portfolio.length > 0;
  const items = hasRealPortfolio ? portfolio : CONCEPT_DEMONSTRATIONS;
  const [activeIdx, setActiveIdx] = React.useState(0);
  const reduceMotion = useReducedMotion();

  const total = items.length;

  const prev = React.useCallback(() => {
    setActiveIdx((i) => (i - 1 + total) % total);
  }, [total]);

  const next = React.useCallback(() => {
    setActiveIdx((i) => (i + 1) % total);
  }, [total]);

  const colors = ["#4285F4", "#34A853", "#EA4335", "#FBBC05"];

  return (
    <section
      data-nav-theme="dark"
      className="relative overflow-hidden bg-transparent py-6 text-white sm:py-10 lg:py-14"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end lg:gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#FBBC05]">
              <span className="h-2 w-2 bg-[#FBBC05]" />
              {hasRealPortfolio ? "Published Case Studies" : "Studio Showcase"}
            </span>
            <h2
              style={{ fontSize: "clamp(1.65rem, 3.8vw, 3.15rem)", lineHeight: 1.08 }}
              className="mt-2 font-display font-extrabold tracking-tight text-white"
            >
              Ideas Made Real.
            </h2>
            <p className="mt-1.5 text-xs text-[#A1A1AA] sm:text-sm lg:text-base">
              {hasRealPortfolio
                ? "Verified, admin-published projects delivered across web engineering, automation, and creative craft."
                : "Concept studio demonstrations illustrating our technical and creative capabilities."}
            </p>
          </div>

          <div className="hidden items-center gap-3 lg:flex">
            <span className="font-mono text-xs font-bold text-[#A1A1AA]">
              0{activeIdx + 1} / 0{total}
            </span>
            <TriwiilowButton
              variant="icon"
              size="icon"
              onClick={prev}
              ariaLabel="Previous project"
            >
              <ChevronLeft className="h-4 w-4" />
            </TriwiilowButton>
            <TriwiilowButton
              variant="icon"
              size="icon"
              onClick={next}
              ariaLabel="Next project"
            >
              <ChevronRight className="h-4 w-4" />
            </TriwiilowButton>
          </div>
        </div>

        {/* 3D Perspective Stage */}
        <div
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") prev();
            if (e.key === "ArrowRight") next();
          }}
          aria-roledescription="carousel"
          aria-label="Featured studio showcase carousel"
          className="relative mt-12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]"
        >
          {/* Desktop 3D Perspective Track */}
          <div className="relative hidden h-[420px] items-center justify-center [perspective:1400px] lg:flex">
            {items.map((item, idx) => {
              let offset = idx - activeIdx;
              if (offset > total / 2) offset -= total;
              if (offset < -total / 2) offset += total;
              const absOffset = Math.abs(offset);
              const isActive = offset === 0;
              const isVisible = absOffset <= 1;

              return (
                <motion.div
                  key={item.id}
                  onClick={() => setActiveIdx(idx)}
                  animate={{
                    x: offset * 340,
                    scale: isActive ? 1 : 0.84,
                    rotateY: offset * -14,
                    opacity: isVisible ? (isActive ? 1 : 0.55) : 0,
                    zIndex: isActive ? 30 : 10,
                  }}
                  drag={isActive && !reduceMotion ? "x" : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  onDragEnd={(_, info) => {
                    if (info.offset.x < -60) next();
                    if (info.offset.x > 60) prev();
                  }}
                  transition={{ type: "spring", stiffness: 260, damping: 28 }}
                  style={{
                    ["--panel-cut" as string]: "26px",
                    background: isActive
                      ? `linear-gradient(135deg, ${colors[idx % colors.length]}CC, rgba(255,255,255,0.2))`
                      : "linear-gradient(135deg, rgba(255,255,255,0.16), rgba(255,255,255,0.04))",
                    pointerEvents: isVisible ? "auto" : "none",
                  }}
                  className={cn(
                    "clip-diagonal-cut absolute w-full max-w-[680px] p-[1.5px]",
                    !isActive && "cursor-pointer"
                  )}
                >
                  <div className="clip-diagonal-inner grid h-[380px] grid-cols-12 bg-[#11151D]">
                    <div className="col-span-6 h-full overflow-hidden border-r border-white/10">
                      <ResponsiveVideo
                        ariaLabel={`${item.title} preview`}
                        isActive={isActive}
                        slotTag={`project-carousel-${item.id}`}
                        fallbackVisual={
                          <ProjectPreviewVisual item={item} index={idx} isActive={isActive} />
                        }
                      />
                    </div>
                    <div className="col-span-6 flex flex-col justify-between p-7">
                      <div>
                        <span
                          className="inline-block font-mono text-[11px] font-bold uppercase tracking-wider"
                          style={{ color: colors[idx % colors.length] }}
                        >
                          {item.isConceptDemo ? "Concept Demonstration" : item.category}
                        </span>
                        <h3 className="mt-3 font-display text-2xl font-extrabold leading-tight text-white">
                          {item.title}
                        </h3>
                        <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
                          {item.summary}
                        </p>
                      </div>

                      <div className="pt-4">
                        {item.slug ? (
                          <TriwiilowButton
                            variant="primary"
                            size="md"
                            href={`/projects/${item.slug}`}
                            arrow="diagonal"
                          >
                            View Case Study
                          </TriwiilowButton>
                        ) : (
                          <TriwiilowButton
                            variant="secondary"
                            size="md"
                            href="/projects"
                            arrow="diagonal"
                          >
                            Explore Portfolio
                          </TriwiilowButton>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Mobile & Tablet Centered Swipe Carousel with Neighbor Peek */}
          <div className="mt-5 lg:hidden">
            <MobileSwipeCarousel
              ariaLabel="Featured studio showcase"
              activeIndex={activeIdx}
              onActiveChange={setActiveIdx}
              snapAlign="center"
              slideClassName="w-[84%] sm:w-[68%]"
              slideColors={colors}
            >
              {items.map((item, idx) => {
                const isCardActive = idx === activeIdx;
                const itemAccent = colors[idx % colors.length];
                return (
                  <div
                    key={item.id}
                    style={{
                      ["--panel-cut" as string]: "18px",
                      background: isCardActive
                        ? `linear-gradient(135deg, ${itemAccent}CC, rgba(255,255,255,0.18))`
                        : "linear-gradient(135deg, rgba(255,255,255,0.14), rgba(255,255,255,0.04))",
                    }}
                    className={cn(
                      "clip-diagonal-cut p-[1.25px] transition-transform duration-300",
                      isCardActive ? "scale-100 opacity-100" : "scale-[0.96] opacity-75"
                    )}
                  >
                    <div className="clip-diagonal-inner flex flex-col bg-[#11151D]">
                      <div className="aspect-video w-full overflow-hidden border-b border-white/10">
                        <ResponsiveVideo
                          ariaLabel={`${item.title} preview`}
                          isActive={isCardActive}
                          slotTag={`project-carousel-mobile-${item.id}`}
                          fallbackVisual={
                            <ProjectPreviewVisual
                              item={item}
                              index={idx}
                              isActive={isCardActive}
                            />
                          }
                        />
                      </div>
                      <div className="p-4 sm:p-5">
                        <span
                          className="font-mono text-[10px] font-bold uppercase tracking-wider"
                          style={{ color: itemAccent }}
                        >
                          {item.isConceptDemo ? "Concept Demonstration" : item.category}
                        </span>
                        <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-white">
                          {item.title}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#A1A1AA]">
                          {item.summary}
                        </p>
                        <div className="mt-3.5">
                          <TriwiilowButton
                            variant={item.slug ? "primary" : "secondary"}
                            size="sm"
                            href={item.slug ? `/projects/${item.slug}` : "/projects"}
                            arrow="diagonal"
                          >
                            {item.slug ? "View Case Study" : "Explore Portfolio"}
                          </TriwiilowButton>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </MobileSwipeCarousel>

            <div className="mt-4 flex justify-start">
              <TriwiilowButton variant="secondary" size="sm" href="/projects" arrow="diagonal">
                View All Work
              </TriwiilowButton>
            </div>
          </div>

          {/* Desktop Bottom Controls */}
          <div className="mt-8 hidden flex-wrap items-center justify-between gap-4 lg:flex">
            <div className="flex items-center gap-2">
              {items.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`Select project ${idx + 1}: ${item.title}`}
                  className={cn(
                    "h-2 cursor-pointer transition-all duration-300",
                    idx === activeIdx ? "w-10" : "w-3 bg-white/20 hover:bg-white/40"
                  )}
                  style={
                    idx === activeIdx
                      ? { backgroundColor: colors[idx % colors.length] }
                      : undefined
                  }
                />
              ))}
            </div>

            <TriwiilowButton variant="secondary" size="md" href="/projects" arrow="diagonal">
              View All Work
            </TriwiilowButton>
          </div>
        </div>
      </div>
    </section>
  );
}
