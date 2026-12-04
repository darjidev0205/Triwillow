import type { Metadata } from "next";
import { brandConfig } from "@/config/brand";
import { Badge } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Refund Policy (Draft)",
  description: `Refund policy framework for paid engagements or future paid programs at ${brandConfig.name}.`,
};

export default function RefundPolicyPage() {
  return (
    <div className="bg-white py-16">
      <div className="mx-auto max-w-3xl space-y-6 px-4 sm:px-6 lg:px-8">
        <Badge variant="yellow">Draft Policy — Legal Review Required Before Launch</Badge>
        <h1 className="font-display text-3xl font-extrabold text-[#171717] sm:text-4xl">
          Refund Policy
        </h1>
        <p className="text-sm leading-relaxed text-[#374151]">
          For agency service engagements, milestone billing and refund terms are governed by each
          signed statement of work. If paid learning cohorts or premium certifications are offered
          in the future, applicable cancellation windows and refund terms will be published clearly
          prior to checkout. Contact {brandConfig.contact.supportEmail} for billing inquiries.
        </p>
      </div>
    </div>
  );
}
