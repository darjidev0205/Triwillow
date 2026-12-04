"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type TriwiilowButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "glass"
  | "compact"
  | "icon";
export type TriwiilowButtonSize = "compact" | "sm" | "md" | "lg" | "icon";

export interface TriwiilowButtonProps {
  children: React.ReactNode;
  variant?: TriwiilowButtonVariant;
  size?: TriwiilowButtonSize;
  /** Surface context behind secondary/glass buttons for adaptive contrast */
  tone?: "dark" | "light";
  href?: string;
  external?: boolean;
  arrow?: "right" | "diagonal" | "none";
  magnetic?: boolean;
  fullWidth?: boolean;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  onClick?: React.MouseEventHandler<HTMLElement>;
  className?: string;
  ariaLabel?: string;
}

const SIZE_STYLES: Record<TriwiilowButtonSize, { wrapper: string; cut: string; text: string }> = {
  compact: {
    wrapper: "h-10 sm:h-11 px-4 sm:px-5",
    cut: "11px",
    text: "text-xs sm:text-sm",
  },
  sm: {
    wrapper: "h-10 sm:h-11 px-4",
    cut: "11px",
    text: "text-xs sm:text-sm",
  },
  md: {
    wrapper: "h-[48px] sm:h-[52px] px-5 sm:px-6",
    cut: "13px",
    text: "text-sm",
  },
  lg: {
    wrapper: "h-[50px] sm:h-[56px] px-6 sm:px-7",
    cut: "15px",
    text: "text-sm sm:text-base",
  },
  icon: {
    wrapper: "h-11 w-11 px-0",
    cut: "10px",
    text: "text-sm",
  },
};

export function TriwiilowButton({
  children,
  variant = "primary",
  size = variant === "compact" ? "compact" : variant === "icon" ? "icon" : "lg",
  tone = "dark",
  href,
  external = false,
  arrow = "none",
  magnetic = variant === "primary" || variant === "compact",
  fullWidth = false,
  type = "button",
  disabled = false,
  onClick,
  className,
  ariaLabel,
}: TriwiilowButtonProps) {
  const reduceMotion = useReducedMotion();
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = React.useState(false);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 320, damping: 24 });
  const springY = useSpring(y, { stiffness: 320, damping: 24 });

  const resolvedSize = SIZE_STYLES[size];
  const isPrimary = variant === "primary" || variant === "compact";
  const isGlass = variant === "secondary" || variant === "glass" || variant === "icon";
  const isOutline = variant === "outline";
  const isLightGlass = isGlass && tone === "light";

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduceMotion || !magnetic || disabled || !wrapperRef.current) return;
    if (typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const relX = e.clientX - (rect.left + rect.width / 2);
    const relY = e.clientY - (rect.top + rect.height / 2);
    x.set(relX * 0.12);
    y.set(relY * 0.14);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    x.set(0);
    y.set(0);
  };

  const outerBorderGradient = isPrimary
    ? hovered
      ? "bg-gradient-to-br from-white/55 via-[#ff8b80]/65 to-white/35"
      : "bg-gradient-to-br from-white/40 via-[#EA4335] to-white/20"
    : isLightGlass
      ? hovered
        ? "bg-gradient-to-br from-[#4285F4]/90 via-[#111111]/25 to-[#4285F4]/80"
        : "bg-gradient-to-br from-[#111111]/20 via-[#111111]/10 to-[#111111]/20"
      : isGlass
        ? hovered
          ? "bg-gradient-to-br from-[#4285F4]/90 via-white/45 to-[#4285F4]/80"
          : "bg-gradient-to-br from-white/35 via-white/15 to-white/25"
        : hovered
          ? "bg-gradient-to-br from-[#111111] via-[#4285F4] to-[#111111]"
          : "bg-gradient-to-br from-[#D1D5DB] via-[#E5E7EB] to-[#D1D5DB]";

  const innerSurfaceClass = isPrimary
    ? "bg-[#EA4335] text-white"
    : isLightGlass
      ? "triwiilow-glass-surface-light text-[#111111]"
      : isGlass
        ? "triwiilow-glass-surface text-white"
        : "bg-white text-[#111111] hover:bg-[#F8F9FA]";

  const dropShadowStyle: React.CSSProperties = isPrimary
    ? {
        filter: hovered
          ? "drop-shadow(0 12px 24px rgba(234, 67, 53, 0.36))"
          : "drop-shadow(0 6px 14px rgba(234, 67, 53, 0.22))",
      }
    : isGlass && !isLightGlass
      ? {
          filter: hovered
            ? "drop-shadow(0 10px 22px rgba(66, 133, 244, 0.26))"
            : "drop-shadow(0 6px 16px rgba(0, 0, 0, 0.32))",
        }
      : {
          filter: hovered
            ? "drop-shadow(0 8px 18px rgba(66, 133, 244, 0.16))"
            : "drop-shadow(0 2px 6px rgba(17, 24, 39, 0.06))",
        };

  const innerContent = (
    <span
      style={{ ["--cut" as string]: resolvedSize.cut }}
      className={cn(
        "triwiilow-clip relative inline-flex w-full items-center justify-center p-[1.5px] transition-all duration-300",
        outerBorderGradient,
        !reduceMotion && hovered && "-translate-y-0.5",
        disabled && "pointer-events-none opacity-50"
      )}
    >
      <span
        className={cn(
          "triwiilow-clip-inner relative inline-flex w-full items-center justify-center gap-2 overflow-hidden font-display font-bold tracking-tight transition-colors duration-300",
          resolvedSize.wrapper,
          resolvedSize.text,
          innerSurfaceClass
        )}
      >
        {/* Subtle top glossy reflection */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 h-1/2",
            isPrimary
              ? "bg-gradient-to-b from-white/25 to-transparent"
              : isLightGlass || isOutline
                ? "bg-gradient-to-b from-white/60 to-transparent"
                : "bg-gradient-to-b from-white/15 to-transparent"
          )}
        />

        {/* Diagonal light sweep across surface on hover */}
        {!reduceMotion && (
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={hovered ? { x: ["-140%", "180%"] } : { x: "-140%" }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12",
              isOutline || isLightGlass
                ? "bg-gradient-to-r from-transparent via-[#4285F4]/20 to-transparent"
                : "bg-gradient-to-r from-transparent via-white/25 to-transparent"
            )}
          />
        )}

        {/* Secondary / Glass subtle blue edge sheen */}
        {isGlass && (
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 transition-opacity duration-300",
              hovered ? "opacity-100" : "opacity-0"
            )}
            style={{
              background:
                "radial-gradient(circle at 85% 15%, rgba(66,133,244,0.22), transparent 55%)",
            }}
          />
        )}

        <span className="relative z-10 inline-flex items-center gap-2 whitespace-nowrap">
          {children}
          {arrow === "right" && (
            <motion.span
              aria-hidden="true"
              animate={reduceMotion ? undefined : hovered ? { x: 4 } : { x: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="inline-flex"
            >
              <ArrowRight className="h-4 w-4" />
            </motion.span>
          )}
          {arrow === "diagonal" && (
            <motion.span
              aria-hidden="true"
              animate={
                reduceMotion ? undefined : hovered ? { x: 2.5, y: -2.5 } : { x: 0, y: 0 }
              }
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="inline-flex"
            >
              <ArrowUpRight className="h-4 w-4" />
            </motion.span>
          )}
        </span>
      </span>
    </span>
  );

  const interactiveClass = cn(
    "group inline-flex select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4] focus-visible:ring-offset-2",
    fullWidth ? "w-full" : "w-auto",
    className
  );

  return (
    <motion.div
      ref={wrapperRef}
      style={{
        ...(reduceMotion || !magnetic ? {} : { x: springX, y: springY }),
        ...dropShadowStyle,
      }}
      whileTap={reduceMotion || disabled ? undefined : { scale: 0.975 }}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn(
        "inline-flex transition-[filter] duration-300",
        fullWidth && "w-full"
      )}
    >
      {href ? (
        external ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClick}
            aria-label={ariaLabel}
            className={interactiveClass}
          >
            {innerContent}
          </a>
        ) : (
          <Link
            href={href}
            onClick={onClick}
            aria-label={ariaLabel}
            className={interactiveClass}
          >
            {innerContent}
          </Link>
        )
      ) : (
        <button
          type={type}
          disabled={disabled}
          onClick={onClick}
          aria-label={ariaLabel}
          className={cn(interactiveClass, "cursor-pointer")}
        >
          {innerContent}
        </button>
      )}
    </motion.div>
  );
}
