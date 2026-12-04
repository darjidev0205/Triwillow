import type { Metadata } from "next";
import { getPublishedPortfolio } from "@/services/public-catalog";
import { ProjectsExplorer } from "@/components/public/projects-explorer";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";

export const metadata: Metadata = {
  title: "Projects & Case Studies",
  description: "Published engineering, AI automation, and design projects.",
};

export const revalidate = 120;

export default async function ProjectsPage() {
  const projects = await getPublishedPortfolio();

  return (
    <div className="bg-transparent">
      {/* Floating Transparent Portfolio Intro */}
      <section
        data-nav-theme="dark"
        className="relative overflow-hidden bg-transparent pt-32 pb-6 text-white sm:pt-36"
      >
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#FBBC05]">
                <span className="h-2 w-2 bg-[#FBBC05]" /> Portfolio
              </span>
              <h1
                style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.8rem)", lineHeight: 1.05 }}
                className="mt-4 font-display font-extrabold tracking-tight text-white"
              >
                Studio Projects & Case Studies
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#A1A1AA] sm:text-lg">
                Published deliverables across full-stack software engineering, AI automation,
                and creative systems.
              </p>
            </div>

            <div className="shrink-0">
              <TriwiilowButton variant="primary" size="lg" href="/contact" arrow="diagonal" magnetic>
                Start a Project With Us
              </TriwiilowButton>
            </div>
          </div>
        </div>
      </section>

      <div aria-hidden="true" className="h-9 w-full bg-transparent sm:h-18 lg:h-32" />

      {/* Floating Light Geometric Explorer */}
      <section className="relative bg-transparent px-3 sm:px-6 lg:px-8">
        <div
          data-nav-theme="light"
          style={{
            ["--panel-cut" as string]: "32px",
            background:
              "linear-gradient(135deg, rgba(251,188,5,0.45), rgba(255,255,255,0.6), rgba(66,133,244,0.35))",
          }}
          className="clip-diagonal-cut mx-auto max-w-[1380px] p-[1.25px]"
        >
          <div className="clip-diagonal-inner bg-[#F8F9FA]/92 px-5 py-14 text-[#111111] backdrop-blur-md sm:px-10 sm:py-18 lg:px-12">
            <ProjectsExplorer projects={projects} />
          </div>
        </div>
      </section>
    </div>
  );
}
