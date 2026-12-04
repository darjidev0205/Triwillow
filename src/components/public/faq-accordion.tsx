"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Plus, Minus } from "lucide-react";
import { designTokens } from "@/config/design-tokens";
import { AnimatedShape } from "@/components/ui/geometric-primitives";
import { cn } from "@/lib/utils";

export interface FaqItem {
  id?: string;
  question: string;
  answer: string;
  category?: string;
}

const PILLAR_COLORS = ["#EA4335", "#4285F4", "#34A853", "#FBBC05"];

/**
 * Numbered geometric FAQ accordion (also serves the split-screen InteractiveFAQ layout).
 */
export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0);
  const reduceMotion = useReducedMotion();

  if (!items || items.length === 0) return null;

  return (
    <div className="divide-y divide-[#111111]/12 border-t border-b border-[#111111]/12">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        const accent = PILLAR_COLORS[idx % PILLAR_COLORS.length];

        return (
          <div key={item.id ?? item.question} className="py-3.5 sm:py-5">
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="group flex w-full cursor-pointer items-center justify-between gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]"
            >
              <div className="flex items-start gap-3 sm:gap-4">
                <span
                  className="mt-1 font-mono text-xs font-extrabold transition-colors"
                  style={{ color: isOpen ? accent : "#52525B" }}
                >
                  0{idx + 1}
                </span>
                <span className="font-display text-sm font-bold text-[#111111] transition-colors group-hover:text-[#4285F4] sm:text-base lg:text-lg">
                  {item.question}
                </span>
              </div>

              <span
                style={{
                  ["--cut" as string]: "6px",
                  clipPath: designTokens.shapes.diagonalCut,
                  backgroundColor: isOpen ? accent : "rgba(17,17,17,0.06)",
                }}
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center transition-colors duration-200",
                  isOpen ? "text-white" : "text-[#111111]"
                )}
              >
                {isOpen ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              </span>
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={reduceMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0.01 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <p className="mt-3 pl-8 pr-10 text-sm leading-relaxed text-[#52525B] sm:text-base">
                    {item.answer}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

export function InteractiveFAQ({ items }: { items: FaqItem[] }) {
  if (!items || items.length === 0) return null;

  return (
    <section className="relative bg-transparent px-3 sm:px-6 lg:px-8">
      <div
        data-nav-theme="light"
        style={{
          ["--panel-cut" as string]: "32px",
          background:
            "linear-gradient(135deg, rgba(234,67,53,0.45), rgba(255,255,255,0.55), rgba(66,133,244,0.35))",
        }}
        className="clip-diagonal-cut mx-auto max-w-[1380px] p-[1.25px]"
      >
        <div className="clip-diagonal-inner bg-[#F8F9FA]/92 px-4 py-7 text-[#111111] backdrop-blur-md sm:px-8 sm:py-12 lg:px-12 lg:py-20">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Left Side: Oversized Editorial Title + Geometric Shapes */}
          <div className="relative lg:sticky lg:top-28 lg:col-span-5">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#EA4335]">
              <span className="h-2 w-2 bg-[#EA4335]" /> Client Clarity
            </span>
            <h2
              style={{ fontSize: "clamp(1.65rem, 4vw, 3.25rem)", lineHeight: 1.06 }}
              className="mt-2 font-display font-extrabold tracking-tight text-[#111111]"
            >
              Questions, Answered Directly.
            </h2>
            <p className="mt-2.5 max-w-md text-xs leading-relaxed text-[#52525B] sm:text-sm lg:mt-4 lg:text-base">
              Everything business partners ask before scoping a custom website, AI automation
              pipeline, or creative production retainer.
            </p>

            <div className="relative mt-10 hidden h-36 items-center gap-6 lg:flex">
              <span
                aria-hidden="true"
                className="font-display text-8xl font-extrabold leading-none text-[#111111]/10 select-none"
              >
                ?
              </span>
              <div className="flex items-center gap-3">
                <AnimatedShape shape="triangle" color="#EA4335" size={44} delay={0} />
                <AnimatedShape shape="hexagon" color="#34A853" size={44} delay={0.6} />
                <AnimatedShape shape="diamond" color="#4285F4" size={44} delay={1.2} />
                <AnimatedShape shape="trapezoid" color="#FBBC05" size={44} delay={1.8} />
              </div>
            </div>
          </div>

          {/* Right Side: Minimal Numbered Editorial Accordion */}
          <div className="lg:col-span-7">
            <FaqAccordion items={items} />
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
