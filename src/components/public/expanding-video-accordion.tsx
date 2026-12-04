"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Code2,
  Bot,
  Film,
  TrendingUp,
  Cloud,
  ArrowUpRight,
  ChevronRight,
} from "lucide-react";
import type { Service } from "@/types/database";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { ResponsiveVideo } from "@/components/ui/responsive-video";
import { MobileSwipeCarousel } from "@/components/ui/mobile-swipe-carousel";
import { designTokens } from "@/config/design-tokens";
import { cn } from "@/lib/utils";

interface AccordionCategory {
  id: string;
  number: string;
  title: string;
  color: string;
  tagline: string;
  description: string;
  slugs: string[];
  icon: React.ReactNode;
  clipClass: string;
}

const ACCORDION_CATEGORIES: AccordionCategory[] = [
  {
    id: "development",
    number: "01",
    title: "Development",
    color: "#4285F4",
    tagline: "Websites, SaaS Portals, Mobile & E-Commerce",
    description:
      "Fast Next.js websites, multi-role web applications, cross-platform mobile apps, and conversion storefronts.",
    slugs: [
      "website-development",
      "web-application-development",
      "mobile-app-development",
      "ecommerce-development",
    ],
    icon: <Code2 className="h-5 w-5" />,
    clipClass: "clip-diagonal-cut",
  },
  {
    id: "ai-automation",
    number: "02",
    title: "AI & Automation",
    color: "#34A853",
    tagline: "AI Agents, Chatbots & Process Workflows",
    description:
      "Grounded retrieval-augmented assistants and fault-tolerant workflow integrations across your tools.",
    slugs: ["ai-agents-and-chatbots", "business-process-automation"],
    icon: <Bot className="h-5 w-5" />,
    clipClass: "clip-hexagon",
  },
  {
    id: "creative",
    number: "03",
    title: "Creative Production",
    color: "#EA4335",
    tagline: "UI/UX Design, UGC Video & Motion Graphics",
    description:
      "Design token systems, 9:16 short-form video hooks, and crisp UI motion graphics built for retention.",
    slugs: [
      "ui-ux-design",
      "ugc-content-creation",
      "video-editing-and-motion-graphics",
    ],
    icon: <Film className="h-5 w-5" />,
    clipClass: "clip-triangle",
  },
  {
    id: "growth",
    number: "04",
    title: "Digital Growth",
    color: "#FBBC05",
    tagline: "Social Media Management & Digital Marketing",
    description:
      "Consistent editorial storytelling, creator content calendars, technical SEO, and measurable funnel analytics.",
    slugs: ["social-media-management", "digital-marketing"],
    icon: <TrendingUp className="h-5 w-5" />,
    clipClass: "clip-trapezoid",
  },
  {
    id: "cloud",
    number: "05",
    title: "Cloud & Technology",
    color: "#4285F4",
    tagline: "Cloud DevOps, Custom Software & IT Systems",
    description:
      "CI/CD automation, security hardening, containerization, and tailored operational architecture.",
    slugs: [
      "cloud-computing-and-devops",
      "custom-software-development",
      "custom-it-solutions",
    ],
    icon: <Cloud className="h-5 w-5" />,
    clipClass: "clip-diamond",
  },
];

function CategoryVideoFallback({
  category,
  isActive,
}: {
  category: AccordionCategory;
  isActive: boolean;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#0B0E14] p-5"
      style={{
        backgroundImage: `radial-gradient(circle at 80% 20%, ${category.color}28, transparent 58%)`,
      }}
    >
      <div className="flex items-center justify-between">
        <span
          className="font-mono text-[10px] font-bold uppercase tracking-widest"
          style={{ color: category.color }}
        >
          {category.tagline}
        </span>
        <span className="border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-[#A1A1AA]">
          PREVIEW
        </span>
      </div>

      {/* Motion geometric visual emblem */}
      <div className="my-4 flex items-center justify-center">
        <motion.div
          animate={
            reduceMotion || !isActive
              ? { scale: 1, rotate: 0 }
              : { scale: [1, 1.06, 1], rotate: [0, 3, -2, 0] }
          }
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
          className="flex h-20 w-24 items-center justify-center"
          style={{
            backgroundColor: `${category.color}22`,
            border: `1.5px solid ${category.color}`,
            clipPath:
              category.id === "creative"
                ? designTokens.shapes.triangle
                : category.id === "ai-automation"
                  ? designTokens.shapes.hexagon
                  : category.id === "growth"
                    ? designTokens.shapes.trapezoid
                    : category.id === "cloud"
                      ? designTokens.shapes.diamond
                      : designTokens.shapes.diagonalCut,
            ["--cut" as string]: "14px",
          }}
        >
          <span style={{ color: category.color }}>{category.icon}</span>
        </motion.div>
      </div>

      {/* Animated telemetry bars */}
      <div className="space-y-1.5">
        <div className="h-1.5 w-full overflow-hidden bg-white/10">
          <motion.div
            animate={
              reduceMotion || !isActive
                ? { width: "68%" }
                : { width: ["35%", "90%", "60%"] }
            }
            transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
            style={{ backgroundColor: category.color }}
            className="h-full"
          />
        </div>
        <div className="flex justify-between font-mono text-[10px] text-[#A1A1AA]">
          <span>Triwiilow Studio Discipline</span>
          <span style={{ color: category.color }}>Active</span>
        </div>
      </div>
    </div>
  );
}

export function ExpandingVideoAccordion({ services }: { services: Service[] }) {
  const [activeId, setActiveId] = React.useState<string>("development");

  const mapCategoryServices = (slugs: string[]) => {
    return slugs
      .map((slug) => services.find((s) => s.slug === slug))
      .filter((s): s is Service => Boolean(s));
  };

  return (
    <section className="relative bg-transparent px-3 sm:px-6 lg:px-8">
      <div
        data-nav-theme="dark"
        style={{
          ["--panel-cut" as string]: "32px",
          background:
            "linear-gradient(135deg, rgba(234,67,53,0.45), rgba(255,255,255,0.12), rgba(66,133,244,0.4))",
        }}
        className="clip-diagonal-cut mx-auto max-w-[1380px] p-[1.25px]"
      >
        <div className="clip-diagonal-inner bg-[#11151D]/86 px-4 py-7 text-white backdrop-blur-md sm:px-8 sm:py-12 lg:px-12 lg:py-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end lg:gap-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#EA4335]">
                <span className="h-2 w-2 bg-[#EA4335]" /> 5 Disciplines • {services.length} Services
              </span>
              <h2
                style={{ fontSize: "clamp(1.6rem, 3.6vw, 3rem)", lineHeight: 1.08 }}
                className="mt-2 font-display font-extrabold tracking-tight text-white"
              >
                Capabilities Built for Measurable Scale
              </h2>
            </div>
            <TriwiilowButton variant="primary" size="md" href="/services" arrow="right">
              View All {services.length} Services
            </TriwiilowButton>
          </div>

        {/* Desktop Interactive Expanding Video Accordion */}
        <div className="mt-12 hidden h-[490px] gap-3 lg:flex">
          {ACCORDION_CATEGORIES.map((category) => {
            const isActive = activeId === category.id;
            const catServices = mapCategoryServices(category.slugs);

            return (
              <motion.div
                key={category.id}
                layout
                onMouseEnter={() => setActiveId(category.id)}
                onClick={() => setActiveId(category.id)}
                transition={{ type: "spring", stiffness: 280, damping: 30 }}
                style={{
                  flex: isActive ? 3.3 : 1,
                  ["--panel-cut" as string]: "22px",
                  background: isActive
                    ? `linear-gradient(150deg, ${category.color}CC, rgba(255,255,255,0.16))`
                    : "linear-gradient(150deg, rgba(255,255,255,0.14), rgba(255,255,255,0.04))",
                }}
                className="clip-diagonal-cut relative cursor-pointer p-[1.25px]"
              >
                <div
                  className={cn(
                    "clip-diagonal-inner relative flex h-full w-full flex-col justify-between overflow-hidden p-5 transition-colors duration-300",
                    isActive ? "bg-[#0B0E14]" : "bg-[#171C25] hover:bg-[#19202B]"
                  )}
                >
                  {/* Top Bar: Large Index + Silhouette */}
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className="font-display text-3xl font-extrabold leading-none transition-colors"
                      style={{ color: isActive ? category.color : "#A1A1AA" }}
                    >
                      {category.number}
                    </span>
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center border border-white/10 bg-white/5",
                        isActive && "border-white/25"
                      )}
                      style={{ color: category.color }}
                    >
                      {category.icon}
                    </span>
                  </div>

                  {isActive ? (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.25 }}
                      className="mt-4 flex flex-1 flex-col justify-between gap-4"
                    >
                      <div className="grid grid-cols-12 gap-4 items-stretch flex-1">
                        <div className="col-span-6 flex flex-col justify-between">
                          <div>
                            <h3 className="font-display text-2xl font-extrabold text-white">
                              {category.title}
                            </h3>
                            <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                              {category.description}
                            </p>
                          </div>

                          <div className="space-y-1.5 pt-2">
                            <p className="font-mono text-[10px] uppercase tracking-wider text-white/45">
                              Included Capabilities
                            </p>
                            <div className="space-y-1">
                              {catServices.map((svc) => (
                                <Link
                                  key={svc.slug}
                                  href={`/services/${svc.slug}`}
                                  className="group/link flex items-center justify-between border border-white/10 bg-[#171C25] px-3 py-1.5 text-xs font-semibold text-white/90 transition-colors hover:border-white/30 hover:text-white"
                                >
                                  <span className="truncate">{svc.title}</span>
                                  <ArrowUpRight
                                    className="h-3.5 w-3.5 shrink-0 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
                                    style={{ color: category.color }}
                                  />
                                </Link>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="col-span-6 h-full min-h-[250px] overflow-hidden border border-white/10">
                          <ResponsiveVideo
                            ariaLabel={`${category.title} showcase`}
                            isActive={isActive}
                            slotTag={`accordion-${category.id}`}
                            fallbackVisual={
                              <CategoryVideoFallback category={category} isActive={isActive} />
                            }
                          />
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="flex flex-1 flex-col justify-end pb-1">
                      <p className="font-display text-lg font-bold leading-snug text-white">
                        {category.title}
                      </p>
                      <p className="mt-1.5 text-xs text-[#A1A1AA] line-clamp-2">
                        {category.tagline}
                      </p>
                      <span
                        className="mt-3 inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wider"
                        style={{ color: category.color }}
                      >
                        Inspect <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Tablet & Mobile Horizontal Compact Category Selector + Single Active Panel */}
        <div className="mt-6 space-y-4 lg:hidden">
          <MobileSwipeCarousel
            ariaLabel="Service discipline selector"
            activeIndex={ACCORDION_CATEGORIES.findIndex((c) => c.id === activeId)}
            onActiveChange={(idx) => setActiveId(ACCORDION_CATEGORIES[idx].id)}
            slideClassName="w-[56%] sm:w-[38%]"
            slideColors={ACCORDION_CATEGORIES.map((c) => c.color)}
          >
            {ACCORDION_CATEGORIES.map((category) => {
              const isActive = activeId === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setActiveId(category.id)}
                  style={{
                    ["--panel-cut" as string]: "14px",
                    background: isActive
                      ? `linear-gradient(135deg, ${category.color}CC, rgba(255,255,255,0.2))`
                      : "linear-gradient(135deg, rgba(255,255,255,0.14), rgba(255,255,255,0.04))",
                  }}
                  className="clip-diagonal-cut block w-full cursor-pointer p-[1.25px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]"
                >
                  <div
                    className={cn(
                      "clip-diagonal-inner flex h-[118px] flex-col justify-between p-3.5 transition-colors",
                      isActive ? "bg-[#0B0E14] text-white" : "bg-[#171C25] text-white/85"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="font-display text-lg font-extrabold"
                        style={{ color: category.color }}
                      >
                        {category.number}
                      </span>
                      <span style={{ color: category.color }}>{category.icon}</span>
                    </div>
                    <div>
                      <p className="font-display text-sm font-bold leading-snug text-white">
                        {category.title}
                      </p>
                      <p className="mt-0.5 truncate text-[10px] text-[#A1A1AA]">
                        {category.slugs.length} services
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </MobileSwipeCarousel>

          {(() => {
            const activeCategory =
              ACCORDION_CATEGORIES.find((c) => c.id === activeId) ?? ACCORDION_CATEGORIES[0];
            const activeServices = mapCategoryServices(activeCategory.slugs);
            return (
              <div
                style={{
                  ["--panel-cut" as string]: "18px",
                  background: `linear-gradient(135deg, ${activeCategory.color}BB, rgba(255,255,255,0.14))`,
                }}
                className="clip-diagonal-cut p-[1.25px]"
              >
                <div className="clip-diagonal-inner space-y-4 bg-[#0B0E14] p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span
                        className="font-mono text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: activeCategory.color }}
                      >
                        {activeCategory.number} — {activeCategory.title}
                      </span>
                      <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA] sm:text-sm">
                        {activeCategory.description}
                      </p>
                    </div>
                  </div>

                  <div className="h-32 overflow-hidden border border-white/10 sm:h-40">
                    <ResponsiveVideo
                      ariaLabel={`${activeCategory.title} mobile preview`}
                      isActive
                      slotTag={`accordion-mobile-${activeCategory.id}`}
                      fallbackVisual={
                        <CategoryVideoFallback category={activeCategory} isActive />
                      }
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activeServices.map((svc) => (
                      <Link
                        key={svc.slug}
                        href={`/services/${svc.slug}`}
                        className="flex items-center justify-between border border-white/10 bg-[#171C25] px-3 py-2 text-xs font-semibold text-white"
                      >
                        <span className="truncate pr-2">{svc.title}</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 shrink-0"
                          style={{ color: activeCategory.color }}
                        />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
        </div>
      </div>
    </section>
  );
}
