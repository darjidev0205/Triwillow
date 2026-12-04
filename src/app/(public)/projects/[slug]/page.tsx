import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, ArrowUpRight } from "lucide-react";
import { getPublishedPortfolio } from "@/services/public-catalog";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { designTokens } from "@/config/design-tokens";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const projects = await getPublishedPortfolio();
  const project = projects.find((p) => p.slug === slug);
  if (!project) notFound();

  const related = projects.filter((p) => p.slug !== project.slug).slice(0, 2);

  return (
    <div className="bg-transparent">
      {/* Cinematic Opening over background1.mp4 */}
      <section
        data-nav-theme="dark"
        className="relative overflow-hidden bg-transparent pt-32 pb-6 text-white sm:pt-36"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#A1A1AA] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Portfolio
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span
              style={{
                ["--cut" as string]: "7px",
                clipPath: designTokens.shapes.diagonalCut,
              }}
              className="border border-[#4285F4]/50 bg-[#4285F4]/15 px-3 py-1 font-mono text-xs font-bold uppercase text-[#4285F4]"
            >
              {project.category}
            </span>
          </div>

          <h1
            style={{ fontSize: "clamp(2.1rem, 4.2vw, 3.6rem)", lineHeight: 1.06 }}
            className="mt-4 font-display font-extrabold tracking-tight text-white"
          >
            {project.title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-[#A1A1AA] sm:text-lg">
            {project.summary}
          </p>

          <div className="mt-8 flex flex-wrap gap-3.5">
            {project.live_url && (
              <TriwiilowButton
                variant="primary"
                size="lg"
                href={project.live_url}
                external
                arrow="none"
              >
                Visit Live Project <ExternalLink className="h-4 w-4" />
              </TriwiilowButton>
            )}
            <TriwiilowButton variant="secondary" size="lg" href="/contact" arrow="diagonal">
              Scope Similar Build
            </TriwiilowButton>
          </div>
        </div>
      </section>

      <div aria-hidden="true" className="h-12 w-full bg-transparent sm:h-20 lg:h-32" />

      {/* Case Study Narrative */}
      <section className="relative bg-transparent px-3 sm:px-6 lg:px-8">
        <div
          data-nav-theme="light"
          style={{
            ["--panel-cut" as string]: "32px",
            background:
              "linear-gradient(135deg, rgba(66,133,244,0.45), rgba(255,255,255,0.6), rgba(52,168,83,0.35))",
          }}
          className="clip-diagonal-cut mx-auto max-w-[1380px] p-[1.25px]"
        >
          <div className="clip-diagonal-inner bg-[#F8F9FA]/92 px-5 py-14 text-[#111111] backdrop-blur-md sm:px-10 sm:py-20 lg:px-12">
            <div className="mx-auto max-w-5xl space-y-12">
          <div className="grid gap-6 md:grid-cols-2">
            {project.challenge && (
              <GeometricCard
                accentColor="#EA4335"
                surface="light"
                cut={24}
                interactive={false}
                innerClassName="p-7"
              >
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#EA4335]">
                  01 Problem Space
                </span>
                <h2 className="mt-2 font-display text-xl font-extrabold text-[#111111]">
                  The Challenge
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#52525B]">{project.challenge}</p>
              </GeometricCard>
            )}

            {project.solution && (
              <GeometricCard
                accentColor="#4285F4"
                surface="light"
                cut={24}
                interactive={false}
                innerClassName="p-7"
              >
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#4285F4]">
                  02 Technical Approach
                </span>
                <h2 className="mt-2 font-display text-xl font-extrabold text-[#111111]">
                  Our Solution
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#52525B]">{project.solution}</p>
              </GeometricCard>
            )}
          </div>

          {project.impact && (
            <GeometricCard
              accentColor="#34A853"
              surface="dark"
              cut={24}
              interactive={false}
              innerClassName="p-7 sm:p-9"
            >
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#34A853]">
                03 Verified Outcome
              </span>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-white">Impact</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
                {project.impact}
              </p>
            </GeometricCard>
          )}

          {related.length > 0 && (
            <div>
              <h2 className="font-display text-2xl font-extrabold text-[#111111]">
                Related Case Studies
              </h2>
              <div className="mt-5 grid gap-5 md:grid-cols-2">
                {related.map((rel) => (
                  <Link key={rel.id} href={`/projects/${rel.slug}`} className="group block">
                    <GeometricCard
                      accentColor="#4285F4"
                      surface="light"
                      cut={20}
                      innerClassName="p-6"
                    >
                      <span className="font-mono text-[10px] font-bold uppercase text-[#4285F4]">
                        {rel.category}
                      </span>
                      <h3 className="mt-2 flex items-center justify-between font-display text-lg font-bold text-[#111111] group-hover:text-[#EA4335]">
                        <span>{rel.title}</span>
                        <ArrowUpRight className="h-4 w-4" />
                      </h3>
                      <p className="mt-2 text-xs text-[#52525B]">{rel.summary}</p>
                    </GeometricCard>
                  </Link>
                ))}
              </div>
            </div>
          )}
          </div>
          </div>
        </div>
      </section>
    </div>
  );
}
