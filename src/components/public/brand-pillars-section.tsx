"use client";

import * as React from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Cpu, Film, TrendingUp, Sparkles, ArrowUpRight } from "lucide-react";
import { designTokens } from "@/config/design-tokens";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { TriangleVisual } from "@/components/ui/geometric-primitives";
import { MobileSwipeCarousel } from "@/components/ui/mobile-swipe-carousel";
import { cn } from "@/lib/utils";

interface InteractivePillar {
  key: "creativity" | "technology" | "growth" | "innovation";
  number: string;
  label: string;
  shapeLabel: string;
  color: string;
  headline: string;
  description: string;
  deliverables: string[];
  href: string;
}

const PILLARS: InteractivePillar[] = [
  {
    key: "creativity",
    number: "01",
    label: "Creativity",
    shapeLabel: "Triangular Motion",
    color: "#EA4335",
    headline: "Visual storytelling & motion systems engineered for attention.",
    description:
      "We unite Swiss editorial typography, high-retention UGC video production, and kinetic brand design so every product communicates with authority.",
    deliverables: ["UI/UX Design Systems", "UGC & Short-Form Video", "Motion Direction"],
    href: "/services/ui-ux-design",
  },
  {
    key: "technology",
    number: "02",
    label: "Technology",
    shapeLabel: "Diagonal Architecture",
    color: "#4285F4",
    headline: "Type-safe full-stack software built for speed and scale.",
    description:
      "From Next.js marketing engines to PostgreSQL SaaS platforms, our codebases ship with clean APIs, strict access control, and fast Core Web Vitals.",
    deliverables: ["Next.js Web Platforms", "Custom SaaS Systems", "Cloud & DevOps"],
    href: "/services/website-development",
  },
  {
    key: "growth",
    number: "03",
    label: "Growth",
    shapeLabel: "Hexagonal Trajectory",
    color: "#34A853",
    headline: "Measurable conversion funnels backed by clean telemetry.",
    description:
      "Every design sprint and technical launch connects directly to attribution analytics, technical SEO, and sustained audience acquisition.",
    deliverables: ["Technical SEO Foundations", "Social Growth Systems", "Conversion UX"],
    href: "/services/digital-marketing",
  },
  {
    key: "innovation",
    number: "04",
    label: "Innovation",
    shapeLabel: "Asymmetric Workflows",
    color: "#FBBC05",
    headline: "Intelligent automation & grounded AI operational agents.",
    description:
      "We eliminate manual bottlenecks by connecting CRM pipelines, retrieval-augmented assistants, and webhook orchestrations across your stack.",
    deliverables: ["AI Agents & RAG", "CRM Process Automation", "API Integrations"],
    href: "/services/ai-agents-and-chatbots",
  },
];

function PillarGraphic({ pillar, isSelected }: { pillar: InteractivePillar; isSelected: boolean }) {
  const reduceMotion = useReducedMotion();

  if (pillar.key === "creativity") {
    return (
      <div className="relative flex h-44 w-full items-center justify-center">
        <TriangleVisual color={pillar.color} size={168}>
          <div className="flex items-end gap-1.5 pb-2">
            {[22, 40, 30, 48, 26].map((h, i) => (
              <motion.span
                key={i}
                animate={
                  reduceMotion || !isSelected
                    ? { height: h * 0.7 }
                    : { height: [h * 0.45, h, h * 0.55] }
                }
                transition={{
                  duration: 1.4,
                  repeat: Infinity,
                  delay: i * 0.14,
                  ease: "easeInOut",
                }}
                style={{ backgroundColor: pillar.color }}
                className="w-2 rounded-t-xs"
              />
            ))}
          </div>
        </TriangleVisual>
      </div>
    );
  }

  if (pillar.key === "technology") {
    return (
      <div className="relative flex h-44 w-full items-center justify-center px-4">
        <div
          style={{
            ["--cut" as string]: "22px",
            clipPath: designTokens.shapes.diagonalCut,
            background: `linear-gradient(135deg, ${pillar.color}CC, rgba(255,255,255,0.22))`,
          }}
          className="w-full max-w-[230px] p-[1.5px]"
        >
          <div
            style={{
              ["--cut" as string]: "21px",
              clipPath: designTokens.shapes.diagonalCut,
            }}
            className="bg-[#0B0E14] p-4 text-left"
          >
            <div className="flex items-center justify-between text-[10px] font-mono text-[#4285F4]">
              <span>SYSTEM://ARCH</span>
              <Cpu className="h-3.5 w-3.5" />
            </div>
            <div className="mt-3 space-y-2">
              {["w-4/5", "w-3/5", "w-full"].map((w, idx) => (
                <motion.div
                  key={idx}
                  animate={
                    reduceMotion || !isSelected
                      ? { opacity: 0.75 }
                      : { opacity: [0.45, 1, 0.45] }
                  }
                  transition={{ duration: 2, repeat: Infinity, delay: idx * 0.25 }}
                  className={cn("h-2 rounded-xs bg-[#4285F4]/35", w)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (pillar.key === "growth") {
    return (
      <div className="relative flex h-44 w-full items-center justify-center">
        <div
          className="clip-hexagon flex h-40 w-44 items-center justify-center p-[1.5px]"
          style={{
            background: `linear-gradient(135deg, ${pillar.color}, rgba(255,255,255,0.2))`,
          }}
        >
          <div className="clip-hexagon flex h-full w-full flex-col items-center justify-center bg-[#0B0E14] px-5">
            <TrendingUp className="h-5 w-5 text-[#34A853]" />
            <svg viewBox="0 0 120 46" className="mt-2 h-11 w-28" aria-hidden="true">
              <motion.path
                d="M6 40 L34 28 L60 32 L88 14 L114 6"
                fill="none"
                stroke="#34A853"
                strokeWidth="3"
                strokeLinecap="round"
                initial={false}
                animate={
                  reduceMotion || !isSelected
                    ? { pathLength: 1 }
                    : { pathLength: [0.3, 1, 1] }
                }
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
              />
            </svg>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-44 w-full items-center justify-center px-4">
      <div
        style={{
          clipPath: designTokens.shapes.asymmetric,
          background: `linear-gradient(135deg, ${pillar.color}, rgba(255,255,255,0.22))`,
        }}
        className="w-full max-w-[220px] p-[1.5px]"
      >
        <div
          style={{ clipPath: designTokens.shapes.asymmetric }}
          className="bg-[#0B0E14] p-4"
        >
          <div className="flex items-center justify-between text-[10px] font-mono text-[#FBBC05]">
            <span>AI://FLOW</span>
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            {[0, 1, 2].map((node) => (
              <motion.span
                key={node}
                animate={
                  reduceMotion || !isSelected
                    ? { scale: 1 }
                    : { scale: [1, 1.25, 1] }
                }
                transition={{ duration: 1.6, repeat: Infinity, delay: node * 0.3 }}
                className="flex h-7 w-7 items-center justify-center border border-[#FBBC05]/60 bg-[#FBBC05]/15 text-[10px] font-bold text-[#FBBC05]"
                style={{ clipPath: designTokens.shapes.diamond }}
              >
                {node + 1}
              </motion.span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function BrandPillarsSection() {
  const [selectedKey, setSelectedKey] = React.useState<InteractivePillar["key"]>("creativity");
  const active = PILLARS.find((p) => p.key === selectedKey) ?? PILLARS[0];

  return (
    <section className="relative bg-transparent px-3 sm:px-6 lg:px-8">
      <div
        data-nav-theme="light"
        style={{
          ["--panel-cut" as string]: "24px",
          background:
            "linear-gradient(135deg, rgba(66,133,244,0.45), rgba(255,255,255,0.6), rgba(234,67,53,0.35))",
        }}
        className="clip-diagonal-cut mx-auto max-w-[1380px] p-[1.25px]"
      >
        <div className="clip-diagonal-inner bg-[#F8F9FA]/92 px-4 py-7 text-[#111111] backdrop-blur-md sm:px-8 sm:py-12 lg:px-12 lg:py-20">
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-end lg:gap-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#4285F4]">
                <span className="h-2 w-2 bg-[#4285F4]" /> Brand Architecture
              </span>
              <h2
                style={{ fontSize: "clamp(1.6rem, 3.6vw, 3rem)", lineHeight: 1.08 }}
                className="mt-2 font-display font-extrabold tracking-tight text-[#111111]"
              >
                Four Disciplines. One Geometric Language.
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#52525B] sm:text-sm lg:text-base">
              Swipe or select any discipline to inspect how Creativity, Technology, Growth, and
              Innovation unify inside every project.
            </p>
          </div>

          {/* Mobile Horizontal Swipe Carousel (1.3-1.5 cards visible) + Desktop 2x2 Grid */}
          <div className="mt-6 grid gap-5 lg:mt-12 lg:grid-cols-12 lg:items-stretch lg:gap-8">
            <div className="min-w-0 lg:hidden">
              <MobileSwipeCarousel
                ariaLabel="Brand pillars selector"
                activeIndex={PILLARS.findIndex((p) => p.key === selectedKey)}
                onActiveChange={(idx) => setSelectedKey(PILLARS[idx].key)}
                slideClassName="w-[70%] sm:w-[48%]"
                slideColors={PILLARS.map((p) => p.color)}
              >
                {PILLARS.map((pillar) => {
                  const isSelected = pillar.key === selectedKey;
                  return (
                    <button
                      key={pillar.key}
                      type="button"
                      onClick={() => setSelectedKey(pillar.key)}
                      style={{
                        ["--panel-cut" as string]: "16px",
                        background: isSelected
                          ? `linear-gradient(135deg, ${pillar.color}, rgba(17,17,17,0.35))`
                          : "linear-gradient(135deg, rgba(17,17,17,0.12), rgba(17,17,17,0.04))",
                      }}
                      className="clip-diagonal-cut block w-full cursor-pointer p-[1.5px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]"
                    >
                      <div
                        className={cn(
                          "clip-diagonal-inner flex h-[200px] flex-col justify-between p-4 transition-colors duration-300",
                          isSelected ? "bg-[#11151D] text-white" : "bg-white text-[#111111]"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-mono text-xs font-bold tracking-wider"
                            style={{ color: pillar.color }}
                          >
                            {pillar.number}
                          </span>
                          <span
                            className={cn(
                              "truncate text-[10px] font-semibold uppercase tracking-wider",
                              isSelected ? "text-[#A1A1AA]" : "text-[#52525B]"
                            )}
                          >
                            {pillar.shapeLabel}
                          </span>
                        </div>

                        <div className="scale-75 origin-center -my-6">
                          <PillarGraphic pillar={pillar} isSelected={isSelected} />
                        </div>

                        <div className="flex items-center justify-between border-t border-current/10 pt-2">
                          <span className="font-display text-base font-bold">{pillar.label}</span>
                          <ArrowUpRight className="h-4 w-4" style={{ color: pillar.color }} />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </MobileSwipeCarousel>
            </div>

            {/* Desktop 2x2 Geometric Selector Visuals */}
            <div className="hidden gap-5 lg:col-span-7 lg:grid lg:grid-cols-2">
              {PILLARS.map((pillar) => {
                const isSelected = pillar.key === selectedKey;
                return (
                  <button
                    key={pillar.key}
                    type="button"
                    onClick={() => setSelectedKey(pillar.key)}
                    onMouseEnter={() => setSelectedKey(pillar.key)}
                    style={{
                      ["--panel-cut" as string]: "20px",
                      background: isSelected
                        ? `linear-gradient(135deg, ${pillar.color}, rgba(17,17,17,0.35))`
                        : "linear-gradient(135deg, rgba(17,17,17,0.12), rgba(17,17,17,0.04))",
                    }}
                    className={cn(
                      "clip-diagonal-cut group relative cursor-pointer p-[1.5px] text-left transition-transform duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]",
                      isSelected ? "-translate-y-1" : "hover:-translate-y-0.5"
                    )}
                  >
                    <div
                      className={cn(
                        "clip-diagonal-inner flex h-full flex-col justify-between p-5 transition-colors duration-300",
                        isSelected ? "bg-[#11151D] text-white" : "bg-white text-[#111111]"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="font-mono text-xs font-bold tracking-wider"
                          style={{ color: pillar.color }}
                        >
                          {pillar.number}
                        </span>
                        <span
                          className={cn(
                            "text-[10px] font-semibold uppercase tracking-wider",
                            isSelected ? "text-[#A1A1AA]" : "text-[#52525B]"
                          )}
                        >
                          {pillar.shapeLabel}
                        </span>
                      </div>

                      <PillarGraphic pillar={pillar} isSelected={isSelected} />

                      <div className="mt-2 flex items-center justify-between border-t border-current/10 pt-3">
                        <span className="font-display text-lg font-bold">{pillar.label}</span>
                        <ArrowUpRight
                          className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          style={{ color: isSelected ? pillar.color : undefined }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Dedicated Readable Narrative Panel (compact padding on mobile, full stretch on desktop) */}
            <div className="min-w-0 lg:col-span-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.key}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    ["--panel-cut" as string]: "22px",
                    background: `linear-gradient(145deg, ${active.color}, rgba(17,17,17,0.3))`,
                  }}
                  className="clip-diagonal-cut h-full p-[1.5px]"
                >
                  <div className="clip-diagonal-inner flex h-full flex-col justify-between bg-[#0B0E14] p-5 text-white sm:p-7 lg:p-9">
                    <div>
                      <div className="flex items-center justify-between">
                        <span
                          className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest sm:text-xs"
                          style={{ color: active.color }}
                        >
                          {active.key === "creativity" && <Film className="h-4 w-4" />}
                          {active.key === "technology" && <Cpu className="h-4 w-4" />}
                          {active.key === "growth" && <TrendingUp className="h-4 w-4" />}
                          {active.key === "innovation" && <Sparkles className="h-4 w-4" />}
                          Pillar {active.number} — {active.label}
                        </span>
                      </div>

                      <h3 className="mt-3 font-display text-xl font-extrabold leading-tight text-white sm:mt-5 sm:text-2xl lg:text-3xl">
                        {active.headline}
                      </h3>
                      <p className="mt-2.5 text-xs leading-relaxed text-[#A1A1AA] sm:mt-4 sm:text-sm lg:text-base">
                        {active.description}
                      </p>

                      <div className="mt-4 space-y-2 border-t border-white/10 pt-3.5 sm:mt-7 sm:pt-5">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-white/50 sm:text-[11px]">
                          Core Execution Output
                        </p>
                        <div className="flex flex-wrap gap-1.5 sm:gap-2">
                          {active.deliverables.map((item) => (
                            <span
                              key={item}
                              className="border px-2.5 py-1 text-[11px] font-semibold text-white sm:px-3 sm:py-1.5 sm:text-xs"
                              style={{
                                borderColor: `${active.color}55`,
                                backgroundColor: `${active.color}18`,
                                ["--cut" as string]: "7px",
                                clipPath: designTokens.shapes.diagonalCut,
                              }}
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-2 sm:mt-8 sm:pt-4">
                      <TriwiilowButton
                        variant="primary"
                        size="md"
                        href={active.href}
                        arrow="diagonal"
                      >
                        Explore {active.label} Services
                      </TriwiilowButton>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
