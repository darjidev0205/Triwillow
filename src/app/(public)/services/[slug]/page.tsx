import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, AlertCircle, ArrowUpRight } from "lucide-react";
import {
  getPublishedServiceBySlug,
  getPublishedServices,
  getPublishedPortfolio,
} from "@/services/public-catalog";
import { DynamicIcon } from "@/components/public/icon-map";
import { ServiceVisualDemo } from "@/components/public/service-visual-demo";
import { FaqAccordion } from "@/components/public/faq-accordion";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { designTokens } from "@/config/design-tokens";

export const revalidate = 120;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = await getPublishedServiceBySlug(slug);
  if (!service) return { title: "Service Not Found" };
  return {
    title: service.seo_title || service.title,
    description: service.seo_description || service.short_description,
  };
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [service, allServices, portfolio] = await Promise.all([
    getPublishedServiceBySlug(slug),
    getPublishedServices(),
    getPublishedPortfolio(),
  ]);

  if (!service) notFound();

  const related = allServices.filter((s) => s.slug !== service.slug).slice(0, 3);
  const matchingProjects = portfolio.slice(0, 2);

  return (
    <div className="bg-transparent">
      {/* 1. Transparent Dark Service-Specific Hero over background1.mp4 */}
      <section
        data-nav-theme="dark"
        className="relative overflow-hidden bg-transparent pt-32 pb-6 text-white sm:pt-36"
      >

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#A1A1AA] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to All Services
          </Link>

          <div className="mt-8 grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-6">
              <div className="flex items-center gap-3">
                <span
                  className="flex h-12 w-12 items-center justify-center text-white"
                  style={{
                    backgroundColor: service.accent_color,
                    ["--cut" as string]: "9px",
                    clipPath: designTokens.shapes.diagonalCut,
                  }}
                >
                  <DynamicIcon name={service.icon_name} className="h-6 w-6" />
                </span>
                <span
                  className="font-mono text-xs font-bold uppercase tracking-widest"
                  style={{ color: service.accent_color }}
                >
                  Service Capability
                </span>
              </div>

              <h1
                style={{ fontSize: "clamp(2.1rem, 4.2vw, 3.6rem)", lineHeight: 1.06 }}
                className="font-display font-extrabold tracking-tight text-white"
              >
                {service.title}
              </h1>

              <p className="text-base leading-relaxed text-[#A1A1AA] sm:text-lg">
                {service.overview}
              </p>

              <div className="flex flex-wrap gap-3.5 pt-2">
                <TriwiilowButton
                  variant="primary"
                  size="lg"
                  href={`/contact?service=${encodeURIComponent(service.title)}`}
                  arrow="right"
                  magnetic
                >
                  Request Quotation
                </TriwiilowButton>
                <TriwiilowButton
                  variant="secondary"
                  size="lg"
                  href={`/contact?service=${encodeURIComponent(service.title)}&type=consultation`}
                  arrow="diagonal"
                >
                  Book Consultation
                </TriwiilowButton>
              </div>
            </div>

            {/* Right: Service-Specific Product Demonstration Visual */}
            <div className="lg:col-span-6">
              <ServiceVisualDemo
                slug={service.slug}
                title={service.title}
                accentColor={service.accent_color}
              />
            </div>
          </div>
        </div>
      </section>

      <div aria-hidden="true" className="h-12 w-full bg-transparent sm:h-20 lg:h-32" />

      {/* 2. Floating Light Editorial Breakdown Container */}
      <section className="relative bg-transparent px-3 sm:px-6 lg:px-8">
        <div
          data-nav-theme="light"
          style={{
            ["--panel-cut" as string]: "32px",
            background: `linear-gradient(135deg, ${service.accent_color}77, rgba(255,255,255,0.6), rgba(66,133,244,0.35))`,
          }}
          className="clip-diagonal-cut mx-auto max-w-[1380px] p-[1.25px]"
        >
          <div className="clip-diagonal-inner bg-[#F8F9FA]/92 px-5 py-14 text-[#111111] backdrop-blur-md sm:px-10 sm:py-20 lg:px-12">
            <div className="mx-auto max-w-7xl space-y-16">
          <div className="grid gap-6 lg:grid-cols-2">
            <GeometricCard
              accentColor="#EA4335"
              surface="light"
              cut={24}
              interactive={false}
              innerClassName="p-7 sm:p-8"
            >
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#EA4335]">
                Bottlenecks Eliminated
              </span>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-[#111111]">
                Problems We Solve
              </h2>
              <ul className="mt-5 space-y-4">
                {(service.problems_solved ?? []).map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-[#111111]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EA4335]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </GeometricCard>

            <GeometricCard
              accentColor="#34A853"
              surface="light"
              cut={24}
              interactive={false}
              innerClassName="p-7 sm:p-8"
            >
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#34A853]">
                Included Engineering
              </span>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-[#111111]">
                Key Features
              </h2>
              <ul className="mt-5 space-y-4">
                {(service.features ?? []).map((feat) => (
                  <li key={feat} className="flex items-start gap-3 text-sm text-[#111111]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34A853]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </GeometricCard>
          </div>

          {/* Deliverables & Technology Ecosystem */}
          <div className="grid gap-6 lg:grid-cols-12">
            <GeometricCard
              accentColor={service.accent_color}
              surface="dark"
              cut={24}
              interactive={false}
              className="lg:col-span-8"
              innerClassName="p-7 sm:p-8"
            >
              <span
                className="font-mono text-xs font-bold uppercase tracking-wider"
                style={{ color: service.accent_color }}
              >
                Scope & Handover
              </span>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
                Deliverables
              </h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {(service.deliverables ?? []).map((del) => (
                  <div
                    key={del}
                    style={{
                      ["--cut" as string]: "10px",
                      clipPath: designTokens.shapes.diagonalCut,
                    }}
                    className="flex items-center gap-3 border border-white/10 bg-[#171C25] p-3.5 text-sm font-medium text-white"
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0"
                      style={{ backgroundColor: service.accent_color }}
                    />
                    {del}
                  </div>
                ))}
              </div>
            </GeometricCard>

            <GeometricCard
              accentColor="#4285F4"
              surface="light"
              cut={24}
              interactive={false}
              className="lg:col-span-4"
              innerClassName="p-7 sm:p-8"
            >
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#4285F4]">
                Stack
              </span>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-[#111111]">
                Technology Ecosystem
              </h2>
              <div className="mt-5 flex flex-wrap gap-2">
                {(service.technologies ?? []).map((tech) => (
                  <span
                    key={tech}
                    style={{
                      ["--cut" as string]: "7px",
                      clipPath: designTokens.shapes.diagonalCut,
                    }}
                    className="border border-[#111111]/12 bg-[#F8F9FA] px-3 py-1.5 font-mono text-xs font-semibold text-[#111111]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </GeometricCard>
          </div>

          {/* Service Work Process */}
          {service.work_process && service.work_process.length > 0 && (
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#4285F4]">
                Execution Rhythm
              </span>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-[#111111] sm:text-3xl">
                How We Execute {service.title}
              </h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {service.work_process.map((step) => (
                  <GeometricCard
                    key={step.step}
                    accentColor={service.accent_color}
                    surface="light"
                    cut={18}
                    innerClassName="p-5"
                  >
                    <span
                      className="font-mono text-xs font-extrabold"
                      style={{ color: service.accent_color }}
                    >
                      STEP {step.step}
                    </span>
                    <h3 className="mt-2 font-display text-base font-bold text-[#111111]">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">
                      {step.description}
                    </p>
                  </GeometricCard>
                ))}
              </div>
            </div>
          )}

          {/* Published Portfolio Work (if available in CMS) */}
          {matchingProjects.length > 0 && (
            <div>
              <h2 className="font-display text-2xl font-extrabold text-[#111111]">
                Published Studio Work
              </h2>
              <div className="mt-5 grid gap-5 md:grid-cols-2">
                {matchingProjects.map((proj) => (
                  <Link key={proj.id} href={`/projects/${proj.slug}`} className="group block">
                    <GeometricCard
                      accentColor={service.accent_color}
                      surface="dark"
                      cut={20}
                      innerClassName="p-6"
                    >
                      <span className="font-mono text-[11px] font-bold uppercase text-[#4285F4]">
                        {proj.category}
                      </span>
                      <h3 className="mt-2 font-display text-xl font-bold text-white group-hover:text-[#4285F4]">
                        {proj.title}
                      </h3>
                      <p className="mt-2 text-sm text-[#A1A1AA]">{proj.summary}</p>
                    </GeometricCard>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Service FAQs */}
          {service.faqs && service.faqs.length > 0 && (
            <div>
              <h2 className="mb-5 font-display text-2xl font-extrabold text-[#111111]">
                Service Questions
              </h2>
              <FaqAccordion items={service.faqs} />
            </div>
          )}

          {/* Related Capabilities */}
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-extrabold text-[#111111]">
                Explore Related Capabilities
              </h2>
              <Link
                href="/services"
                className="font-mono text-xs font-bold uppercase tracking-wider text-[#4285F4] hover:underline"
              >
                All Services →
              </Link>
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {related.map((rel) => (
                <Link key={rel.slug} href={`/services/${rel.slug}`} className="group block">
                  <GeometricCard
                    accentColor={rel.accent_color}
                    surface="light"
                    cut={18}
                    innerClassName="p-5 flex flex-col justify-between h-full"
                  >
                    <div>
                      <span
                        className="font-mono text-[10px] font-bold uppercase"
                        style={{ color: rel.accent_color }}
                      >
                        Capability
                      </span>
                      <h3 className="mt-1.5 flex items-center justify-between font-display text-base font-bold text-[#111111] group-hover:text-[#EA4335]">
                        <span>{rel.title}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0" />
                      </h3>
                      <p className="mt-1.5 text-xs text-[#52525B] line-clamp-2">
                        {rel.short_description}
                      </p>
                    </div>
                  </GeometricCard>
                </Link>
              ))}
            </div>
          </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
