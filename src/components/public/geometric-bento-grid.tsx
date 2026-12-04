"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Code2, ShieldCheck, Sparkles, CheckCircle2, Lock, Layers } from "lucide-react";
import { designTokens } from "@/config/design-tokens";
import { GeometricCard, TriangleVisual } from "@/components/ui/geometric-primitives";
import { MobileSwipeCarousel } from "@/components/ui/mobile-swipe-carousel";
import { cn } from "@/lib/utils";

const BENTO_MOBILE_ITEMS = [
  {
    id: "eng",
    color: "#4285F4",
    tag: "Production Engineering",
    title: "Type-Safe Full-Stack Software",
    desc: "Clean Next.js App Router architectures, PostgreSQL schemas, and fast Core Web Vitals built for ownership.",
    detail: "PostgreSQL + RLS • Zod APIs • Type-Safe React",
    icon: <Code2 className="h-4 w-4" />,
  },
  {
    id: "sec",
    color: "#34A853",
    tag: "Security-First Architecture",
    title: "Zero-Trust Access Control",
    desc: "Encrypted object storage, strict RBAC, server validation, and CSP hardening across all routes.",
    detail: "RLS Policies • CSP Headers • Encrypted Buckets",
    icon: <ShieldCheck className="h-4 w-4" />,
  },
  {
    id: "cre",
    color: "#EA4335",
    tag: "Creative Precision",
    title: "Editorial & Kinetic Storytelling",
    desc: "Cohesive design tokens, crisp UI motion timelines, and conversion-focused UGC visual craft.",
    detail: "Design Systems • 9:16 Reels • Motion Direction",
    icon: <Sparkles className="h-4 w-4" />,
  },
  {
    id: "del",
    color: "#FBBC05",
    tag: "Transparent Delivery",
    title: "Predictable Sprints & Milestones",
    desc: "Direct builder communication, documented technical decisions, staging reviews, and clean handover.",
    detail: "Scoped Specs • Staging Previews • Full Handover",
    icon: <Layers className="h-4 w-4" />,
  },
];

export function GeometricBentoGrid() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      data-nav-theme="dark"
      className="relative overflow-hidden bg-transparent py-6 text-white sm:py-10 lg:py-12"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#4285F4]">
            <span className="h-2 w-2 bg-[#4285F4]" /> Why Businesses Choose Triwiilow
          </span>
          <h2
            style={{ fontSize: "clamp(1.65rem, 3.8vw, 3.15rem)", lineHeight: 1.08 }}
            className="mt-2 font-display font-extrabold tracking-tight text-white"
          >
            Different by Design.
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA] sm:text-sm lg:text-base">
            Built like an engineering studio, not a template shop—every codebase, workflow, and
            brand narrative adheres to strict technical standards.
          </p>
        </div>

        {/* Mobile & Tablet Horizontal Geometric Feature Carousel */}
        <div className="mt-6 lg:hidden">
          <MobileSwipeCarousel
            ariaLabel="Why businesses choose Triwiilow"
            slideClassName="w-[82%] sm:w-[62%]"
            slideColors={BENTO_MOBILE_ITEMS.map((i) => i.color)}
          >
            {BENTO_MOBILE_ITEMS.map((item) => (
              <GeometricCard
                key={item.id}
                accentColor={item.color}
                surface="dark"
                cut={18}
                interactive={false}
                className="h-full"
                innerClassName="p-4 flex flex-col justify-between gap-3 bg-[#11151D]/90"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-mono text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: item.color }}
                    >
                      {item.tag}
                    </span>
                    <span
                      className="flex h-8 w-8 items-center justify-center text-white"
                      style={{
                        backgroundColor: item.color,
                        ["--cut" as string]: "6px",
                        clipPath: designTokens.shapes.diagonalCut,
                        color: item.color === "#FBBC05" ? "#111111" : "#FFFFFF",
                      }}
                    >
                      {item.icon}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-extrabold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">{item.desc}</p>
                </div>

                <details className="border-t border-white/10 pt-2.5 text-[11px] text-white/80">
                  <summary className="cursor-pointer font-mono font-semibold text-white/75 select-none">
                    Technical highlights
                  </summary>
                  <p className="mt-1.5 font-mono text-[10px]" style={{ color: item.color }}>
                    {item.detail}
                  </p>
                </details>
              </GeometricCard>
            ))}
          </MobileSwipeCarousel>
        </div>

        {/* Desktop Asymmetric 12-Column Geometric Bento Composition */}
        <div className="mt-12 hidden gap-5 lg:grid lg:grid-cols-12">
          {/* 01 — Production Engineering (Large Blue Diagonal Panel, 7 cols) */}
          <GeometricCard
            accentColor="#4285F4"
            surface="dark"
            cut={28}
            className="lg:col-span-7"
            innerClassName="p-6 sm:p-8 flex flex-col justify-between gap-6"
          >
            <div className="grid gap-6 md:grid-cols-12 md:items-center">
              <div className="md:col-span-7">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-10 w-10 items-center justify-center bg-[#4285F4] text-white"
                    style={{
                      ["--cut" as string]: "8px",
                      clipPath: designTokens.shapes.diagonalCut,
                    }}
                  >
                    <Code2 className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#4285F4]">
                    Production Engineering
                  </span>
                </div>
                <h3 className="mt-4 font-display text-2xl font-extrabold text-white">
                  Type-Safe Full-Stack Software Without Vendor Lock-In
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A1A1AA]">
                  Clean Next.js App Router architectures, strict TypeScript interfaces, normalized
                  PostgreSQL schemas, and blazing Core Web Vitals built for long-term ownership.
                </p>
              </div>

              <div className="md:col-span-5">
                <div className="border border-[#4285F4]/30 bg-[#171C25] p-4 font-mono text-[11px]">
                  <div className="flex items-center justify-between text-[#4285F4]">
                    <span>architecture.ts</span>
                    <span>Strict</span>
                  </div>
                  <div className="mt-3 space-y-2 text-[#A1A1AA]">
                    <p>
                      <span className="text-white">db:</span> PostgreSQL + RLS
                    </p>
                    <p>
                      <span className="text-white">api:</span> Zod Validated
                    </p>
                    <p>
                      <span className="text-[#34A853]">status:</span> Production Ready
                    </p>
                  </div>
                  <div className="mt-3 h-1.5 w-full overflow-hidden bg-white/10">
                    <motion.div
                      animate={
                        reduceMotion ? { width: "86%" } : { width: ["40%", "96%", "75%"] }
                      }
                      transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
                      className="h-full bg-[#4285F4]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </GeometricCard>

          {/* 02 — Security-First Architecture (Green Hexagon Panel, 5 cols) */}
          <GeometricCard
            accentColor="#34A853"
            surface="dark"
            cut={24}
            className="lg:col-span-5"
            innerClassName="p-6 sm:p-8 flex flex-col justify-between gap-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#34A853]">
                  Security-First Architecture
                </span>
                <h3 className="mt-2 font-display text-xl font-extrabold text-white">
                  Zero-Trust Boundaries & Strict Access Control
                </h3>
              </div>
              <div
                className="clip-hexagon flex h-16 w-18 shrink-0 items-center justify-center p-[1.5px]"
                style={{
                  background: "linear-gradient(135deg, #34A853, rgba(255,255,255,0.2))",
                }}
              >
                <div className="clip-hexagon flex h-full w-full items-center justify-center bg-[#171C25]">
                  <ShieldCheck className="h-6 w-6 text-[#34A853]" />
                </div>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#A1A1AA]">
              Encrypted object storage, strict RBAC, server-side input verification, and CSP
              hardening across every public and private route.
            </p>

            <div className="grid grid-cols-3 gap-2 pt-1 font-mono text-[10px]">
              {["RLS Policies", "CSP Headers", "Encrypted Docs"].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-1.5 border border-[#34A853]/30 bg-[#34A853]/10 px-2.5 py-2 text-white"
                >
                  <Lock className="h-3 w-3 shrink-0 text-[#34A853]" />
                  <span className="truncate">{item}</span>
                </div>
              ))}
            </div>
          </GeometricCard>

          {/* 03 — Creative Precision (Red Triangular Composition, 5 cols) */}
          <GeometricCard
            accentColor="#EA4335"
            surface="dark"
            cut={24}
            className="lg:col-span-5"
            innerClassName="p-6 sm:p-8 flex flex-col justify-between gap-5"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#EA4335]">
                  Creative Precision
                </span>
                <h3 className="mt-2 font-display text-xl font-extrabold text-white">
                  Editorial Typography & Kinetic Storytelling
                </h3>
              </div>
              <TriangleVisual color="#EA4335" size={88}>
                <Sparkles className="h-4 w-4 text-[#EA4335]" />
              </TriangleVisual>
            </div>

            <p className="text-sm leading-relaxed text-[#A1A1AA]">
              Cohesive design tokens, crisp UI motion timelines, and conversion-focused UGC visual
              craft that make products unforgettable.
            </p>

            <div className="flex items-center gap-2 border-t border-white/10 pt-3">
              {["#EA4335", "#4285F4", "#34A853", "#FBBC05"].map((hex, i) => (
                <motion.span
                  key={hex}
                  animate={
                    reduceMotion ? undefined : { opacity: [0.5, 1, 0.5] }
                  }
                  transition={{ duration: 2.5, repeat: Infinity, delay: i * 0.35 }}
                  style={{ backgroundColor: hex }}
                  className="h-2 flex-1"
                />
              ))}
            </div>
          </GeometricCard>

          {/* 04 — Transparent Delivery (Yellow Trapezoid-Inspired Panel, 7 cols) */}
          <GeometricCard
            accentColor="#FBBC05"
            surface="dark"
            cut={28}
            className="lg:col-span-7"
            innerClassName="p-6 sm:p-8 flex flex-col justify-between gap-6"
          >
            <div className="grid gap-6 md:grid-cols-12 md:items-center">
              <div className="md:col-span-6">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-10 w-10 items-center justify-center bg-[#FBBC05] text-[#111111]"
                    style={{ clipPath: designTokens.shapes.trapezoid }}
                  >
                    <Layers className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#FBBC05]">
                    Transparent Delivery
                  </span>
                </div>
                <h3 className="mt-4 font-display text-2xl font-extrabold text-white">
                  Predictable Sprints & Honest Milestones
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A1A1AA]">
                  Direct builder communication, documented technical decisions, staging previews
                  before rollout, and complete repository handover.
                </p>
              </div>

              <div className="space-y-2.5 md:col-span-6">
                {[
                  { label: "01 Scope & Acceptance Spec", state: "Aligned" },
                  { label: "02 Interactive Staging Reviews", state: "Iterative" },
                  { label: "03 Full Repo & Docs Handover", state: "Guaranteed" },
                ].map((milestone, idx) => (
                  <div
                    key={milestone.label}
                    style={{ clipPath: designTokens.shapes.trapezoid }}
                    className={cn(
                      "flex items-center justify-between border border-white/10 bg-[#171C25] px-4 py-2.5 text-xs",
                      idx === 0 && "border-[#FBBC05]/40"
                    )}
                  >
                    <span className="flex items-center gap-2 font-semibold text-white">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#FBBC05]" />
                      {milestone.label}
                    </span>
                    <span className="font-mono text-[10px] text-[#FBBC05]">
                      {milestone.state}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </GeometricCard>
        </div>
      </div>
    </section>
  );
}
