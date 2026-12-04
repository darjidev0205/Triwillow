"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  Code2,
  Share2,
  Video,
  Bot,
  Cloud,
  Cpu,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { brandConfig } from "@/config/brand";
import { designTokens } from "@/config/design-tokens";
import { cn } from "@/lib/utils";

interface FloatingServiceItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  color: string;
  layer: "back" | "front";
  tilt: number;
  icon: React.ReactNode;
  positionClass: string;
}

const FLOATING_SERVICES: FloatingServiceItem[] = [
  {
    id: "web",
    title: "Website Development",
    subtitle: "Next.js & High-Speed UX",
    href: "/services/website-development",
    color: "#4285F4",
    layer: "front",
    tilt: -2,
    icon: <Code2 className="h-4 w-4 text-white" />,
    positionClass: "top-[10%] left-[2%] lg:left-[4%]",
  },
  {
    id: "ugc",
    title: "UGC & Video Production",
    subtitle: "Short-Form & Motion Craft",
    href: "/services/ugc-content-creation",
    color: "#EA4335",
    layer: "back",
    tilt: 2,
    icon: <Video className="h-4 w-4 text-white" />,
    positionClass: "top-[38%] left-[-2%] lg:left-[0%]",
  },
  {
    id: "cloud",
    title: "Cloud & IT Solutions",
    subtitle: "DevOps, Edge & Security",
    href: "/services/cloud-computing-and-devops",
    color: "#FBBC05",
    layer: "front",
    tilt: -1.5,
    icon: <Cloud className="h-4 w-4 text-[#111111]" />,
    positionClass: "bottom-[12%] left-[6%] lg:left-[10%]",
  },
  {
    id: "social",
    title: "Social Media Management",
    subtitle: "Calendars & Brand Reach",
    href: "/services/social-media-management",
    color: "#EA4335",
    layer: "back",
    tilt: 2.5,
    icon: <Share2 className="h-4 w-4 text-white" />,
    positionClass: "top-[6%] right-[4%] lg:right-[3%]",
  },
  {
    id: "software",
    title: "Software Development",
    subtitle: "Custom SaaS & APIs",
    href: "/services/custom-software-development",
    color: "#4285F4",
    layer: "front",
    tilt: -2,
    icon: <Cpu className="h-4 w-4 text-white" />,
    positionClass: "bottom-[34%] right-[1%] lg:right-[2%]",
  },
  {
    id: "ai",
    title: "AI Automation",
    subtitle: "Agents & Smart Workflows",
    href: "/services/ai-agents-and-chatbots",
    color: "#34A853",
    layer: "front",
    tilt: 1.5,
    icon: <Bot className="h-4 w-4 text-white" />,
    positionClass: "bottom-[8%] right-[6%] lg:right-[8%]",
  },
];

export function FloatingServiceCarousel({
  activeId,
  onSelect,
  parallaxX,
  parallaxY,
}: {
  activeId: string;
  onSelect: (id: string) => void;
  parallaxX: ReturnType<typeof useSpring>;
  parallaxY: ReturnType<typeof useSpring>;
}) {
  const reduceMotion = useReducedMotion();
  const frontShiftX = useTransform(parallaxX, (v) => v * 1.35);
  const frontShiftY = useTransform(parallaxY, (v) => v * 1.35);
  const backShiftX = useTransform(parallaxX, (v) => v * 0.55);
  const backShiftY = useTransform(parallaxY, (v) => v * 0.55);

  return (
    <>
      {/* Desktop / Tablet Orbital Interface Layer around the clean human subject */}
      <div className="pointer-events-none absolute inset-0 hidden md:block">
        {FLOATING_SERVICES.map((item, idx) => {
          const isActive = activeId === item.id;
          const isFront = item.layer === "front";

          return (
            <motion.div
              key={item.id}
              style={{
                x: reduceMotion ? 0 : isFront ? frontShiftX : backShiftX,
                y: reduceMotion ? 0 : isFront ? frontShiftY : backShiftY,
              }}
              className={cn(
                "pointer-events-auto absolute",
                isFront ? "z-30" : "z-10 opacity-90",
                item.positionClass
              )}
            >
              <motion.div
                animate={
                  reduceMotion
                    ? undefined
                    : {
                        y: [0, isFront ? -9 : -5, 0],
                        x: [0, idx % 2 === 0 ? 5 : -5, 0],
                        rotate: [item.tilt, item.tilt * -0.5, item.tilt],
                      }
                }
                transition={{
                  duration: 6 + idx * 0.7,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <Link
                  href={item.href}
                  onMouseEnter={() => onSelect(item.id)}
                  onFocus={() => onSelect(item.id)}
                  style={{
                    ["--cut" as string]: "12px",
                    clipPath: designTokens.shapes.diagonalCut,
                    background: isActive
                      ? `linear-gradient(135deg, ${item.color}CC, rgba(255,255,255,0.4))`
                      : "linear-gradient(135deg, rgba(255,255,255,0.22), rgba(255,255,255,0.06))",
                  }}
                  className={cn(
                    "group block p-[1.25px] transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]",
                    isActive ? "scale-105" : isFront ? "scale-100" : "scale-[0.93]"
                  )}
                >
                  <div
                    style={{ clipPath: designTokens.shapes.diagonalCut }}
                    className={cn(
                      "flex items-center gap-3 px-3.5 py-2.5 backdrop-blur-xl transition-colors duration-300",
                      isActive ? "bg-[#171C25]/92" : "bg-[#0B0E14]/78 hover:bg-[#11151D]/90"
                    )}
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                      style={{ backgroundColor: item.color }}
                    >
                      {item.icon}
                    </span>
                    <div className="min-w-0 pr-1">
                      <p className="flex items-center gap-1 whitespace-nowrap text-xs font-bold text-white">
                        {item.title}
                        <ArrowUpRight className="h-3 w-3 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                      </p>
                      <p className="whitespace-nowrap text-[10px] text-[#A1A1AA]">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                </Link>
              </motion.div>
            </motion.div>
          );
        })}
      </div>

      {/* Mobile Swipe-Friendly Service Dock below the human face */}
      <div className="mt-4 flex gap-2.5 overflow-x-auto pb-2 md:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {FLOATING_SERVICES.map((item) => {
          const isActive = activeId === item.id;
          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={() => onSelect(item.id)}
              style={{
                ["--cut" as string]: "10px",
                clipPath: designTokens.shapes.diagonalCut,
              }}
              className={cn(
                "flex shrink-0 items-center gap-2.5 border border-white/15 px-3.5 py-2.5 backdrop-blur-md transition-colors",
                isActive ? "bg-[#171C25] text-white" : "bg-[#11151D]/85 text-white/85"
              )}
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded"
                style={{ backgroundColor: item.color }}
              >
                {item.icon}
              </span>
              <span className="whitespace-nowrap text-xs font-semibold">{item.title}</span>
            </Link>
          );
        })}
      </div>
    </>
  );
}

export function CinematicHero() {
  const reduceMotion = useReducedMotion();
  const stageRef = React.useRef<HTMLElement>(null);
  const [activeId, setActiveId] = React.useState<string>("web");

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 120, damping: 24 });
  const smoothY = useSpring(pointerY, { stiffness: 120, damping: 24 });
  const bgParallaxX = useTransform(smoothX, (v) => v * -0.45);
  const bgParallaxY = useTransform(smoothY, (v) => v * -0.45);

  React.useEffect(() => {
    if (reduceMotion) return;
    const timer = setInterval(() => {
      setActiveId((prev) => {
        const idx = FLOATING_SERVICES.findIndex((c) => c.id === prev);
        return FLOATING_SERVICES[(idx + 1) % FLOATING_SERVICES.length].id;
      });
    }, 3400);
    return () => clearInterval(timer);
  }, [reduceMotion]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reduceMotion || !stageRef.current) return;
    if (typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(nx * 20);
    pointerY.set(ny * 14);
  };

  const handleMouseLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <section
      ref={stageRef}
      data-nav-theme="dark"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative flex min-h-[76vh] items-center overflow-hidden bg-transparent text-white lg:min-h-[92vh]"
    >
      {/* Seamless Studio Photography Blended Directly Above Continuous background1.mp4 */}
      <motion.div
        style={reduceMotion ? undefined : { x: bgParallaxX, y: bgParallaxY }}
        className="pointer-events-none absolute inset-y-0 right-0 w-full lg:w-[74%]"
      >
        <div
          className="relative h-full w-full"
          style={{
            WebkitMaskImage:
              "radial-gradient(ellipse 76% 86% at 72% 48%, rgba(0,0,0,1) 34%, rgba(0,0,0,0.65) 62%, rgba(0,0,0,0) 94%)",
            maskImage:
              "radial-gradient(ellipse 76% 86% at 72% 48%, rgba(0,0,0,1) 34%, rgba(0,0,0,0.65) 62%, rgba(0,0,0,0) 94%)",
          }}
        >
          <Image
            src="/images/hero-founder-clean.jpg"
            alt="Triwiilow founder engineering digital products in a studio environment"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 75vw"
            className="object-cover object-[76%_16%] opacity-50 sm:object-[76%_20%] sm:opacity-75 lg:object-[78%_20%] lg:opacity-95"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, rgba(11,14,20,0.82) 0%, rgba(11,14,20,0.44) 44%, rgba(11,14,20,0.10) 100%)",
            }}
          />
        </div>
      </motion.div>

      {/* Architectural Geometric Grid Lines & Controlled Pillar Accent Glows */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden h-full w-full opacity-[0.14] md:block"
      >
        <line x1="0" y1="680" x2="620" y2="210" stroke="#4285F4" strokeWidth="1" />
        <line x1="780" y1="0" x2="1440" y2="540" stroke="#EA4335" strokeWidth="1" />
        <polygon points="1080,60 1160,180 1000,180" fill="none" stroke="#FBBC05" strokeWidth="1" />
      </svg>

      {/* Main Responsive Stage */}
      <div className="relative z-20 mx-auto grid w-full max-w-7xl items-center gap-6 px-4 pt-24 pb-8 sm:px-6 sm:pt-28 sm:pb-12 lg:grid-cols-12 lg:gap-6 lg:px-8 lg:pt-36 lg:pb-20">
        {/* Left: Editorial Typography & Signature CTAs */}
        <div className="min-w-0 lg:col-span-6">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex max-w-full flex-wrap items-center gap-2 border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold tracking-wide text-white/90 backdrop-blur-md sm:text-xs"
            style={{
              ["--cut" as string]: "8px",
              clipPath: designTokens.shapes.diagonalCut,
            }}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#FBBC05]" />
            <span>Technology</span>
            <span className="text-white/35">×</span>
            <span className="text-[#EA4335]">Creativity</span>
            <span className="text-white/35">×</span>
            <span className="text-[#34A853]">Innovation</span>
          </motion.div>

          <motion.h1
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            style={{ fontSize: "clamp(1.95rem, 4.5vw, 4.1rem)", lineHeight: 1.06 }}
            className="mt-4 font-display font-extrabold tracking-tight text-white sm:mt-6"
          >
            Building Digital Experiences.{" "}
            <span className="block pt-1">
              <span className="text-[#EA4335]">Powering</span>{" "}
              <span className="text-[#4285F4]">Digital</span>{" "}
              <span className="text-[#FBBC05]">Growth.</span>
            </span>
          </motion.h1>

          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16 }}
            className="mt-3.5 max-w-xl text-sm leading-relaxed text-[#A1A1AA] sm:mt-5 sm:text-lg"
          >
            {brandConfig.description}
          </motion.p>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24 }}
            className="mt-6 grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:gap-3.5"
          >
            <TriwiilowButton
              variant="primary"
              size="md"
              href="/services"
              arrow="right"
              magnetic
              className="w-full sm:w-auto"
              fullWidth
            >
              Explore Our Services
            </TriwiilowButton>
            <TriwiilowButton
              variant="secondary"
              size="md"
              href="/projects"
              arrow="diagonal"
              className="w-full sm:w-auto"
              fullWidth
            >
              View Our Work
            </TriwiilowButton>
          </motion.div>

          {/* Horizontal Swipeable Brand Pillars Strip on Mobile / 4-col Grid on Desktop */}
          <div className="mt-7 flex snap-x snap-mandatory gap-3 overflow-x-auto border-t border-white/10 pt-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mt-10 md:grid md:grid-cols-4 md:overflow-visible md:pt-6">
            {brandConfig.pillars.map((pillar) => (
              <div
                key={pillar.key}
                className="w-[62%] shrink-0 snap-start space-y-1 sm:w-[44%] md:w-auto"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0"
                    style={{
                      backgroundColor: pillar.color,
                      clipPath:
                        pillar.key === "creativity"
                          ? designTokens.shapes.triangle
                          : pillar.key === "growth"
                            ? designTokens.shapes.hexagon
                            : pillar.key === "innovation"
                              ? designTokens.shapes.diamond
                              : designTokens.shapes.diagonalCut,
                      ["--cut" as string]: "3px",
                    }}
                  />
                  <span className="text-xs font-bold tracking-wide text-white">
                    {pillar.label}
                  </span>
                </div>
                <p className="text-[11px] leading-snug text-[#A1A1AA]">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Orbital Floating Service Layer framing the clean founder background */}
        <div className="relative min-w-0 md:min-h-[470px] lg:col-span-6 lg:min-h-[540px]">
          <FloatingServiceCarousel
            activeId={activeId}
            onSelect={setActiveId}
            parallaxX={smoothX}
            parallaxY={smoothY}
          />
        </div>
      </div>
    </section>
  );
}

export const HeroFounderMotion = CinematicHero;
