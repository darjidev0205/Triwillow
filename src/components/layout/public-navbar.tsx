"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { publicNavItems } from "@/config/navigation";
import { brandConfig } from "@/config/brand";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { cn } from "@/lib/utils";

function TriwiilowGlassLogo({ isLightBackdrop }: { isLightBackdrop: boolean }) {
  return (
    <Link
      href="/"
      className="group inline-flex shrink-0 items-center gap-2.5 rounded-full py-1 pr-2 pl-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]"
    >
      <svg
        viewBox="0 0 48 48"
        width="29"
        height="29"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="transition-transform duration-300 group-hover:scale-105"
      >
        <path d="M2 16 Q6 3 18 3 H32 L22 16Z" fill="#EA4335" />
        <path d="M22 16 L32 3 H47 Q42 16 33 16Z" fill="#4285F4" />
        <path d="M14 20 L25 17 L18 40 Q9 34 14 20Z" fill="#34A853" />
        <path d="M25 17 H36 L25 43 Q18 49 15 42Z" fill="#FBBC05" />
      </svg>
      <span
        className={cn(
          "font-display text-lg font-bold tracking-tight transition-colors duration-300",
          isLightBackdrop ? "text-[#111111]" : "text-white"
        )}
      >
        {brandConfig.name}
      </span>
    </Link>
  );
}

const DARK_HERO_ROUTES = ["/", "/services", "/projects", "/about", "/contact"];

export function AdaptiveGlassNavbar() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const [scrolled, setScrolled] = React.useState(false);
  const [hoveredHref, setHoveredHref] = React.useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [isLightBackdrop, setIsLightBackdrop] = React.useState(false);

  const mobilePanelId = "triwiilow-mobile-glass-nav";
  const hasDarkHeroAtTop =
    DARK_HERO_ROUTES.includes(pathname) ||
    pathname.startsWith("/services/") ||
    pathname.startsWith("/projects/") ||
    pathname.startsWith("/verify");

  React.useEffect(() => {
    const detectBackdropTheme = () => {
      setScrolled(window.scrollY > 24);
      const probeY = 52;
      const themedElements = document.querySelectorAll<HTMLElement>("[data-nav-theme]");
      let activeTheme: "light" | "dark" | null = null;

      themedElements.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom >= probeY) {
          const val = el.dataset.navTheme;
          if (val === "light" || val === "dark") {
            activeTheme = val;
          }
        }
      });

      if (activeTheme !== null) {
        setIsLightBackdrop(activeTheme === "light");
      } else {
        setIsLightBackdrop(!hasDarkHeroAtTop);
      }
    };

    detectBackdropTheme();
    window.addEventListener("scroll", detectBackdropTheme, { passive: true });
    window.addEventListener("resize", detectBackdropTheme, { passive: true });
    return () => {
      window.removeEventListener("scroll", detectBackdropTheme);
      window.removeEventListener("resize", detectBackdropTheme);
    };
  }, [hasDarkHeroAtTop, pathname]);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const capsuleSurfaceClass = isLightBackdrop
    ? scrolled
      ? "liquid-glass-nav-light-scrolled"
      : "liquid-glass-nav-light"
    : scrolled
      ? "liquid-glass-nav-scrolled"
      : "liquid-glass-nav";

  return (
    <>
      <motion.header
        initial={reduceMotion ? false : { opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
        className={cn(
          "pointer-events-none fixed inset-x-0 z-50 px-3 sm:px-6 transition-[top] duration-300",
          scrolled ? "top-2.5 sm:top-4" : "top-3 sm:top-5"
        )}
      >
        <div
          className={cn(
            "pointer-events-auto relative mx-auto flex w-full max-w-[1280px] items-center justify-between overflow-hidden rounded-[100px] px-3 sm:px-5 transition-all duration-300",
            capsuleSurfaceClass,
            scrolled ? "h-[56px] sm:h-[62px]" : "h-[60px] sm:h-[70px]"
          )}
        >
          {/* Subtle four-pillar internal edge reflections */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 left-8 h-16 w-40 rounded-full opacity-20 blur-2xl"
            style={{ background: "radial-gradient(circle, #EA4335, transparent 70%)" }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 left-1/3 h-16 w-44 rounded-full opacity-15 blur-2xl"
            style={{ background: "radial-gradient(circle, #4285F4, transparent 70%)" }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 right-1/3 h-16 w-44 rounded-full opacity-15 blur-2xl"
            style={{ background: "radial-gradient(circle, #34A853, transparent 70%)" }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 right-10 h-16 w-36 rounded-full opacity-15 blur-2xl"
            style={{ background: "radial-gradient(circle, #FBBC05, transparent 70%)" }}
          />

          {/* Top crisp specular highlight inside glass pill */}
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent to-transparent",
              isLightBackdrop ? "via-white/90" : "via-white/35"
            )}
          />

          {/* Left: Brand Logo */}
          <div className="relative z-10 flex items-center">
            <TriwiilowGlassLogo isLightBackdrop={isLightBackdrop} />
          </div>

          {/* Center: Liquid Glass Pill Navigation */}
          <nav
            className="relative z-10 hidden items-center gap-1 md:flex"
            aria-label="Primary Navigation"
            onMouseLeave={() => setHoveredHref(null)}
          >
            {publicNavItems.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              const isHovered = hoveredHref === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onMouseEnter={() => setHoveredHref(item.href)}
                  onFocus={() => setHoveredHref(item.href)}
                  onBlur={() => setHoveredHref(null)}
                  className={cn(
                    "relative rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]",
                    isLightBackdrop
                      ? active
                        ? "text-[#111111]"
                        : "text-[#111111]/70 hover:text-[#111111]"
                      : active
                        ? "text-white"
                        : "text-white/75 hover:text-white"
                  )}
                >
                  {/* Hover glass specular pill */}
                  {isHovered && !active && (
                    <motion.span
                      layoutId="liquid-nav-hover-pill"
                      transition={
                        reduceMotion
                          ? { duration: 0.01 }
                          : { type: "spring", stiffness: 420, damping: 32 }
                      }
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-0 rounded-full border",
                        isLightBackdrop
                          ? "border-[#111111]/10 bg-[#111111]/[0.05] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]"
                          : "border-white/15 bg-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
                      )}
                    />
                  )}

                  {/* Active floating Liquid Glass pill */}
                  {active && (
                    <motion.span
                      layoutId="liquid-nav-active-pill"
                      transition={
                        reduceMotion
                          ? { duration: 0.01 }
                          : { type: "spring", stiffness: 380, damping: 30, mass: 0.85 }
                      }
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-0 rounded-full border",
                        isLightBackdrop
                          ? "border-[#111111]/15 bg-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,1),0_4px_12px_-4px_rgba(17,17,17,0.12)]"
                          : "border-white/25 bg-white/[0.16] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_4px_16px_-4px_rgba(0,0,0,0.4)]"
                      )}
                    />
                  )}

                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Desktop Get a Quote Geometric CTA */}
          <div className="relative z-10 hidden items-center md:flex">
            <TriwiilowButton
              variant="compact"
              size={scrolled ? "sm" : "compact"}
              href="/contact"
              arrow="diagonal"
              magnetic
            >
              Get a Quote
            </TriwiilowButton>
          </div>

          {/* Mobile: Circular Glass Hamburger Button */}
          <motion.button
            type="button"
            whileTap={reduceMotion ? undefined : { scale: 0.92 }}
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls={mobilePanelId}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className={cn(
              "relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4] md:hidden",
              isLightBackdrop
                ? "border-[#111111]/15 bg-[#111111]/5 text-[#111111] hover:bg-[#111111]/10"
                : "border-white/20 bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] hover:bg-white/15"
            )}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </motion.button>
        </div>

        {/* Mobile Frosted-Glass Navigation Panel */}
        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduceMotion ? 0.01 : 0.2 }}
                onClick={() => setMobileOpen(false)}
                className="pointer-events-auto fixed inset-0 -z-10 bg-black/45 backdrop-blur-[2px] md:hidden"
                aria-hidden="true"
              />
              <motion.div
                id={mobilePanelId}
                role="dialog"
                aria-label="Mobile Navigation Menu"
                initial={
                  reduceMotion ? { opacity: 1 } : { opacity: 0, y: -12, scale: 0.97 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.97 }
                }
                transition={
                  reduceMotion
                    ? { duration: 0.01 }
                    : { type: "spring", stiffness: 360, damping: 28 }
                }
                className={cn(
                  "pointer-events-auto mx-auto mt-3 w-full max-w-[1280px] overflow-hidden rounded-3xl p-4 md:hidden",
                  isLightBackdrop ? "liquid-glass-panel-light" : "liquid-glass-panel"
                )}
              >
                <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
                  {publicNavItems.map((item, idx) => {
                    const active =
                      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                    return (
                      <motion.div
                        key={item.href}
                        initial={reduceMotion ? false : { opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          delay: reduceMotion ? 0 : idx * 0.04,
                          type: "spring",
                          stiffness: 380,
                          damping: 28,
                        }}
                      >
                        <Link
                          href={item.href}
                          className={cn(
                            "flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold transition-colors",
                            isLightBackdrop
                              ? active
                                ? "border border-[#111111]/15 bg-[#111111]/10 text-[#111111]"
                                : "text-[#111111]/80 hover:bg-[#111111]/5 hover:text-[#111111]"
                              : active
                                ? "border border-white/25 bg-white/15 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
                                : "text-white/80 hover:bg-white/10 hover:text-white"
                          )}
                        >
                          <span>{item.label}</span>
                          {active && (
                            <span
                              className="h-2 w-2 rounded-full bg-[#EA4335]"
                              aria-hidden="true"
                            />
                          )}
                        </Link>
                      </motion.div>
                    );
                  })}
                </nav>

                <motion.div
                  initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: reduceMotion ? 0 : 0.2 }}
                  className={cn(
                    "mt-4 border-t pt-4",
                    isLightBackdrop ? "border-[#111111]/10" : "border-white/15"
                  )}
                >
                  <TriwiilowButton
                    variant="primary"
                    size="md"
                    href="/contact"
                    arrow="diagonal"
                    fullWidth
                  >
                    Get a Quote
                  </TriwiilowButton>
                </motion.div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </motion.header>

      {/* Reserve top space on light-only fallback subpages so fixed pill never overlaps headings */}
      {!hasDarkHeroAtTop && <div className="h-20 sm:h-24" aria-hidden="true" />}
    </>
  );
}

export const PublicNavbar = AdaptiveGlassNavbar;
