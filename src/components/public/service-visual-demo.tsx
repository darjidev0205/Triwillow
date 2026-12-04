"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Globe,
  Bot,
  Film,
  Share2,
  Cpu,
  Cloud,
  CheckCircle2,
  Terminal,
} from "lucide-react";
import { designTokens } from "@/config/design-tokens";
import { ResponsiveVideo } from "@/components/ui/responsive-video";

export function ServiceVisualDemo({
  slug,
  title,
  accentColor,
}: {
  slug: string;
  title: string;
  accentColor: string;
}) {
  const reduceMotion = useReducedMotion();

  const renderCanvas = () => {
    // 1. AI Agents & Automation Workflows
    if (slug.includes("ai") || slug.includes("automation")) {
      return (
        <div className="flex h-full flex-col justify-between bg-[#0B0E14] p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold text-[#34A853]">
              <Bot className="h-4 w-4" /> AI Workflow Node Map
            </span>
            <span className="border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-[#A1A1AA]">
              CONCEPT DEMO
            </span>
          </div>

          <div className="my-auto grid grid-cols-3 gap-3 py-6">
            {["Trigger Event", "RAG Grounding", "API Dispatch"].map((node, i) => (
              <motion.div
                key={node}
                animate={
                  reduceMotion ? undefined : { y: [0, i % 2 === 0 ? -5 : 5, 0] }
                }
                transition={{ duration: 3.2, repeat: Infinity, delay: i * 0.3 }}
                className="clip-hexagon flex flex-col items-center justify-center bg-[#171C25] p-4 text-center"
              >
                <span className="font-mono text-[10px] font-bold" style={{ color: accentColor }}>
                  0{i + 1}
                </span>
                <span className="mt-1 text-xs font-bold text-white">{node}</span>
              </motion.div>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[11px] text-[#A1A1AA]">
            <span>Guardrails & Human Handoff</span>
            <span className="text-[#34A853]">● Verified Schema</span>
          </div>
        </div>
      );
    }

    // 2. UGC & Video Production / Motion Graphics
    if (slug.includes("ugc") || slug.includes("video")) {
      return (
        <div className="flex h-full flex-col justify-between bg-[#0B0E14] p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold text-[#EA4335]">
              <Film className="h-4 w-4" /> Vertical Cut & Motion Timeline
            </span>
            <span className="border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-[#A1A1AA]">
              CONCEPT DEMO
            </span>
          </div>

          <div className="my-4 grid grid-cols-12 items-center gap-4">
            <div className="col-span-5 flex h-40 items-center justify-center border border-[#EA4335]/40 bg-[#171C25]">
              <div className="text-center">
                <Film className="mx-auto h-7 w-7 text-[#EA4335]" />
                <p className="mt-2 font-mono text-[10px] text-white/80">9:16 REEL FRAME</p>
              </div>
            </div>
            <div className="col-span-7 space-y-3">
              {["00:00 Hook Frame", "00:04 UI Motion Overlay", "00:12 CTA Packshot"].map(
                (track, idx) => (
                  <div key={track} className="space-y-1">
                    <span className="font-mono text-[10px] text-[#A1A1AA]">{track}</span>
                    <div className="h-2.5 w-full bg-[#171C25]">
                      <motion.div
                        animate={
                          reduceMotion
                            ? { width: `${65 + idx * 10}%` }
                            : { width: ["30%", "92%", "58%"] }
                        }
                        transition={{ duration: 4, repeat: Infinity, delay: idx * 0.45 }}
                        style={{ backgroundColor: accentColor }}
                        className="h-full"
                      />
                    </div>
                  </div>
                )
              )}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[11px] text-[#A1A1AA]">
            <span>Multi-Hook Exports + Captions</span>
            <span className="text-[#EA4335]">1080p / 4K Ready</span>
          </div>
        </div>
      );
    }

    // 3. Social Media & Digital Marketing
    if (slug.includes("social") || slug.includes("marketing")) {
      return (
        <div className="flex h-full flex-col justify-between bg-[#0B0E14] p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold text-[#FBBC05]">
              <Share2 className="h-4 w-4" /> Editorial Calendar & Funnel Sync
            </span>
            <span className="border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-[#A1A1AA]">
              CONCEPT DEMO
            </span>
          </div>

          <div className="my-4 grid grid-cols-3 gap-2.5">
            {["Hook Scripts", "Brand Reels", "Conversion UX", "Search Intent", "Attribution", "Monthly Cadence"].map(
              (card, idx) => (
                <div
                  key={card}
                  style={{
                    ["--cut" as string]: "8px",
                    clipPath: designTokens.shapes.diagonalCut,
                  }}
                  className="border border-white/10 bg-[#171C25] p-3"
                >
                  <span
                    className="font-mono text-[10px] font-bold"
                    style={{ color: idx % 2 === 0 ? accentColor : "#34A853" }}
                  >
                    0{idx + 1}
                  </span>
                  <p className="mt-1 text-xs font-semibold text-white">{card}</p>
                </div>
              )
            )}
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[11px] text-[#A1A1AA]">
            <span>{title}</span>
            <span className="text-[#FBBC05]">Campaign Pipeline</span>
          </div>
        </div>
      );
    }

    // 4. Cloud, DevOps & Custom IT
    if (slug.includes("cloud") || slug.includes("it-solutions")) {
      return (
        <div className="flex h-full flex-col justify-between bg-[#0B0E14] p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold text-[#4285F4]">
              <Cloud className="h-4 w-4" /> Cloud Infrastructure & CI Topology
            </span>
            <span className="border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-[#A1A1AA]">
              CONCEPT DEMO
            </span>
          </div>

          <div className="my-4 space-y-2.5">
            {[
              "Edge DNS + SSL Protection (Cloudflare)",
              "Automated Staging & Production CI Gates",
              "Encrypted Database Backups & Telemetry",
            ].map((row) => (
              <div
                key={row}
                className="flex items-center justify-between border border-white/10 bg-[#171C25] px-4 py-3 text-xs text-white"
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#34A853]" />
                  {row}
                </span>
                <span className="font-mono text-[10px] text-[#4285F4]">ACTIVE</span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[11px] text-[#A1A1AA]">
            <span>Zero-Downtime Releases</span>
            <span className="text-[#4285F4]">Cloud Ready</span>
          </div>
        </div>
      );
    }

    // 5. Default: Website, Web Apps, Software, UI/UX, E-Commerce
    return (
      <div className="flex h-full flex-col justify-between bg-[#0B0E14] p-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <span
            className="inline-flex items-center gap-2 font-mono text-xs font-bold"
            style={{ color: accentColor }}
          >
            {slug.includes("software") ? <Cpu className="h-4 w-4" /> : <Globe className="h-4 w-4" />}
            Responsive Architecture Preview
          </span>
          <span className="border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-[#A1A1AA]">
            CONCEPT DEMO
          </span>
        </div>

        <div className="my-4 grid grid-cols-12 gap-3">
          <div className="col-span-8 space-y-2 border border-white/10 bg-[#171C25] p-4">
            <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#A1A1AA]">
              <Terminal className="h-3.5 w-3.5 text-[#4285F4]" />
              <span>{slug}.triwiilow.dev</span>
            </div>
            <div className="h-2.5 w-3/4 bg-white/15" />
            <div className="h-2 w-1/2 bg-white/10" />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="h-14 border border-white/10 bg-[#0B0E14]" />
              <div className="h-14 border border-white/10 bg-[#0B0E14]" />
            </div>
          </div>
          <div className="col-span-4 flex flex-col justify-between border border-white/10 bg-[#171C25] p-3">
            <span className="font-mono text-[9px] text-[#A1A1AA]">MOBILE VIEW</span>
            <div className="my-2 space-y-1.5">
              <div className="h-2 w-full bg-white/15" />
              <div className="h-2 w-4/5 bg-white/10" />
              <div style={{ backgroundColor: accentColor }} className="h-5 w-full opacity-80" />
            </div>
            <span className="font-mono text-[9px] text-[#34A853]">375px OK</span>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[11px] text-[#A1A1AA]">
          <span>{title}</span>
          <span style={{ color: accentColor }}>Illustrative Product UI</span>
        </div>
      </div>
    );
  };

  return (
    <div
      style={{
        ["--cut" as string]: "24px",
        clipPath: designTokens.shapes.diagonalCut,
        border: `1px solid ${accentColor}55`,
      }}
      className="h-[310px] w-full overflow-hidden bg-[#11151D]"
    >
      <ResponsiveVideo
        ariaLabel={`${title} illustrative product demonstration`}
        slotTag={`service-demo-${slug}`}
        fallbackVisual={renderCanvas()}
      />
    </div>
  );
}
