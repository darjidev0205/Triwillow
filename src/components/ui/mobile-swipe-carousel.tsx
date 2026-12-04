"use client";

import * as React from "react";
import { useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { designTokens } from "@/config/design-tokens";

export interface MobileSwipeCarouselProps {
  children: React.ReactNode[];
  /** Controlled active index */
  activeIndex?: number;
  /** Callback when active slide changes via swipe, keyboard, or controls */
  onActiveChange?: (index: number) => void;
  /** Accessible label describing the horizontal carousel */
  ariaLabel: string;
  /** Slide width class e.g. "w-[76%] sm:w-[62%]" or "w-[86%]" */
  slideClassName?: string;
  /** Snap alignment per slide */
  snapAlign?: "start" | "center";
  /** Accent color for active progress bar highlight */
  accentColor?: string;
  /** Optional array of accent colors per slide */
  slideColors?: string[];
  /** Show compact Prev/Next + 01 / 0N counter bar */
  showControls?: boolean;
  /** Show subtle horizontal progress bar pills */
  showProgress?: boolean;
  className?: string;
  trackClassName?: string;
}

/**
 * Native CSS scroll-snap horizontal carousel built for mobile-first touch UX:
 * - Zero JS drag hijacking or layout shifts
 * - Preserves vertical page scrolling cleanly
 * - Bidirectional sync between swipe position and programmatic/tab controls
 */
export function MobileSwipeCarousel({
  children,
  activeIndex,
  onActiveChange,
  ariaLabel,
  slideClassName = "w-[82%]",
  snapAlign = "start",
  accentColor = "#4285F4",
  slideColors,
  showControls = true,
  showProgress = true,
  className,
  trackClassName,
}: MobileSwipeCarouselProps) {
  const reduceMotion = useReducedMotion();
  const trackRef = React.useRef<HTMLDivElement>(null);
  const slideRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const isProgrammaticScroll = React.useRef(false);
  const [internalIndex, setInternalIndex] = React.useState(0);

  const count = React.Children.count(children);
  const currentIdx = activeIndex !== undefined ? activeIndex : internalIndex;

  const updateIndex = React.useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(count - 1, next));
      if (activeIndex === undefined) {
        setInternalIndex(clamped);
      }
      onActiveChange?.(clamped);
    },
    [activeIndex, count, onActiveChange]
  );

  const scrollToSlide = React.useCallback(
    (index: number) => {
      const track = trackRef.current;
      const slide = slideRefs.current[index];
      if (!track || !slide) return;

      isProgrammaticScroll.current = true;
      const targetLeft =
        snapAlign === "center"
          ? slide.offsetLeft - (track.clientWidth - slide.clientWidth) / 2
          : slide.offsetLeft;

      track.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: reduceMotion ? "auto" : "smooth",
      });

      window.setTimeout(() => {
        isProgrammaticScroll.current = false;
      }, 380);
    },
    [reduceMotion, snapAlign]
  );

  // Sync scroll position when controlled activeIndex changes externally (e.g., tab click)
  React.useEffect(() => {
    if (activeIndex !== undefined) {
      scrollToSlide(activeIndex);
    }
  }, [activeIndex, scrollToSlide]);

  // Sync active indicator when user swipes horizontally
  const handleScroll = React.useCallback(() => {
    if (isProgrammaticScroll.current) return;
    const track = trackRef.current;
    if (!track) return;

    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    const trackLeft = track.scrollLeft;

    let closestIdx = 0;
    let closestDist = Infinity;

    slideRefs.current.forEach((slide, idx) => {
      if (!slide) return;
      const refPoint =
        snapAlign === "center" ? slide.offsetLeft + slide.clientWidth / 2 : slide.offsetLeft;
      const comparePoint = snapAlign === "center" ? trackCenter : trackLeft + 24;
      const dist = Math.abs(refPoint - comparePoint);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });

    if (closestIdx !== currentIdx) {
      updateIndex(closestIdx);
    }
  }, [currentIdx, snapAlign, updateIndex]);

  const activeHighlight = slideColors?.[currentIdx] ?? accentColor;

  return (
    <div
      className={cn("min-w-0 w-full", className)}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
    >
      <div
        ref={trackRef}
        onScroll={handleScroll}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            const next = Math.min(count - 1, currentIdx + 1);
            updateIndex(next);
            scrollToSlide(next);
          } else if (e.key === "ArrowLeft") {
            const prev = Math.max(0, currentIdx - 1);
            updateIndex(prev);
            scrollToSlide(prev);
          }
        }}
        style={{ overscrollBehaviorX: "contain", WebkitOverflowScrolling: "touch" }}
        className={cn(
          "flex w-full snap-x snap-mandatory gap-3 overflow-x-auto pb-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          trackClassName
        )}
      >
        {React.Children.map(children, (child, idx) => (
          <div
            key={idx}
            ref={(el) => {
              slideRefs.current[idx] = el;
            }}
            className={cn(
              "shrink-0 min-w-0",
              snapAlign === "center" ? "snap-center" : "snap-start",
              slideClassName
            )}
          >
            {child}
          </div>
        ))}
      </div>

      {(showProgress || showControls) && count > 1 && (
        <div className="mt-3 flex items-center justify-between gap-3">
          {showProgress ? (
            <div className="flex flex-1 items-center gap-1.5">
              {Array.from({ length: count }).map((_, idx) => {
                const isSelected = idx === currentIdx;
                const color = slideColors?.[idx] ?? activeHighlight;
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Go to item ${idx + 1} of ${count}`}
                    aria-current={isSelected ? "true" : undefined}
                    onClick={() => {
                      updateIndex(idx);
                      scrollToSlide(idx);
                    }}
                    className="h-1.5 flex-1 max-w-10 cursor-pointer transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]"
                    style={{
                      backgroundColor: isSelected ? color : "rgba(128,128,128,0.28)",
                    }}
                  />
                );
              })}
            </div>
          ) : (
            <div />
          )}

          {showControls && (
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono text-[11px] font-bold opacity-70">
                0{currentIdx + 1} / 0{count}
              </span>
              <button
                type="button"
                aria-label="Previous slide"
                disabled={currentIdx === 0}
                onClick={() => {
                  const prev = Math.max(0, currentIdx - 1);
                  updateIndex(prev);
                  scrollToSlide(prev);
                }}
                style={{
                  ["--cut" as string]: "6px",
                  clipPath: designTokens.shapes.diagonalCut,
                }}
                className="flex h-8 w-8 cursor-pointer items-center justify-center border border-current/15 bg-current/5 disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next slide"
                disabled={currentIdx === count - 1}
                onClick={() => {
                  const next = Math.min(count - 1, currentIdx + 1);
                  updateIndex(next);
                  scrollToSlide(next);
                }}
                style={{
                  ["--cut" as string]: "6px",
                  clipPath: designTokens.shapes.diagonalCut,
                }}
                className="flex h-8 w-8 cursor-pointer items-center justify-center border border-current/15 bg-current/5 disabled:opacity-35"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
