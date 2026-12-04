import { HeroFounderMotion } from "@/components/public/hero-founder-motion";
import { BrandPillarsSection } from "@/components/public/brand-pillars-section";
import { HorizontalStorySection } from "@/components/public/horizontal-story-section";
import { ExpandingVideoAccordion } from "@/components/public/expanding-video-accordion";
import { ScrollProcessTimeline } from "@/components/public/scroll-process-timeline";
import { PerspectiveProjectCarousel } from "@/components/public/perspective-project-carousel";
import { GeometricBentoGrid } from "@/components/public/geometric-bento-grid";
import { TechnologyOrbit } from "@/components/public/technology-orbit";
import { InteractiveFAQ } from "@/components/public/faq-accordion";
import {
  getPublishedServices,
  getPublishedFaqs,
  getPublishedPortfolio,
} from "@/services/public-catalog";

export const revalidate = 120;

function TransparentGap() {
  // Desktop: 128px (100-150px), Tablet: 64px (70-100px close range -> 72px), Mobile: 36px (24-48px)
  return <div aria-hidden="true" className="h-9 w-full bg-transparent sm:h-18 lg:h-32" />;
}

export default async function HomePage() {
  const [services, allFaqs, portfolio] = await Promise.all([
    getPublishedServices(),
    getPublishedFaqs(),
    getPublishedPortfolio(),
  ]);

  const businessFaqs = allFaqs.filter(
    (f) => f.category === "services" || f.category === "general"
  );
  const displayFaqs =
    businessFaqs.length > 0
      ? businessFaqs
      : [
          {
            question: "How do businesses request a project quotation?",
            answer:
              "Use our Contact / Get a Quote form to share your goals, estimated budget, and target timeline. You receive an immediate reference ID and tailored proposal follow-up.",
          },
          {
            question: "Do we own the full source code and infrastructure?",
            answer:
              "Yes. Every custom website, web application, and automation workflow is delivered cleanly with repository ownership and technical documentation.",
          },
        ];

  return (
    <div className="bg-transparent">
      {/* 1. Transparent Blended Hero over continuous background1.mp4 */}
      <HeroFounderMotion />

      <TransparentGap />

      {/* 2. Floating Light Editorial Brand Pillars */}
      <BrandPillarsSection />

      <TransparentGap />

      {/* 3. Sticky Horizontal Scroll-Driven Story Panels over global background1.mp4 */}
      <HorizontalStorySection />

      <TransparentGap />

      {/* 4. Floating Expanding 5-Category Video Accordion */}
      <ExpandingVideoAccordion services={services} />

      <TransparentGap />

      {/* 5. Floating Light Editorial Process Timeline */}
      <ScrollProcessTimeline />

      <TransparentGap />

      {/* 6. Floating 3D Perspective Project Showcase */}
      <PerspectiveProjectCarousel portfolio={portfolio} />

      <TransparentGap />

      {/* 7. Asymmetric Floating Geometric Bento Grid */}
      <GeometricBentoGrid />

      <TransparentGap />

      {/* 8. Technology Orbital Ecosystem with Visibility-Aware background2.mp4 */}
      <TechnologyOrbit />

      <TransparentGap />

      {/* 9. Floating Light Split-Screen Editorial FAQ */}
      <InteractiveFAQ items={displayFaqs} />
    </div>
  );
}
