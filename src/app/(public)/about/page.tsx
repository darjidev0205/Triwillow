import type { Metadata } from "next";
import { brandConfig } from "@/config/brand";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { ResponsiveVideo } from "@/components/ui/responsive-video";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { designTokens } from "@/config/design-tokens";
import { CheckCircle2, ShieldCheck, Layers, Sparkles } from "lucide-react";

export const metadata: Metadata = {
  title: "About",
  description: `Learn about ${brandConfig.name}, our four brand pillars, engineering principles, and digital delivery studio.`,
};

const STUDIO_PRINCIPLES = [
  {
    step: "01",
    color: "#EA4335",
    title: "Craft Over Templates",
    desc: "Every layout, typographic scale, and micro-interaction is designed deliberately around clarity and brand authority.",
    icon: <Sparkles className="h-5 w-5" />,
  },
  {
    step: "02",
    color: "#4285F4",
    title: "Engineering With Ownership",
    desc: "We build clean Next.js, TypeScript, and PostgreSQL architectures delivered with full repository ownership and zero vendor lock-in.",
    icon: <Layers className="h-5 w-5" />,
  },
  {
    step: "03",
    color: "#34A853",
    title: "Security by Design",
    desc: "Row-level access policies, server-side schema verification, encrypted private storage, and resilient deployment gates from day one.",
    icon: <ShieldCheck className="h-5 w-5" />,
  },
];

export default function AboutPage() {
  return (
    <div className="bg-transparent">
      {/* 1. Floating Dark Cinematic Brand Story Opening */}
      <section
        data-nav-theme="dark"
        className="relative overflow-hidden bg-transparent pt-32 pb-6 text-white sm:pt-36"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#4285F4]">
            <span className="h-2 w-2 bg-[#4285F4]" /> About {brandConfig.name}
          </span>
          <h1
            style={{ fontSize: "clamp(2.25rem, 4.6vw, 4rem)", lineHeight: 1.05 }}
            className="mt-4 max-w-4xl font-display font-extrabold tracking-tight text-white"
          >
            {brandConfig.heroHeadline}
          </h1>
          <p className="mt-6 max-w-3xl text-base leading-relaxed text-[#A1A1AA] sm:text-xl">
            {brandConfig.description}
          </p>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {brandConfig.pillars.map((pillar) => (
              <GeometricCard
                key={pillar.key}
                accentColor={pillar.color}
                surface="elevated"
                cut={18}
                interactive={false}
                innerClassName="p-5 bg-[#11151D]/88 backdrop-blur-md"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3 w-3 shrink-0"
                    style={{
                      backgroundColor: pillar.color,
                      ["--cut" as string]: "4px",
                      clipPath: designTokens.shapes.diagonalCut,
                    }}
                  />
                  <h2 className="font-display text-lg font-bold text-white">{pillar.label}</h2>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#A1A1AA]">
                  {pillar.description}
                </p>
              </GeometricCard>
            ))}
          </div>
        </div>
      </section>

      {/* Transparent Cinematic Gap revealing background1.mp4 */}
      <div aria-hidden="true" className="h-9 w-full bg-transparent sm:h-18 lg:h-32" />

      {/* 2. Floating Light Editorial Philosophy & Standards */}
      <section className="relative bg-transparent px-3 sm:px-6 lg:px-8">
        <div
          data-nav-theme="light"
          style={{
            ["--panel-cut" as string]: "32px",
            background:
              "linear-gradient(135deg, rgba(234,67,53,0.42), rgba(255,255,255,0.55), rgba(66,133,244,0.35))",
          }}
          className="clip-diagonal-cut mx-auto max-w-[1380px] p-[1.25px]"
        >
          <div className="clip-diagonal-inner bg-[#F8F9FA]/92 px-5 py-16 text-[#111111] backdrop-blur-md sm:px-10 sm:py-20 lg:px-12">
            <div className="mx-auto max-w-6xl space-y-16">
              <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
                <div className="space-y-6 lg:col-span-5">
                  <div>
                    <span className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#EA4335]">
                      Studio Philosophy
                    </span>
                    <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#111111]">
                      Built for Clarity, Speed & Real Accountability.
                    </h2>
                    <p className="mt-4 text-sm leading-relaxed text-[#52525B] sm:text-base">
                      Businesses rarely fail from a lack of tools—they stall when engineering, visual
                      identity, and automation are split across disconnected vendors. We unify them
                      in one disciplined execution model.
                    </p>
                  </div>

                  {/* Secondary Video Mask (background2.mp4 plays only when visible) */}
                  <div
                    style={{
                      ["--cut" as string]: "22px",
                      clipPath: designTokens.shapes.diagonalCut,
                    }}
                    className="relative h-56 w-full overflow-hidden border border-[#111111]/12 bg-[#0B0E14]"
                  >
                    <ResponsiveVideo
                      mp4Src="/videos/background2.mp4"
                      poster="/videos/background2-poster.jpg"
                      ariaLabel="Triwiilow studio geometric orbital motion backdrop"
                      slotTag="about-studio-background2"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0E14]/80 via-transparent to-transparent"
                    />
                    <span className="pointer-events-none absolute bottom-3 left-4 font-mono text-[10px] font-bold uppercase tracking-widest text-white/85">
                      Engineering × Creativity × Automation
                    </span>
                  </div>
                </div>

                <div className="space-y-4 lg:col-span-7">
                  {STUDIO_PRINCIPLES.map((item) => (
                    <GeometricCard
                      key={item.step}
                      accentColor={item.color}
                      surface="light"
                      cut={20}
                      interactive={false}
                      innerClassName="p-6 flex items-start gap-4"
                    >
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center text-white"
                        style={{
                          backgroundColor: item.color,
                          ["--cut" as string]: "8px",
                          clipPath: designTokens.shapes.diagonalCut,
                        }}
                      >
                        {item.icon}
                      </span>
                      <div>
                        <span className="font-mono text-xs font-bold" style={{ color: item.color }}>
                          PRINCIPLE {item.step}
                        </span>
                        <h3 className="mt-0.5 font-display text-lg font-extrabold text-[#111111]">
                          {item.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#52525B]">{item.desc}</p>
                      </div>
                    </GeometricCard>
                  ))}
                </div>
              </div>

              <GeometricCard
                accentColor="#4285F4"
                surface="dark"
                cut={28}
                interactive={false}
                innerClassName="p-8 sm:p-10"
              >
                <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
                  <div className="lg:col-span-7">
                    <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                      Our Delivery Standards
                    </h2>
                    <ul className="mt-5 space-y-3 text-sm text-[#A1A1AA]">
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4285F4]" />
                        <span>Clean, maintainable, type-safe engineering with zero vendor lock-in.</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34A853]" />
                        <span>Security-by-design across authentication, storage, APIs, and data privacy.</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBC05]" />
                        <span>Transparent project scopes, measurable milestones, and reliable support.</span>
                      </li>
                    </ul>
                  </div>
                  <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
                    <TriwiilowButton variant="primary" size="md" href="/contact" arrow="diagonal">
                      Get a Quote
                    </TriwiilowButton>
                    <TriwiilowButton variant="secondary" size="md" href="/services" arrow="right">
                      Explore Our Services
                    </TriwiilowButton>
                  </div>
                </div>
              </GeometricCard>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
