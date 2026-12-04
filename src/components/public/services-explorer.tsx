"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import type { Service } from "@/types/database";
import { DynamicIcon } from "@/components/public/icon-map";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { designTokens } from "@/config/design-tokens";
import { cn } from "@/lib/utils";

type CategoryFilter =
  | "all"
  | "development"
  | "ai-automation"
  | "creative"
  | "growth"
  | "cloud";

const FILTERS: { id: CategoryFilter; label: string; color: string; slugs?: string[] }[] = [
  { id: "all", label: "All Capabilities", color: "#4285F4" },
  {
    id: "development",
    label: "Development",
    color: "#4285F4",
    slugs: [
      "website-development",
      "web-application-development",
      "mobile-app-development",
      "ecommerce-development",
    ],
  },
  {
    id: "ai-automation",
    label: "AI & Automation",
    color: "#34A853",
    slugs: ["ai-agents-and-chatbots", "business-process-automation"],
  },
  {
    id: "creative",
    label: "Creative Production",
    color: "#EA4335",
    slugs: [
      "ui-ux-design",
      "ugc-content-creation",
      "video-editing-and-motion-graphics",
    ],
  },
  {
    id: "growth",
    label: "Digital Growth",
    color: "#FBBC05",
    slugs: ["social-media-management", "digital-marketing"],
  },
  {
    id: "cloud",
    label: "Cloud & Tech",
    color: "#4285F4",
    slugs: [
      "cloud-computing-and-devops",
      "custom-software-development",
      "custom-it-solutions",
    ],
  },
];

export function ServicesExplorer({ services }: { services: Service[] }) {
  const [filter, setFilter] = React.useState<CategoryFilter>("all");
  const reduceMotion = useReducedMotion();

  const activeFilterObj = FILTERS.find((f) => f.id === filter) ?? FILTERS[0];
  const filteredServices =
    filter === "all" || !activeFilterObj.slugs
      ? services
      : services.filter((s) => activeFilterObj.slugs?.includes(s.slug));

  const featuredTop = filteredServices.slice(0, 2);
  const remaining = filteredServices.slice(2);

  return (
    <div className="space-y-14">
      {/* Interactive Category Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        {FILTERS.map((item) => {
          const isActive = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              style={{
                ["--cut" as string]: "9px",
                clipPath: designTokens.shapes.diagonalCut,
                borderColor: isActive ? item.color : "rgba(17,17,17,0.14)",
              }}
              className={cn(
                "cursor-pointer border px-4 py-2 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]",
                isActive
                  ? "bg-[#0B0E14] text-white"
                  : "bg-white text-[#111111] hover:bg-[#11151D] hover:text-white"
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Alternating Featured Split-Screen Editorial Showcases */}
      <div className="space-y-8">
        {featuredTop.map((service, idx) => {
          const isReversed = idx % 2 === 1;
          return (
            <motion.div
              key={service.slug}
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
            >
              <GeometricCard
                accentColor={service.accent_color}
                surface="dark"
                cut={28}
                interactive={false}
                innerClassName="p-6 sm:p-10"
              >
                <div className="grid items-center gap-8 lg:grid-cols-12">
                  <div
                    className={cn(
                      "space-y-4 lg:col-span-7",
                      isReversed && "lg:order-2"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-11 w-11 items-center justify-center text-white"
                        style={{
                          backgroundColor: service.accent_color,
                          ["--cut" as string]: "8px",
                          clipPath: designTokens.shapes.diagonalCut,
                        }}
                      >
                        <DynamicIcon name={service.icon_name} className="h-5 w-5" />
                      </span>
                      <span
                        className="font-mono text-xs font-bold uppercase tracking-wider"
                        style={{ color: service.accent_color }}
                      >
                        Featured Capability • 0{idx + 1}
                      </span>
                    </div>

                    <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                      {service.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
                      {service.short_description}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {(service.technologies ?? []).slice(0, 5).map((tech) => (
                        <span
                          key={tech}
                          className="border border-white/12 bg-[#171C25] px-2.5 py-1 font-mono text-[11px] text-white/85"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <TriwiilowButton
                        variant="primary"
                        size="md"
                        href={`/services/${service.slug}`}
                        arrow="right"
                      >
                        Explore Service
                      </TriwiilowButton>
                      <TriwiilowButton
                        variant="secondary"
                        size="md"
                        href={`/contact?service=${encodeURIComponent(service.title)}`}
                        arrow="diagonal"
                      >
                        Request Quote
                      </TriwiilowButton>
                    </div>
                  </div>

                  <div
                    className={cn(
                      "border border-white/10 bg-[#171C25] p-6 lg:col-span-5",
                      isReversed && "lg:order-1"
                    )}
                    style={{
                      ["--cut" as string]: "20px",
                      clipPath: designTokens.shapes.diagonalCut,
                    }}
                  >
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#A1A1AA]">
                      Key Deliverables
                    </p>
                    <ul className="mt-4 space-y-3">
                      {(service.deliverables ?? []).slice(0, 4).map((del) => (
                        <li
                          key={del}
                          className="flex items-start gap-2.5 text-sm text-white/90"
                        >
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0"
                            style={{ color: service.accent_color }}
                          />
                          <span>{del}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </GeometricCard>
            </motion.div>
          );
        })}
      </div>

      {/* Asymmetric Geometric Bento List for Remaining Services */}
      {remaining.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-12">
          {remaining.map((service, idx) => {
            const isWide = idx % 3 === 0;
            return (
              <GeometricCard
                key={service.slug}
                accentColor={service.accent_color}
                surface="light"
                cut={22}
                className={cn(
                  isWide ? "lg:col-span-6" : idx % 3 === 1 ? "lg:col-span-3" : "lg:col-span-3"
                )}
                innerClassName="p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className="flex h-10 w-10 items-center justify-center text-white"
                      style={{
                        backgroundColor: service.accent_color,
                        ["--cut" as string]: "7px",
                        clipPath: designTokens.shapes.diagonalCut,
                      }}
                    >
                      <DynamicIcon name={service.icon_name} className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-xs font-bold text-[#52525B]">
                      {String(idx + 3).padStart(2, "0")}
                    </span>
                  </div>

                  <h2 className="mt-4 font-display text-xl font-extrabold text-[#111111]">
                    {service.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
                    {service.short_description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(service.technologies ?? []).slice(0, 3).map((tech) => (
                      <span
                        key={tech}
                        className="border border-[#111111]/10 bg-[#F8F9FA] px-2 py-0.5 font-mono text-[10px] font-medium text-[#52525B]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#111111]/10 pt-4">
                  <Link
                    href={`/services/${service.slug}`}
                    className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[#111111] transition-colors hover:text-[#EA4335]"
                  >
                    Explore Service
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                  <TriwiilowButton
                    variant="outline"
                    size="sm"
                    href={`/contact?service=${encodeURIComponent(service.title)}`}
                    arrow="none"
                  >
                    Quote
                  </TriwiilowButton>
                </div>
              </GeometricCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
