"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { BrandMark } from "@/components/brand/brand-logo";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { ResponsiveVideo } from "@/components/ui/responsive-video";
import { designTokens } from "@/config/design-tokens";
import { cn } from "@/lib/utils";

interface TechNode {
  id: string;
  name: string;
  short: string;
  ring: 1 | 2;
  angleDeg: number;
  color: string;
  category: string;
  purpose: string;
  serviceLabel: string;
  serviceHref: string;
}

const TECH_NODES: TechNode[] = [
  {
    id: "nextjs",
    name: "Next.js",
    short: "NX",
    ring: 1,
    angleDeg: 15,
    color: "#4285F4",
    category: "Web Framework",
    purpose: "App Router SSR, edge routing, and high-speed SEO-ready web experiences.",
    serviceLabel: "Website Development",
    serviceHref: "/services/website-development",
  },
  {
    id: "react",
    name: "React 19",
    short: "RC",
    ring: 1,
    angleDeg: 105,
    color: "#4285F4",
    category: "Interactive UI",
    purpose: "Composable client interfaces, interactive flows, and fluid state management.",
    serviceLabel: "Web App Development",
    serviceHref: "/services/web-application-development",
  },
  {
    id: "typescript",
    name: "TypeScript",
    short: "TS",
    ring: 1,
    angleDeg: 195,
    color: "#34A853",
    category: "Type Safety",
    purpose: "Strict compile-time validation across API contracts, forms, and database queries.",
    serviceLabel: "Custom Software",
    serviceHref: "/services/custom-software-development",
  },
  {
    id: "postgresql",
    name: "PostgreSQL",
    short: "PG",
    ring: 1,
    angleDeg: 285,
    color: "#FBBC05",
    category: "Relational Data",
    purpose: "Normalized schemas, transactional guarantees, indexing, and row-level policies.",
    serviceLabel: "Web App Development",
    serviceHref: "/services/web-application-development",
  },
  {
    id: "supabase",
    name: "Supabase",
    short: "SB",
    ring: 2,
    angleDeg: 0,
    color: "#34A853",
    category: "Backend & Auth",
    purpose: "Authentication, row-level security, private storage buckets, and real-time sync.",
    serviceLabel: "Custom IT Solutions",
    serviceHref: "/services/custom-it-solutions",
  },
  {
    id: "python",
    name: "Python & FastAPI",
    short: "PY",
    ring: 2,
    angleDeg: 60,
    color: "#FBBC05",
    category: "AI & Services",
    purpose: "Microservices, document parsing, and intelligent data orchestration pipelines.",
    serviceLabel: "Process Automation",
    serviceHref: "/services/business-process-automation",
  },
  {
    id: "ai",
    name: "AI Agents & RAG",
    short: "AI",
    ring: 2,
    angleDeg: 120,
    color: "#EA4335",
    category: "Intelligent Systems",
    purpose: "Grounded retrieval assistants, tool execution, and automated triage bots.",
    serviceLabel: "AI Agents & Chatbots",
    serviceHref: "/services/ai-agents-and-chatbots",
  },
  {
    id: "aws",
    name: "AWS & Vercel",
    short: "CL",
    ring: 2,
    angleDeg: 180,
    color: "#4285F4",
    category: "Cloud Hosting",
    purpose: "Global edge deployment, serverless scale, and dependable uptime infrastructure.",
    serviceLabel: "Cloud & DevOps",
    serviceHref: "/services/cloud-computing-and-devops",
  },
  {
    id: "docker",
    name: "Docker",
    short: "DK",
    ring: 2,
    angleDeg: 240,
    color: "#4285F4",
    category: "Containers",
    purpose: "Reproducible builds, isolated services, and automated CI/CD release workflows.",
    serviceLabel: "Cloud & DevOps",
    serviceHref: "/services/cloud-computing-and-devops",
  },
  {
    id: "cloudflare",
    name: "Cloudflare",
    short: "CF",
    ring: 2,
    angleDeg: 300,
    color: "#EA4335",
    category: "Edge & DNS",
    purpose: "DNS routing, SSL encryption, caching layers, and edge security protection.",
    serviceLabel: "Website Development",
    serviceHref: "/services/website-development",
  },
];

export function TechnologyOrbit() {
  const [selectedId, setSelectedId] = React.useState<string>("nextjs");
  const [isPaused, setIsPaused] = React.useState(false);
  const reduceMotion = useReducedMotion();

  const selectedTech = TECH_NODES.find((t) => t.id === selectedId) ?? TECH_NODES[0];
  const ring1Nodes = TECH_NODES.filter((t) => t.ring === 1);
  const ring2Nodes = TECH_NODES.filter((t) => t.ring === 2);

  const getCoords = (r: number, angleDeg: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: Math.round(220 + Math.cos(rad) * r),
      y: Math.round(220 + Math.sin(rad) * r),
    };
  };

  const animateOrbit = !reduceMotion && !isPaused;

  return (
    <section className="relative bg-transparent px-3 sm:px-6 lg:px-8">
      <div
        data-nav-theme="dark"
        style={{
          ["--panel-cut" as string]: "32px",
          background:
            "linear-gradient(135deg, rgba(52,168,83,0.42), rgba(255,255,255,0.12), rgba(66,133,244,0.42))",
        }}
        className="clip-diagonal-cut mx-auto max-w-[1380px] p-[1.25px]"
      >
        <div className="clip-diagonal-inner relative overflow-hidden bg-[#0B0E14]/86 px-4 py-8 text-white backdrop-blur-md sm:px-8 sm:py-14 lg:px-12 lg:py-24">
          {/* Geometric Masked Secondary Cinematic Video (background2.mp4, plays only when visible) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden opacity-55"
            style={{
              WebkitMaskImage:
                "radial-gradient(ellipse 68% 72% at 68% 50%, black 28%, transparent 88%)",
              maskImage:
                "radial-gradient(ellipse 68% 72% at 68% 50%, black 28%, transparent 88%)",
            }}
          >
            <ResponsiveVideo
              mp4Src="/videos/background2.mp4"
              poster="/videos/background2-poster.jpg"
              ariaLabel="Triwiilow secondary geometric orbital video backdrop"
              slotTag="technology-orbit-background2"
              className="h-full w-full"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg, rgba(11,14,20,0.88) 0%, rgba(11,14,20,0.35) 55%, rgba(11,14,20,0.6) 100%)",
              }}
            />
          </div>

          <div className="relative z-10 grid items-center gap-6 lg:grid-cols-12 lg:gap-x-12 lg:gap-y-6">
            {/* 1. Single Semantic Section Header (Top on Mobile, Top-Left on Desktop) */}
            <div className="lg:col-span-5 lg:row-start-1 lg:self-end">
              <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#34A853]">
                <span className="h-2 w-2 bg-[#34A853]" /> Technical Ecosystem
              </span>
              <h2
                style={{ fontSize: "clamp(1.6rem, 3.6vw, 3rem)", lineHeight: 1.08 }}
                className="mt-2 font-display font-extrabold tracking-tight text-white lg:mt-3"
              >
                Core Technology Architecture
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA] sm:text-sm lg:mt-3 lg:text-base">
                Select or tap any orbital node to inspect how our engineers combine frameworks,
                databases, cloud edge networks, and AI agents.
              </p>
            </div>

            {/* 3. Selected Tech Inspector (Below Orbit on Mobile, Bottom-Left on Desktop) */}
            <div className="order-3 lg:order-none lg:col-span-5 lg:row-start-2 lg:self-start">
              <motion.div
                key={selectedTech.id}
                initial={{ opacity: 0.75, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                style={{
                  ["--panel-cut" as string]: "20px",
                  background: `linear-gradient(135deg, ${selectedTech.color}AA, rgba(255,255,255,0.14))`,
                }}
                className="clip-diagonal-cut p-[1.5px]"
              >
                <div className="clip-diagonal-inner bg-[#11151D] p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <span
                      className="font-mono text-[11px] font-bold uppercase tracking-wider sm:text-xs"
                      style={{ color: selectedTech.color }}
                    >
                      {selectedTech.category}
                    </span>
                    <span className="border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                      {selectedTech.short}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-xl font-extrabold text-white sm:mt-3 sm:text-2xl">
                    {selectedTech.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA] sm:mt-2 sm:text-sm">
                    {selectedTech.purpose}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 sm:mt-5 sm:pt-4">
                    <span className="font-mono text-[11px] text-[#A1A1AA]">
                      Used in: <strong className="text-white">{selectedTech.serviceLabel}</strong>
                    </span>
                    <TriwiilowButton
                      variant="secondary"
                      size="sm"
                      href={selectedTech.serviceHref}
                      arrow="diagonal"
                    >
                      Explore Service
                    </TriwiilowButton>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* 2. Multi-Ring Concentric Orbit (Middle on Mobile via order-2, Right Span on Desktop) */}
            <div className="order-2 lg:order-none lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1">
            <div
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              className="relative mx-auto hidden h-[440px] w-[440px] items-center justify-center md:flex"
            >
              {/* Static Concentric SVG Ring Guides */}
              <svg
                viewBox="0 0 440 440"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <circle
                  cx="220"
                  cy="220"
                  r="112"
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeDasharray="4 6"
                />
                <circle
                  cx="220"
                  cy="220"
                  r="186"
                  fill="none"
                  stroke="rgba(255,255,255,0.1)"
                  strokeDasharray="5 7"
                />
              </svg>

              {/* Ring 1 Layer (Clockwise + Counter-rotating Labels) */}
              <div
                className={cn(
                  "pointer-events-none absolute inset-0 animate-orbit-slow",
                  !animateOrbit && "animate-orbit-paused"
                )}
              >
                <svg viewBox="0 0 440 440" className="absolute inset-0 h-full w-full" aria-hidden="true">
                  {ring1Nodes.map((node) => {
                    const pt = getCoords(112, node.angleDeg);
                    return (
                      <line
                        key={node.id}
                        x1="220"
                        y1="220"
                        x2={pt.x}
                        y2={pt.y}
                        stroke={node.color}
                        strokeOpacity={selectedId === node.id ? 0.75 : 0.14}
                        strokeWidth={selectedId === node.id ? 1.5 : 1}
                      />
                    );
                  })}
                </svg>

                {ring1Nodes.map((node) => {
                  const pt = getCoords(112, node.angleDeg);
                  const isSelected = node.id === selectedId;
                  return (
                    <div
                      key={node.id}
                      style={{ left: pt.x, top: pt.y }}
                      className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(node.id);
                          setIsPaused(true);
                        }}
                        onFocus={() => {
                          setSelectedId(node.id);
                          setIsPaused(true);
                        }}
                        style={{
                          ["--cut" as string]: "8px",
                          clipPath: designTokens.shapes.diagonalCut,
                          borderColor: isSelected ? node.color : "rgba(255,255,255,0.2)",
                          boxShadow: isSelected ? `0 0 22px -6px ${node.color}` : undefined,
                        }}
                        className={cn(
                          "animate-orbit-reverse flex cursor-pointer items-center gap-2 border px-3 py-1.5 backdrop-blur-md transition-transform duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]",
                          !animateOrbit && "animate-orbit-paused",
                          isSelected
                            ? "scale-110 bg-[#171C25] text-white"
                            : "bg-[#11151D]/90 text-white/85 hover:scale-105 hover:bg-[#171C25]"
                        )}
                        aria-pressed={isSelected}
                      >
                        <span className="h-2 w-2 shrink-0" style={{ backgroundColor: node.color }} />
                        <span className="whitespace-nowrap font-mono text-xs font-bold">
                          {node.name}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Ring 2 Layer (Counter-clockwise + Upright Labels) */}
              <div
                className={cn(
                  "pointer-events-none absolute inset-0 animate-orbit-reverse",
                  !animateOrbit && "animate-orbit-paused"
                )}
              >
                <svg viewBox="0 0 440 440" className="absolute inset-0 h-full w-full" aria-hidden="true">
                  {ring2Nodes.map((node) => {
                    const pt = getCoords(186, node.angleDeg);
                    return (
                      <line
                        key={node.id}
                        x1="220"
                        y1="220"
                        x2={pt.x}
                        y2={pt.y}
                        stroke={node.color}
                        strokeOpacity={selectedId === node.id ? 0.75 : 0.12}
                        strokeWidth={selectedId === node.id ? 1.5 : 1}
                      />
                    );
                  })}
                </svg>

                {ring2Nodes.map((node) => {
                  const pt = getCoords(186, node.angleDeg);
                  const isSelected = node.id === selectedId;
                  return (
                    <div
                      key={node.id}
                      style={{ left: pt.x, top: pt.y }}
                      className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(node.id);
                          setIsPaused(true);
                        }}
                        onFocus={() => {
                          setSelectedId(node.id);
                          setIsPaused(true);
                        }}
                        style={{
                          ["--cut" as string]: "8px",
                          clipPath: designTokens.shapes.diagonalCut,
                          borderColor: isSelected ? node.color : "rgba(255,255,255,0.18)",
                          boxShadow: isSelected ? `0 0 22px -6px ${node.color}` : undefined,
                        }}
                        className={cn(
                          "animate-orbit-slow flex cursor-pointer items-center gap-2 border px-3 py-1.5 backdrop-blur-md transition-transform duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]",
                          !animateOrbit && "animate-orbit-paused",
                          isSelected
                            ? "scale-110 bg-[#171C25] text-white"
                            : "bg-[#11151D]/90 text-white/85 hover:scale-105 hover:bg-[#171C25]"
                        )}
                        aria-pressed={isSelected}
                      >
                        <span className="h-2 w-2 shrink-0" style={{ backgroundColor: node.color }} />
                        <span className="whitespace-nowrap font-mono text-xs font-bold">
                          {node.name}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Center Triwiilow Core */}
              <div className="relative z-20 flex h-24 w-24 items-center justify-center border border-white/20 bg-[#171C25] shadow-2xl clip-hexagon">
                <BrandMark variant="dark" size="md" />
              </div>
            </div>

            {/* Mobile Compact Orbital Radar + Reduced-Motion Fallback */}
            {!reduceMotion ? (
              <div className="relative mx-auto flex h-[284px] w-[284px] items-center justify-center md:hidden">
                <svg
                  viewBox="0 0 284 284"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  aria-hidden="true"
                >
                  <circle
                    cx="142"
                    cy="142"
                    r="68"
                    fill="none"
                    stroke="rgba(255,255,255,0.14)"
                    strokeDasharray="3 5"
                  />
                  <circle
                    cx="142"
                    cy="142"
                    r="114"
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeDasharray="4 6"
                  />
                </svg>

                <div
                  className={cn(
                    "pointer-events-none absolute inset-0 animate-orbit-slow",
                    !animateOrbit && "animate-orbit-paused"
                  )}
                >
                  {ring1Nodes.map((node) => {
                    const rad = (node.angleDeg * Math.PI) / 180;
                    const x = Math.round(142 + Math.cos(rad) * 68);
                    const y = Math.round(142 + Math.sin(rad) * 68);
                    const isSelected = node.id === selectedId;
                    return (
                      <div
                        key={node.id}
                        style={{ left: x, top: y }}
                        className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(node.id);
                            setIsPaused(true);
                          }}
                          aria-label={node.name}
                          style={{
                            ["--cut" as string]: "5px",
                            clipPath: designTokens.shapes.diagonalCut,
                            borderColor: isSelected ? node.color : "rgba(255,255,255,0.24)",
                          }}
                          className={cn(
                            "animate-orbit-reverse flex cursor-pointer items-center gap-1 border px-2 py-1 font-mono text-[10px] font-bold backdrop-blur-md",
                            !animateOrbit && "animate-orbit-paused",
                            isSelected ? "scale-110 bg-[#171C25] text-white" : "bg-[#11151D]/90 text-white/85"
                          )}
                        >
                          <span className="h-1.5 w-1.5" style={{ backgroundColor: node.color }} />
                          <span>{node.short}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div
                  className={cn(
                    "pointer-events-none absolute inset-0 animate-orbit-reverse",
                    !animateOrbit && "animate-orbit-paused"
                  )}
                >
                  {ring2Nodes.map((node) => {
                    const rad = (node.angleDeg * Math.PI) / 180;
                    const x = Math.round(142 + Math.cos(rad) * 114);
                    const y = Math.round(142 + Math.sin(rad) * 114);
                    const isSelected = node.id === selectedId;
                    return (
                      <div
                        key={node.id}
                        style={{ left: x, top: y }}
                        className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(node.id);
                            setIsPaused(true);
                          }}
                          aria-label={node.name}
                          style={{
                            ["--cut" as string]: "5px",
                            clipPath: designTokens.shapes.diagonalCut,
                            borderColor: isSelected ? node.color : "rgba(255,255,255,0.22)",
                          }}
                          className={cn(
                            "animate-orbit-slow flex cursor-pointer items-center gap-1 border px-2 py-1 font-mono text-[10px] font-bold backdrop-blur-md",
                            !animateOrbit && "animate-orbit-paused",
                            isSelected ? "scale-110 bg-[#171C25] text-white" : "bg-[#11151D]/90 text-white/85"
                          )}
                        >
                          <span className="h-1.5 w-1.5" style={{ backgroundColor: node.color }} />
                          <span>{node.short}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="relative z-20 flex h-16 w-16 items-center justify-center border border-white/20 bg-[#171C25] shadow-xl clip-hexagon">
                  <BrandMark variant="dark" size="sm" />
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2 md:hidden">
                {TECH_NODES.map((node) => {
                  const isSelected = node.id === selectedId;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => setSelectedId(node.id)}
                      style={{
                        ["--cut" as string]: "7px",
                        clipPath: designTokens.shapes.diagonalCut,
                        borderColor: isSelected ? node.color : "rgba(255,255,255,0.14)",
                      }}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 border px-3 py-2 text-left transition-colors",
                        isSelected ? "bg-[#171C25] text-white" : "bg-[#11151D] text-white/80"
                      )}
                    >
                      <span className="h-2 w-2 shrink-0" style={{ backgroundColor: node.color }} />
                      <span className="font-mono text-xs font-semibold">{node.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
