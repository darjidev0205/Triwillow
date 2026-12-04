import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MapPin, ShieldCheck, Clock, ArrowUpRight } from "lucide-react";
import { getPublishedServices } from "@/services/public-catalog";
import { EnquiryForm } from "@/components/public/enquiry-form";
import { AnimatedShape, GeometricCard } from "@/components/ui/geometric-primitives";
import { brandConfig } from "@/config/brand";
import { designTokens } from "@/config/design-tokens";

export const metadata: Metadata = {
  title: "Contact & Request Quotation",
  description: `Start a project or request a tailored proposal from ${brandConfig.name}.`,
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const { service } = await searchParams;
  const services = await getPublishedServices();

  const socialEntries = [
    { label: "LinkedIn", href: brandConfig.socials.linkedin },
    { label: "GitHub", href: brandConfig.socials.github },
    { label: "Instagram", href: brandConfig.socials.instagram },
    { label: "YouTube", href: brandConfig.socials.youtube },
    { label: "X", href: brandConfig.socials.x },
  ].filter((item) => Boolean(item.href));

  return (
    <section
      data-nav-theme="dark"
      className="relative overflow-hidden bg-transparent pt-24 pb-8 text-white sm:pt-32 sm:pb-12 lg:pt-36 lg:pb-16"
    >
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          {/* Left Side: Dark Editorial Studio Context & Animated Brand Geometry */}
          <div className="space-y-8 lg:col-span-5">
            <div>
              <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#4285F4]">
                <span className="h-2 w-2 bg-[#4285F4]" /> Project Scoping
              </span>
              <h1
                style={{ fontSize: "clamp(2.1rem, 4.2vw, 3.5rem)", lineHeight: 1.05 }}
                className="mt-4 font-display font-extrabold tracking-tight text-white"
              >
                Let&apos;s Scope Your Next Digital Build.
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[#A1A1AA]">
                Share your goals, estimated budget, and target timeline. Every quotation request
                receives an immediate tracking reference ID.
              </p>
            </div>

            {/* Animated Brand Geometry Strip */}
            <div className="flex items-center gap-4 py-2">
              <AnimatedShape shape="triangle" color="#EA4335" size={44} delay={0} />
              <AnimatedShape shape="trapezoid" color="#4285F4" size={46} delay={0.5} />
              <AnimatedShape shape="hexagon" color="#34A853" size={44} delay={1.0} />
              <AnimatedShape shape="diamond" color="#FBBC05" size={44} delay={1.5} />
            </div>

            {/* Direct Studio Coordinates */}
            <div className="space-y-3">
              {[
                {
                  icon: <Mail className="h-4 w-4 text-[#EA4335]" />,
                  label: "Direct Email",
                  value: brandConfig.contact.email,
                  color: "#EA4335",
                },
                {
                  icon: <MapPin className="h-4 w-4 text-[#4285F4]" />,
                  label: "Operations",
                  value: brandConfig.contact.location,
                  color: "#4285F4",
                },
                {
                  icon: <Clock className="h-4 w-4 text-[#34A853]" />,
                  label: "Response Window",
                  value: "Proposals & consultations scheduled promptly after scope review",
                  color: "#34A853",
                },
                {
                  icon: <ShieldCheck className="h-4 w-4 text-[#FBBC05]" />,
                  label: "Privacy",
                  value: "Attachments are stored in private, access-controlled storage",
                  color: "#FBBC05",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    ["--cut" as string]: "12px",
                    clipPath: designTokens.shapes.diagonalCut,
                  }}
                  className="flex items-start gap-3.5 border border-white/10 bg-[#11151D] p-4"
                >
                  <span
                    className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border border-white/10 bg-[#171C25]"
                  >
                    {item.icon}
                  </span>
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA]">
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-white">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Service Category Shortcuts */}
            <div className="border-t border-white/10 pt-6">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                Explore Services Before Scoping
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {services.slice(0, 6).map((svc) => (
                  <Link
                    key={svc.slug}
                    href={`/services/${svc.slug}`}
                    style={{
                      ["--cut" as string]: "7px",
                      clipPath: designTokens.shapes.diagonalCut,
                    }}
                    className="inline-flex items-center gap-1 border border-white/12 bg-[#171C25] px-3 py-1.5 text-xs font-medium text-white/85 transition-colors hover:border-[#4285F4] hover:text-white"
                  >
                    {svc.title}
                    <ArrowUpRight className="h-3 w-3 text-[#4285F4]" />
                  </Link>
                ))}
              </div>

              {socialEntries.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-3">
                  {socialEntries.map((s) => (
                    <a
                      key={s.label}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#A1A1AA] hover:text-white"
                    >
                      {s.label} ↗
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Side: Precision Light Geometric Enquiry Surface */}
          <div className="lg:col-span-7">
            <GeometricCard
              accentColor="#4285F4"
              surface="light"
              cut={28}
              interactive={false}
              innerClassName="p-6 sm:p-9"
            >
              <div className="mb-6 border-b border-[#E5E7EB] pb-4">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4285F4]">
                  Client Brief & Estimate
                </span>
                <h2 className="mt-1 font-display text-2xl font-extrabold text-[#111111]">
                  Project Quotation & Consultation Form
                </h2>
                <p className="mt-1 text-sm text-[#52525B]">
                  Fields marked with * are required.
                </p>
              </div>
              <EnquiryForm
                services={services.map((s) => ({ id: s.id, title: s.title, slug: s.slug }))}
                defaultService={service}
              />
            </GeometricCard>
          </div>
        </div>
      </div>
    </section>
  );
}
