"use client";

import * as React from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Compass, Layers, Code2, ShieldCheck, Rocket } from "lucide-react";
import { designTokens } from "@/config/design-tokens";
import { MobileSwipeCarousel } from "@/components/ui/mobile-swipe-carousel";
import { cn } from "@/lib/utils";

interface ProcessStage {
  step: string;
  title: string;
  subtitle: string;
  desc: string;
  color: string;
  visualLabel: string;
  icon: React.ReactNode;
}

const STAGES: ProcessStage[] = [
  {
    step: "01",
    title: "Discover",
    subtitle: "Goals, Audit & Technical Context",
    desc: "We align on your product objectives, user workflows, technical constraints, budget range, and timeline before writing a single line of code.",
    color: "#EA4335",
    visualLabel: "Requirement Scoping",
    icon: <Compass className="h-5 w-5" />,
  },
  {
    step: "02",
    title: "Strategize",
    subtitle: "Architecture, Wireframes & Milestones",
    desc: "Our leads map database schemas, user flows, API boundaries, and sprint milestones so every deliverable has clear acceptance criteria.",
    color: "#4285F4",
    visualLabel: "System Blueprint",
    icon: <Layers className="h-5 w-5" />,
  },
  {
    step: "03",
    title: "Design & Build",
    subtitle: "Engineering, Motion & AI Automation",
    desc: "Engineers, designers, and automation specialists ship responsive interfaces, clean PostgreSQL models, and creative media in weekly iterations.",
    color: "#34A853",
    visualLabel: "Sprint Execution",
    icon: <Code2 className="h-5 w-5" />,
  },
  {
    step: "04",
    title: "Test & Refine",
    subtitle: "Performance, Security & Accessibility QA",
    desc: "We verify Core Web Vitals, RLS access policies, validation schemas, keyboard navigation, and responsive breakpoints on staging.",
    color: "#FBBC05",
    visualLabel: "Automated & Manual QA",
    icon: <ShieldCheck className="h-5 w-5" />,
  },
  {
    step: "05",
    title: "Launch & Support",
    subtitle: "Production Rollout & Handover",
    desc: "Zero-downtime deployment to your infrastructure with repository ownership, runbook docs, and dependable post-launch support.",
    color: "#4285F4",
    visualLabel: "Production Ready",
    icon: <Rocket className="h-5 w-5" />,
  },
];

export function ScrollProcessTimeline() {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [mobileStageIdx, setMobileStageIdx] = React.useState(0);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 0.75", "end 0.7"],
  });

  const lineScale = useTransform(scrollYProgress, [0, 1], [0.05, 1]);

  return (
    <section
      ref={containerRef}
      className="relative bg-transparent px-3 sm:px-6 lg:px-8"
    >
      <div
        data-nav-theme="light"
        style={{
          ["--panel-cut" as string]: "24px",
          background:
            "linear-gradient(135deg, rgba(52,168,83,0.45), rgba(255,255,255,0.55), rgba(251,188,5,0.35))",
        }}
        className="clip-diagonal-cut mx-auto max-w-[1380px] p-[1.25px]"
      >
        <div className="clip-diagonal-inner bg-[#F8F9FA]/92 px-4 py-7 text-[#111111] backdrop-blur-md sm:px-8 sm:py-12 lg:px-12 lg:py-20">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#34A853]">
              <span className="h-2 w-2 bg-[#34A853]" /> Delivery Journey
            </span>
            <h2
              style={{ fontSize: "clamp(1.6rem, 3.8vw, 3.15rem)", lineHeight: 1.08 }}
              className="mt-2 font-display font-extrabold tracking-tight text-[#111111]"
            >
              From the First Idea to the Final Impact.
            </h2>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#52525B] sm:text-sm lg:text-base">
              A disciplined five-stage methodology that keeps engineering quality, creative clarity,
              and transparent milestones connected from kickoff to launch.
            </p>
          </div>

          {/* Mobile Horizontal Connected Timeline Carousel */}
          <div className="mt-6 md:hidden">
            <div className="relative mb-4 flex items-center justify-between px-1">
              <div
                aria-hidden="true"
                className="absolute inset-x-4 top-1/2 h-[2px] -translate-y-1/2 bg-[#111111]/10"
              />
              <div
                aria-hidden="true"
                style={{
                  width: `${(mobileStageIdx / (STAGES.length - 1)) * 92}%`,
                  background: "linear-gradient(90deg, #EA4335, #4285F4, #34A853, #FBBC05)",
                }}
                className="absolute left-4 top-1/2 h-[2px] -translate-y-1/2 transition-all duration-300"
              />
              {STAGES.map((stage, idx) => {
                const reached = idx <= mobileStageIdx;
                return (
                  <button
                    key={stage.step}
                    type="button"
                    onClick={() => setMobileStageIdx(idx)}
                    aria-label={`Jump to Stage ${stage.step}: ${stage.title}`}
                    className="relative z-10 flex h-8 w-8 cursor-pointer items-center justify-center p-[1.5px] transition-transform"
                    style={{
                      backgroundColor: reached ? stage.color : "rgba(17,17,17,0.18)",
                      clipPath: designTokens.shapes.hexagon,
                      transform: idx === mobileStageIdx ? "scale(1.12)" : "scale(1)",
                    }}
                  >
                    <div
                      className={cn(
                        "clip-hexagon flex h-full w-full items-center justify-center font-mono text-[10px] font-extrabold",
                        idx === mobileStageIdx ? "text-white" : "bg-white text-[#111111]"
                      )}
                      style={idx === mobileStageIdx ? { backgroundColor: stage.color } : undefined}
                    >
                      {stage.step}
                    </div>
                  </button>
                );
              })}
            </div>

            <MobileSwipeCarousel
              ariaLabel="Delivery methodology stages"
              activeIndex={mobileStageIdx}
              onActiveChange={setMobileStageIdx}
              slideClassName="w-[82%] sm:w-[68%]"
              slideColors={STAGES.map((s) => s.color)}
            >
              {STAGES.map((stage) => (
                <div
                  key={stage.step}
                  style={{
                    ["--panel-cut" as string]: "18px",
                    background: `linear-gradient(135deg, ${stage.color}AA, rgba(17,17,17,0.1))`,
                  }}
                  className="clip-diagonal-cut h-full p-[1.25px]"
                >
                  <div className="clip-diagonal-inner flex h-full flex-col justify-between bg-white p-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-mono text-[11px] font-bold uppercase tracking-wider"
                          style={{ color: stage.color }}
                        >
                          Stage {stage.step}
                        </span>
                        <span
                          className="flex h-8 w-8 items-center justify-center text-white"
                          style={{
                            backgroundColor: stage.color,
                            clipPath: designTokens.shapes.diagonalCut,
                            ["--cut" as string]: "6px",
                          }}
                        >
                          {stage.icon}
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-lg font-extrabold text-[#111111]">
                        {stage.title}
                      </h3>
                      <p className="mt-0.5 font-mono text-[11px] font-medium text-[#52525B]">
                        {stage.subtitle}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-[#52525B]">
                        {stage.desc}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </MobileSwipeCarousel>
          </div>

          {/* Desktop Alternating Connected SVG Spine Timeline */}
          <div className="relative mt-16 hidden md:block">
          {/* Desktop Center Animated SVG Path Spine */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 left-5 w-px bg-[#111111]/10 md:left-1/2 md:-translate-x-1/2"
          >
            <motion.div
              style={{
                scaleY: reduceMotion ? 1 : lineScale,
                transformOrigin: "top center",
                background:
                  "linear-gradient(180deg, #EA4335 0%, #4285F4 35%, #34A853 68%, #FBBC05 100%)",
              }}
              className="h-full w-[2.5px] -translate-x-[0.75px]"
            />
          </div>

          <div className="space-y-10 sm:space-y-14">
            {STAGES.map((stage, idx) => {
              const isLeft = idx % 2 === 0;
              return (
                <motion.div
                  key={stage.step}
                  initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="relative grid grid-cols-1 items-center gap-6 pl-14 md:grid-cols-12 md:gap-8 md:pl-0"
                >
                  {/* Mobile / Desktop Geometric Timeline Node */}
                  <div
                    className="absolute top-6 left-5 z-10 flex h-10 w-10 -translate-x-1/2 items-center justify-center p-[1.5px] md:top-1/2 md:left-1/2 md:-translate-y-1/2"
                    style={{
                      backgroundColor: stage.color,
                      clipPath: designTokens.shapes.hexagon,
                    }}
                  >
                    <div className="clip-hexagon flex h-full w-full items-center justify-center bg-white text-[#111111]">
                      <span className="font-mono text-[11px] font-extrabold">{stage.step}</span>
                    </div>
                  </div>

                  {/* Card Side */}
                  <div
                    className={cn(
                      "md:col-span-5",
                      isLeft ? "md:col-start-1 md:text-right" : "md:col-start-8 md:text-left"
                    )}
                  >
                    <div
                      style={{
                        ["--panel-cut" as string]: "20px",
                        background: `linear-gradient(135deg, ${stage.color}AA, rgba(17,17,17,0.1))`,
                      }}
                      className="clip-diagonal-cut p-[1.25px] text-left"
                    >
                      <div className="clip-diagonal-inner bg-white p-6 sm:p-7">
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider"
                            style={{ color: stage.color }}
                          >
                            Stage {stage.step}
                          </span>
                          <span
                            className="flex h-9 w-9 items-center justify-center text-white"
                            style={{
                              backgroundColor: stage.color,
                              clipPath: designTokens.shapes.diagonalCut,
                              ["--cut" as string]: "7px",
                            }}
                          >
                            {stage.icon}
                          </span>
                        </div>

                        <h3 className="mt-4 font-display text-xl font-extrabold text-[#111111] sm:text-2xl">
                          {stage.title}
                        </h3>
                        <p className="mt-1 font-mono text-xs font-medium text-[#52525B]">
                          {stage.subtitle}
                        </p>
                        <p className="mt-3 text-sm leading-relaxed text-[#52525B]">
                          {stage.desc}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Opposite Editorial Callout (Desktop Only) */}
                  <div
                    className={cn(
                      "hidden md:col-span-5 md:flex md:flex-col",
                      isLeft
                        ? "md:col-start-8 md:items-start md:text-left"
                        : "md:col-start-1 md:row-start-1 md:items-end md:text-right"
                    )}
                  >
                    <span
                      className="font-display text-6xl font-extrabold leading-none opacity-20"
                      style={{ color: stage.color }}
                    >
                      {stage.step}
                    </span>
                    <p className="mt-1 font-mono text-xs font-bold uppercase tracking-widest text-[#111111]">
                      {stage.visualLabel}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
