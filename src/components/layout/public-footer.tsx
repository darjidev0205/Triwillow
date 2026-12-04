"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { brandConfig } from "@/config/brand";
import { designTokens } from "@/config/design-tokens";
import { cn } from "@/lib/utils";

const FOOTER_GROUPS = [
  {
    id: "engineering",
    title: "Engineering & AI",
    links: [
      { label: "Website Development", href: "/services/website-development" },
      { label: "Web Applications", href: "/services/web-application-development" },
      { label: "Software Development", href: "/services/custom-software-development" },
      { label: "AI Agents & Chatbots", href: "/services/ai-agents-and-chatbots" },
      { label: "Process Automation", href: "/services/business-process-automation" },
      { label: "Cloud & IT Solutions", href: "/services/cloud-computing-and-devops" },
    ],
  },
  {
    id: "creative",
    title: "Creative & Growth",
    links: [
      { label: "UI/UX Design", href: "/services/ui-ux-design" },
      { label: "Social Media Management", href: "/services/social-media-management" },
      { label: "UGC & Video Production", href: "/services/ugc-content-creation" },
      { label: "Digital Marketing", href: "/services/digital-marketing" },
      { label: "Featured Projects", href: "/projects" },
      { label: "Engineering Blog", href: "/blog" },
    ],
  },
  {
    id: "company",
    title: "Company",
    links: [
      { label: `About ${brandConfig.name}`, href: "/about" },
      { label: "Get a Quote", href: "/contact" },
    ],
  },
  {
    id: "legal",
    title: "Legal & Support",
    links: [
      { label: "Privacy Policy", href: "/privacy-policy" },
      { label: "Terms & Conditions", href: "/terms-and-conditions" },
    ],
  },
];

export function CinematicFooter() {
  const reduceMotion = useReducedMotion();
  const [openMobileGroup, setOpenMobileGroup] = React.useState<string | null>(null);

  return (
    <div className="relative bg-transparent pt-9 sm:pt-16 lg:pt-32">
      <footer
        data-nav-theme="dark"
        className="relative overflow-hidden bg-[#0B0E14]/92 text-white backdrop-blur-md"
      >
        {/* Geometric Pillar Accent Strip */}
        <div className="grid h-1 w-full grid-cols-4">
          <div className="bg-[#EA4335]" />
          <div className="bg-[#4285F4]" />
          <div className="bg-[#34A853]" />
          <div className="bg-[#FBBC05]" />
        </div>

        {/* Subtle Ambient Corner Illumination (desktop) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-12 hidden h-72 w-72 rounded-full opacity-15 blur-[110px] lg:block"
          style={{ backgroundColor: "#EA4335" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-16 right-12 hidden h-72 w-72 rounded-full opacity-15 blur-[120px] lg:block"
          style={{ backgroundColor: "#4285F4" }}
        />

        <div className="relative mx-auto max-w-7xl px-4 pt-9 pb-8 sm:px-6 sm:pt-14 lg:px-8 lg:pt-20 lg:pb-10">
          {/* Opening Finale CTA Composition */}
          <div
            style={{
              ["--panel-cut" as string]: "22px",
              background:
                "linear-gradient(135deg, rgba(66,133,244,0.45), rgba(255,255,255,0.12), rgba(234,67,53,0.4))",
            }}
            className="clip-diagonal-cut mb-9 p-[1.25px] sm:mb-12 lg:mb-16"
          >
            <div className="clip-diagonal-inner relative overflow-hidden bg-[#11151D] px-5 py-7 sm:px-8 sm:py-10 lg:flex lg:items-center lg:justify-between lg:gap-10 lg:px-10 lg:py-16">
              <div className="max-w-2xl">
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#FBBC05] sm:text-xs">
                  Start Your Next Build
                </span>
                <h2
                  style={{ fontSize: "clamp(1.6rem, 3.8vw, 3.25rem)", lineHeight: 1.06 }}
                  className="mt-2 font-display font-extrabold tracking-tight text-white sm:mt-3"
                >
                  Let&apos;s Build Something Extraordinary.
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA] sm:mt-3 sm:text-sm lg:text-base">
                  Engineering, intelligent automation, and creative systems aligned to ship your
                  next digital flagship cleanly.
                </p>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:mt-6 sm:flex sm:flex-wrap sm:items-center sm:gap-4 lg:mt-0 lg:shrink-0">
                <TriwiilowButton
                  variant="primary"
                  size="md"
                  href="/contact"
                  arrow="diagonal"
                  magnetic
                  fullWidth
                  className="w-full sm:w-auto"
                >
                  Start a Project
                </TriwiilowButton>
                <TriwiilowButton
                  variant="secondary"
                  size="md"
                  href="/services"
                  arrow="right"
                  fullWidth
                  className="w-full sm:w-auto"
                >
                  Explore Services
                </TriwiilowButton>
              </div>
            </div>
          </div>

          {/* Mobile Compact Footer Summary + Collapsible Link Groups (Collapsed by Default) */}
          <div className="space-y-6 md:hidden">
            <div className="space-y-3">
              <BrandLogo variant="dark" showTagline size="md" />
              <p className="text-xs leading-relaxed text-[#A1A1AA]">{brandConfig.description}</p>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                  <a href={`mailto:${brandConfig.contact.email}`} className="text-white hover:underline">
                    {brandConfig.contact.email}
                  </a>
                  <span>•</span>
                  <span>{brandConfig.contact.location}</span>
                </div>
                <TriwiilowButton variant="compact" size="sm" href="/contact" arrow="diagonal">
                  Get a Quote
                </TriwiilowButton>
              </div>
            </div>

            <div className="divide-y divide-white/10 border-t border-b border-white/10">
              {FOOTER_GROUPS.map((group) => {
                const isOpen = openMobileGroup === group.id;
                return (
                  <div key={group.id}>
                    <button
                      type="button"
                      onClick={() => setOpenMobileGroup(isOpen ? null : group.id)}
                      aria-expanded={isOpen}
                      className="flex w-full cursor-pointer items-center justify-between py-3.5 text-left font-mono text-xs font-bold uppercase tracking-wider text-white/85"
                    >
                      <span>{group.title}</span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 text-[#A1A1AA] transition-transform duration-200",
                          isOpen && "rotate-180 text-white"
                        )}
                      />
                    </button>
                    {isOpen && (
                      <ul className="grid grid-cols-2 gap-2 pb-3.5 text-xs text-white/75">
                        {group.links.map((link) => (
                          <li key={link.href}>
                            <Link href={link.href} className="block py-1 hover:text-white">
                              {link.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Desktop Multi-Column Layout (Zero Public Internship Links) */}
          <div className="hidden gap-10 md:grid md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-4">
              <BrandLogo variant="dark" showTagline size="md" />
              <p className="text-sm leading-relaxed text-[#A1A1AA]">{brandConfig.description}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {brandConfig.pillars.map((pillar) => (
                  <span
                    key={pillar.key}
                    style={{
                      ["--cut" as string]: "6px",
                      clipPath: designTokens.shapes.diagonalCut,
                    }}
                    className="inline-flex items-center gap-1.5 border border-white/10 bg-[#171C25] px-2.5 py-1 text-xs text-white/85"
                  >
                    <span className="h-2 w-2" style={{ backgroundColor: pillar.color }} />
                    {pillar.label}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-white/50">
                Engineering & AI
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-white/75">
                {FOOTER_GROUPS[0].links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-white/50">
                Creative & Growth
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-white/75">
                {FOOTER_GROUPS[1].links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-white/50">
                Company & Legal
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-white/75">
                {[...FOOTER_GROUPS[2].links, ...FOOTER_GROUPS[3].links].map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
                <li className="pt-2 text-xs text-[#A1A1AA]">
                  Email:{" "}
                  <a
                    href={`mailto:${brandConfig.contact.email}`}
                    className="text-white hover:underline"
                  >
                    {brandConfig.contact.email}
                  </a>
                </li>
                <li className="text-xs text-[#A1A1AA]">{brandConfig.contact.location}</li>
              </ul>
            </div>
          </div>

          {/* Scroll-Driven Full-Width TRIWIILOW Wordmark Finale */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0.25, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 overflow-hidden border-t border-white/10 pt-5 text-center select-none lg:mt-16 lg:pt-8"
            aria-hidden="true"
          >
            <p
              style={{ fontSize: "clamp(2.4rem, 15vw, 12.5rem)", lineHeight: 0.9 }}
              className="font-display font-extrabold tracking-tighter text-white/[0.07]"
            >
              {brandConfig.name.toUpperCase()}
            </p>
          </motion.div>

          <div className="mt-5 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-4 text-[11px] text-[#A1A1AA] sm:flex-row sm:items-center lg:mt-8 lg:pt-6 lg:text-xs">
            <p>
              © {new Date().getFullYear()} {brandConfig.legalName}. All rights reserved.
            </p>
            <p>Digital Engineering, Creative Production & Intelligent Automation.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export const PublicFooter = CinematicFooter;
