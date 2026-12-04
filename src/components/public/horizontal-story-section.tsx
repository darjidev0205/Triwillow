"use client";

import * as React from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Code2, Bot, Film, Cloud, Terminal, Cpu, Sparkles } from "lucide-react";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { ResponsiveVideo } from "@/components/ui/responsive-video";
import { MobileSwipeCarousel } from "@/components/ui/mobile-swipe-carousel";
import { designTokens } from "@/config/design-tokens";
import { cn } from "@/lib/utils";

interface StoryPanel {
  number: string;
  title: string;
  pillar: string;
  color: string;
  shape: "diagonalCut" | "hexagon" | "triangle" | "asymmetric";
  headline: string;
  description: string;
  highlights: string[];
  ctaLabel: string;
  ctaHref: string;
  slotTag: string;
}

const STORY_PANELS: StoryPanel[] = [
  {
    number: "01",
    title: "Engineering",
    pillar: "Blue System Architecture",
    color: "#4285F4",
    shape: "diagonalCut",
    headline: "Full-stack platforms engineered for velocity and reliability.",
    description:
      "Responsive Next.js marketing websites, multi-tenant SaaS dashboards, and type-safe PostgreSQL backends built with zero template bloat.",
    highlights: ["Next.js & React", "PostgreSQL & RLS", "Core Web Vitals"],
    ctaLabel: "Explore Engineering",
    ctaHref: "/services/website-development",
    slotTag: "story-engineering-stage",
  },
  {
    number: "02",
    title: "Intelligence",
    pillar: "Green Connected Networks",
    color: "#34A853",
    shape: "hexagon",
    headline: "Grounded AI agents & automated operational pipelines.",
    description:
      "Connect intake forms, CRMs, vector knowledge retrieval, and automated webhook triggers so repetitive manual workflows run continuously.",
    highlights: ["RAG Chatbots", "Webhook Triggers", "CRM Automation"],
    ctaLabel: "Explore AI & Automation",
    ctaHref: "/services/ai-agents-and-chatbots",
    slotTag: "story-intelligence-stage",
  },
  {
    number: "03",
    title: "Creativity",
    pillar: "Red Dynamic Motion",
    color: "#EA4335",
    shape: "triangle",
    headline: "UGC production, kinetic editing & social storytelling.",
    description:
      "Vertical video hooks, UI motion callouts, social media calendars, and editorial design systems engineered to capture real brand attention.",
    highlights: ["9:16 UGC Reels", "Motion Graphics", "Design Systems"],
    ctaLabel: "Explore Creative Craft",
    ctaHref: "/services/ugc-content-creation",
    slotTag: "story-creativity-stage",
  },
  {
    number: "04",
    title: "Innovation",
    pillar: "Yellow Cloud Transformation",
    color: "#FBBC05",
    shape: "asymmetric",
    headline: "Resilient cloud delivery & forward-looking architecture.",
    description:
      "CI/CD pipelines, Cloudflare edge security, containerization, and system modernization built to scale smoothly with your business.",
    highlights: ["Cloudflare Edge", "CI/CD Pipelines", "IT Advisory"],
    ctaLabel: "Explore Cloud Solutions",
    ctaHref: "/services/cloud-computing-and-devops",
    slotTag: "story-innovation-stage",
  },
];

function StoryPanelVisual({ panel }: { panel: StoryPanel }) {
  const reduceMotion = useReducedMotion();

  if (panel.number === "01") {
    return (
      <div className="relative flex h-full w-full flex-col justify-between bg-[#0B0E14] p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#4285F4]">
            <Terminal className="h-3.5 w-3.5" />
            <span>triwiilow.app / architecture.tsx</span>
          </div>
          <span className="rounded bg-[#4285F4]/20 px-2 py-0.5 font-mono text-[10px] text-[#4285F4]">
            ILLUST. UI
          </span>
        </div>
        <div className="my-4 grid grid-cols-3 gap-3">
          <div className="col-span-2 space-y-2 border border-white/10 bg-[#171C25] p-3 font-mono text-[11px] text-white/80">
            <p className="text-[#4285F4]">export async function deployPlatform() &#123;</p>
            <p className="pl-3 text-white/65">schema: &quot;strict-postgres-rls&quot;,</p>
            <p className="pl-3 text-[#34A853]">edgeCache: &quot;verified-fast&quot;,</p>
            <p className="text-[#4285F4]">&#125;</p>
          </div>
          <div className="flex flex-col justify-between border border-[#4285F4]/30 bg-[#4285F4]/10 p-3">
            <Code2 className="h-5 w-5 text-[#4285F4]" />
            <div>
              <p className="font-mono text-[10px] text-[#A1A1AA]">BUILD</p>
              <p className="font-display text-xs font-bold text-white">Type-Safe</p>
            </div>
          </div>
        </div>
        <div className="h-2 w-full overflow-hidden bg-white/10">
          <motion.div
            animate={reduceMotion ? { width: "75%" } : { width: ["25%", "95%", "65%"] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            className="h-full bg-[#4285F4]"
          />
        </div>
      </div>
    );
  }

  if (panel.number === "02") {
    return (
      <div className="relative flex h-full w-full flex-col justify-between bg-[#0B0E14] p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#34A853]">
            <Bot className="h-3.5 w-3.5" />
            <span>agent-orchestrator / workflow</span>
          </div>
          <span className="rounded bg-[#34A853]/20 px-2 py-0.5 font-mono text-[10px] text-[#34A853]">
            ILLUST. UI
          </span>
        </div>
        <div className="my-auto flex items-center justify-between gap-2 py-4">
          {["Enquiry", "RAG Context", "CRM Sync"].map((node, i) => (
            <React.Fragment key={node}>
              <motion.div
                animate={reduceMotion ? undefined : { y: [0, i % 2 === 0 ? -4 : 4, 0] }}
                transition={{ duration: 3, repeat: Infinity, delay: i * 0.35 }}
                className="clip-hexagon flex h-20 w-24 shrink-0 flex-col items-center justify-center bg-[#171C25] p-2 text-center"
              >
                <span className="font-mono text-[10px] font-bold text-[#34A853]">0{i + 1}</span>
                <span className="mt-0.5 text-[11px] font-semibold text-white">{node}</span>
              </motion.div>
              {i < 2 && <div className="h-[2px] flex-1 bg-gradient-to-r from-[#34A853]/70 to-[#34A853]/20" />}
            </React.Fragment>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[11px] text-[#A1A1AA]">
          <span>Human Handoff Ready</span>
          <span className="text-[#34A853]">● Active</span>
        </div>
      </div>
    );
  }

  if (panel.number === "03") {
    return (
      <div className="relative flex h-full w-full flex-col justify-between bg-[#0B0E14] p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#EA4335]">
            <Film className="h-3.5 w-3.5" />
            <span>reel-studio / timeline_9x16</span>
          </div>
          <span className="rounded bg-[#EA4335]/20 px-2 py-0.5 font-mono text-[10px] text-[#EA4335]">
            ILLUST. UI
          </span>
        </div>
        <div className="my-4 grid grid-cols-12 items-center gap-3">
          <div
            className="clip-triangle col-span-5 flex h-28 items-center justify-center bg-gradient-to-br from-[#EA4335]/40 to-[#171C25]"
          >
            <Film className="mt-5 h-7 w-7 text-white" />
          </div>
          <div className="col-span-7 space-y-2.5">
            {["Hook Cut 00:03", "Motion Overlay", "Color & Mix"].map((track, idx) => (
              <div key={track} className="space-y-1">
                <span className="font-mono text-[10px] text-[#A1A1AA]">{track}</span>
                <div className="h-2.5 w-full bg-[#171C25]">
                  <motion.div
                    animate={
                      reduceMotion
                        ? { width: `${70 + idx * 10}%` }
                        : { width: [`${35 + idx * 12}%`, `${88 - idx * 6}%`, `${50 + idx * 8}%`] }
                    }
                    transition={{ duration: 4, repeat: Infinity, delay: idx * 0.4 }}
                    className="h-full bg-[#EA4335]"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between font-mono text-[11px] text-[#A1A1AA]">
          <span>Short-Form & Motion</span>
          <span className="text-[#EA4335]">9:16 + 16:9</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full flex-col justify-between bg-[#0B0E14] p-5 sm:p-6">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2 font-mono text-[11px] text-[#FBBC05]">
          <Cloud className="h-3.5 w-3.5" />
          <span>cloud-edge / deployment</span>
        </div>
        <span className="rounded bg-[#FBBC05]/20 px-2 py-0.5 font-mono text-[10px] text-[#FBBC05]">
          ILLUST. UI
        </span>
      </div>
      <div className="my-4 grid grid-cols-2 gap-3">
        {[
          { icon: <Cloud className="h-4 w-4 text-[#FBBC05]" />, title: "Edge CDN", meta: "Zero-Downtime" },
          { icon: <Cpu className="h-4 w-4 text-[#4285F4]" />, title: "Containers", meta: "Reproducible" },
          { icon: <Sparkles className="h-4 w-4 text-[#34A853]" />, title: "CI Gates", meta: "Automated QA" },
          { icon: <Terminal className="h-4 w-4 text-[#EA4335]" />, title: "Security", meta: "Headers + RLS" },
        ].map((item) => (
          <div
            key={item.title}
            style={{
              ["--cut" as string]: "10px",
              clipPath: designTokens.shapes.diagonalCut,
            }}
            className="border border-white/10 bg-[#171C25] p-3"
          >
            {item.icon}
            <p className="mt-2 font-display text-xs font-bold text-white">{item.title}</p>
            <p className="text-[10px] text-[#A1A1AA]">{item.meta}</p>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between font-mono text-[11px] text-[#A1A1AA]">
        <span>Modern Digital Scale</span>
        <span className="text-[#FBBC05]">Production Ready</span>
      </div>
    </div>
  );
}

export function HorizontalStorySection() {
  const sectionRef = React.useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [activeMobileIdx, setActiveMobileIdx] = React.useState(0);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  const translateX = useTransform(scrollYProgress, [0, 1], ["0%", "-75%"]);

  return (
    <section data-nav-theme="dark" className="relative bg-transparent text-white">
      {/* Desktop Sticky Scroll-Driven Horizontal Track (no scroll-jacking) */}
      {!reduceMotion && (
        <div ref={sectionRef} className="relative hidden h-[280vh] lg:block">
          <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden pt-20 pb-8">
            <div className="mx-auto mb-6 flex w-full max-w-7xl items-end justify-between px-8">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#4285F4]">
                  Studio Story
                </span>
                <h2 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-white xl:text-5xl">
                  One Studio. Endless Possibilities.
                </h2>
                <p className="mt-1.5 text-sm font-medium text-[#A1A1AA]">
                  Engineering. Intelligence. Creativity. Innovation.
                </p>
              </div>
              {/* Progress Indicator */}
              <div className="w-56 space-y-2 text-right">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                  Scroll to advance story
                </span>
                <div className="h-1 w-full overflow-hidden bg-white/10">
                  <motion.div
                    style={{
                      scaleX: scrollYProgress,
                      transformOrigin: "left center",
                      background:
                        "linear-gradient(90deg, #4285F4 0%, #34A853 34%, #EA4335 68%, #FBBC05 100%)",
                    }}
                    className="h-full w-full"
                  />
                </div>
              </div>
            </div>

            <div className="mx-auto w-full max-w-7xl overflow-hidden px-8">
              <motion.div style={{ x: translateX }} className="flex w-[400%]">
                {STORY_PANELS.map((panel) => (
                  <div key={panel.number} className="w-1/4 pr-8">
                    <div
                      style={{
                        ["--panel-cut" as string]: "32px",
                        background: `linear-gradient(135deg, ${panel.color}AA, rgba(255,255,255,0.12))`,
                      }}
                      className="clip-diagonal-cut p-[1.5px]"
                    >
                      <div className="clip-diagonal-inner grid min-h-[420px] grid-cols-12 items-center gap-8 bg-[#11151D]/86 p-10 backdrop-blur-md">
                        <div className="col-span-6 space-y-5">
                          <div className="flex items-center gap-3">
                            <span
                              className="font-display text-5xl font-extrabold leading-none"
                              style={{ color: panel.color }}
                            >
                              {panel.number}
                            </span>
                            <div>
                              <p className="font-display text-xl font-bold text-white">
                                {panel.title}
                              </p>
                              <p className="font-mono text-xs text-[#A1A1AA]">{panel.pillar}</p>
                            </div>
                          </div>
                          <h3 className="font-display text-2xl font-bold leading-snug text-white xl:text-3xl">
                            {panel.headline}
                          </h3>
                          <p className="text-sm leading-relaxed text-[#A1A1AA] xl:text-base">
                            {panel.description}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {panel.highlights.map((tag) => (
                              <span
                                key={tag}
                                className="border border-white/15 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/85"
                                style={{
                                  ["--cut" as string]: "7px",
                                  clipPath: designTokens.shapes.diagonalCut,
                                }}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                          <div className="pt-2">
                            <TriwiilowButton
                              variant="secondary"
                              size="md"
                              href={panel.ctaHref}
                              arrow="diagonal"
                            >
                              {panel.ctaLabel}
                            </TriwiilowButton>
                          </div>
                        </div>

                        <div className="col-span-6 h-[320px]">
                          <div
                            style={{
                              ["--cut" as string]: "24px",
                              clipPath: designTokens.shapes.diagonalCut,
                              border: `1px solid ${panel.color}55`,
                            }}
                            className="h-full w-full overflow-hidden"
                          >
                            <ResponsiveVideo
                              ariaLabel={`${panel.title} showcase demonstration`}
                              slotTag={panel.slotTag}
                              fallbackVisual={<StoryPanelVisual panel={panel} />}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </motion.div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile, Touch & Reduced-Motion Synchronized Horizontal Story Carousel */}
      <div className={cn("py-6 sm:py-10", !reduceMotion && "lg:hidden")}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#4285F4]">
              Studio Story
            </span>
            <h2
              style={{ fontSize: "clamp(1.6rem, 4vw, 2.5rem)", lineHeight: 1.08 }}
              className="mt-1.5 font-display font-extrabold tracking-tight text-white"
            >
              One Studio. Endless Possibilities.
            </h2>
            <p className="mt-1 text-xs text-[#A1A1AA] sm:text-sm">
              Engineering. Intelligence. Creativity. Innovation.
            </p>
          </div>

          <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {STORY_PANELS.map((panel, idx) => (
              <button
                key={panel.number}
                type="button"
                onClick={() => setActiveMobileIdx(idx)}
                style={{
                  ["--cut" as string]: "8px",
                  clipPath: designTokens.shapes.diagonalCut,
                  borderColor: activeMobileIdx === idx ? panel.color : "rgba(255,255,255,0.14)",
                }}
                className={cn(
                  "shrink-0 cursor-pointer border px-3 py-1.5 text-xs font-bold transition-colors",
                  activeMobileIdx === idx
                    ? "bg-[#171C25] text-white"
                    : "bg-[#11151D] text-[#A1A1AA]"
                )}
              >
                <span style={{ color: panel.color }} className="mr-1 font-mono">
                  {panel.number}
                </span>
                {panel.title}
              </button>
            ))}
          </div>

          <div className="mt-4">
            <MobileSwipeCarousel
              ariaLabel="One Studio interactive panels"
              activeIndex={activeMobileIdx}
              onActiveChange={setActiveMobileIdx}
              slideClassName="w-[88%] sm:w-[76%]"
              slideColors={STORY_PANELS.map((p) => p.color)}
            >
              {STORY_PANELS.map((panel) => (
                <div
                  key={panel.number}
                  style={{
                    ["--panel-cut" as string]: "18px",
                    background: `linear-gradient(135deg, ${panel.color}AA, rgba(255,255,255,0.12))`,
                  }}
                  className="clip-diagonal-cut h-full p-[1.25px]"
                >
                  <div className="clip-diagonal-inner flex h-full flex-col justify-between gap-4 bg-[#11151D]/90 p-4 backdrop-blur-md sm:p-6">
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="font-display text-2xl font-extrabold"
                          style={{ color: panel.color }}
                        >
                          {panel.number}
                        </span>
                        <div>
                          <h3 className="font-display text-lg font-bold text-white">
                            {panel.title}
                          </h3>
                          <p className="font-mono text-[10px] text-[#A1A1AA]">{panel.pillar}</p>
                        </div>
                      </div>
                      <p className="text-sm font-bold leading-snug text-white">
                        {panel.headline}
                      </p>
                      <p className="text-xs leading-relaxed text-[#A1A1AA]">
                        {panel.description}
                      </p>
                    </div>

                    <div className="h-36 overflow-hidden border border-white/10 sm:h-44">
                      <ResponsiveVideo
                        ariaLabel={`${panel.title} showcase demonstration`}
                        slotTag={panel.slotTag}
                        fallbackVisual={<StoryPanelVisual panel={panel} />}
                      />
                    </div>

                    <div>
                      <TriwiilowButton
                        variant="secondary"
                        size="sm"
                        href={panel.ctaHref}
                        arrow="diagonal"
                      >
                        {panel.ctaLabel}
                      </TriwiilowButton>
                    </div>
                  </div>
                </div>
              ))}
            </MobileSwipeCarousel>
          </div>
        </div>
      </div>
    </section>
  );
}
