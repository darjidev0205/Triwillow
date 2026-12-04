"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { designTokens, type ShapeVariant } from "@/config/design-tokens";
import { cn } from "@/lib/utils";

export const GeometricButton = TriwiilowButton;

interface GeometricCardProps {
  children: React.ReactNode;
  accentColor?: string;
  surface?: "dark" | "light" | "elevated";
  cut?: number;
  className?: string;
  innerClassName?: string;
  interactive?: boolean;
}

/**
 * Dual-layer clipped container so the polygon perimeter border wraps
 * around all diagonal cuts cleanly without disappearing on corner clips.
 */
export function GeometricCard({
  children,
  accentColor = designTokens.colors.brand.blue,
  surface = "dark",
  cut = 22,
  className,
  innerClassName,
  interactive = true,
}: GeometricCardProps) {
  const [hovered, setHovered] = React.useState(false);

  const surfaceStyles =
    surface === "light"
      ? "bg-white text-[#111111]"
      : surface === "elevated"
        ? "bg-[#171C25] text-white"
        : "bg-[#11151D] text-white";

  const defaultBorder =
    surface === "light" ? "rgba(17, 17, 17, 0.14)" : "rgba(255, 255, 255, 0.14)";

  return (
    <div
      onMouseEnter={interactive ? () => setHovered(true) : undefined}
      onMouseLeave={interactive ? () => setHovered(false) : undefined}
      style={{
        ["--panel-cut" as string]: `${cut}px`,
        background: hovered
          ? `linear-gradient(135deg, ${accentColor}CC 0%, ${defaultBorder} 50%, ${accentColor}88 100%)`
          : `linear-gradient(135deg, ${defaultBorder} 0%, ${accentColor}38 50%, ${defaultBorder} 100%)`,
      }}
      className={cn(
        "clip-diagonal-cut relative p-[1.25px] transition-all duration-300",
        interactive && "hover:-translate-y-0.5",
        className
      )}
    >
      <div
        className={cn(
          "clip-diagonal-inner relative h-full w-full overflow-hidden",
          surfaceStyles,
          innerClassName
        )}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
        />
        {children}
      </div>
    </div>
  );
}

interface AngularPanelProps {
  children: React.ReactNode;
  accentColor?: string;
  cut?: number;
  className?: string;
}

export function AngularPanel({
  children,
  accentColor = designTokens.colors.brand.blue,
  cut = 26,
  className,
}: AngularPanelProps) {
  return (
    <GeometricCard
      accentColor={accentColor}
      surface="elevated"
      cut={cut}
      className={className}
    >
      {children}
    </GeometricCard>
  );
}

interface PolygonMediaProps {
  children: React.ReactNode;
  shape?: ShapeVariant;
  accentColor?: string;
  cut?: number;
  className?: string;
}

export function PolygonMedia({
  children,
  shape = "diagonalCut",
  accentColor = designTokens.colors.brand.blue,
  cut = 24,
  className,
}: PolygonMediaProps) {
  const clip = designTokens.shapes[shape];

  return (
    <div
      style={{
        ["--cut" as string]: `${cut}px`,
        clipPath: clip,
        background: `linear-gradient(135deg, ${accentColor}99 0%, rgba(255,255,255,0.16) 55%, ${accentColor}55 100%)`,
      }}
      className={cn("relative p-[1.5px]", className)}
    >
      <div
        style={{ clipPath: clip }}
        className="relative h-full w-full overflow-hidden bg-[#11151D]"
      >
        {children}
      </div>
    </div>
  );
}

interface HexagonFeatureProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  color?: string;
  dark?: boolean;
  className?: string;
}

/**
 * Places a clipped hexagonal visual anchor alongside clean, unclipped typography.
 */
export function HexagonFeature({
  icon,
  title,
  description,
  color = designTokens.colors.brand.green,
  dark = true,
  className,
}: HexagonFeatureProps) {
  return (
    <div className={cn("flex items-start gap-4", className)}>
      <div className="relative h-14 w-16 shrink-0">
        <div
          className="clip-hexagon flex h-full w-full items-center justify-center p-[1.5px]"
          style={{
            background: `linear-gradient(135deg, ${color}, rgba(255,255,255,0.28))`,
          }}
        >
          <div
            className={cn(
              "clip-hexagon flex h-full w-full items-center justify-center",
              dark ? "bg-[#171C25] text-white" : "bg-white text-[#111111]"
            )}
          >
            <span style={{ color }}>{icon}</span>
          </div>
        </div>
      </div>
      <div className="min-w-0 pt-0.5">
        <h3
          className={cn(
            "font-display text-base font-bold",
            dark ? "text-white" : "text-[#111111]"
          )}
        >
          {title}
        </h3>
        {description && (
          <p
            className={cn(
              "mt-1 text-sm leading-relaxed",
              dark ? "text-[#A1A1AA]" : "text-[#52525B]"
            )}
          >
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

interface TriangleVisualProps {
  children?: React.ReactNode;
  color?: string;
  size?: number;
  className?: string;
}

/**
 * Crisp SVG-stroked equilateral/angled triangle visual container (used for visual anchors, not body copy).
 */
export function TriangleVisual({
  children,
  color = designTokens.colors.brand.red,
  size = 180,
  className,
}: TriangleVisualProps) {
  return (
    <div
      style={{ width: size, height: Math.round(size * 0.9) }}
      className={cn("relative flex items-center justify-center", className)}
    >
      <svg
        viewBox="0 0 200 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`tri-fill-${color.replace("#", "")}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.06" />
          </linearGradient>
        </defs>
        <polygon
          points="100,10 190,168 10,168"
          fill={`url(#tri-fill-${color.replace("#", "")})`}
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="miter"
        />
        <polygon
          points="100,32 168,154 32,154"
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
      </svg>
      <div className="relative z-10 mt-6 flex items-center justify-center">
        {children}
      </div>
    </div>
  );
}

interface AnimatedShapeProps {
  shape: "triangle" | "hexagon" | "diamond" | "trapezoid";
  color: string;
  size?: number;
  className?: string;
  delay?: number;
}

export function AnimatedShape({
  shape,
  color,
  size = 56,
  className,
  delay = 0,
}: AnimatedShapeProps) {
  const reduceMotion = useReducedMotion();
  const clip =
    shape === "triangle"
      ? designTokens.shapes.triangle
      : shape === "hexagon"
        ? designTokens.shapes.hexagon
        : shape === "diamond"
          ? designTokens.shapes.diamond
          : designTokens.shapes.trapezoid;

  return (
    <motion.div
      aria-hidden="true"
      animate={
        reduceMotion
          ? undefined
          : {
              y: [0, -8, 0],
              rotate: [0, 4, -2, 0],
            }
      }
      transition={{
        duration: 7,
        delay,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      style={{
        width: size,
        height: size,
        clipPath: clip,
        backgroundColor: `${color}22`,
        border: `1px solid ${color}`,
      }}
      className={cn("pointer-events-none", className)}
    />
  );
}

interface GeometricSectionDividerProps {
  from?: "dark" | "secondaryDark" | "light";
  to?: "dark" | "secondaryDark" | "light";
  accentColor?: string;
  flip?: boolean;
}

const THEME_HEX = {
  dark: "#0B0E14",
  secondaryDark: "#11151D",
  light: "#F8F9FA",
};

/**
 * Angular diagonal-cut SVG section transition replacing flat borders.
 */
export function GeometricSectionDivider({
  from = "dark",
  to = "light",
  accentColor = designTokens.colors.brand.blue,
  flip = false,
}: GeometricSectionDividerProps) {
  const fromHex = THEME_HEX[from];
  const toHex = THEME_HEX[to];

  return (
    <div
      aria-hidden="true"
      style={{ backgroundColor: fromHex }}
      className="relative w-full overflow-hidden leading-none"
    >
      <svg
        viewBox="0 0 1440 56"
        preserveAspectRatio="none"
        className={cn("block h-9 w-full sm:h-12", flip && "-scale-x-100")}
      >
        <polygon points="0,56 1060,56 1120,12 1440,12 1440,56" fill={toHex} />
        <polygon points="0,38 1045,38 1120,8 1440,8 1440,14 1122,14 1048,44 0,44" fill={toHex} />
        <polyline
          points="0,38 1045,38 1120,8 1440,8"
          fill="none"
          stroke={accentColor}
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}
