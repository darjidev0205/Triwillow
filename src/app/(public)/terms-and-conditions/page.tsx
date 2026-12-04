import type { Metadata } from "next";
import { brandConfig } from "@/config/brand";
import { Badge } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Terms & Conditions (Draft)",
  description: `Participation guidelines, certificate issuance rules, and code of conduct for ${brandConfig.name}.`,
};

export default function TermsPage() {
  return (
    <div className="bg-white py-16">
      <div className="mx-auto max-w-3xl space-y-6 px-4 sm:px-6 lg:px-8">
        <Badge variant="yellow">Draft Policy — Legal Review Required Before Launch</Badge>
        <h1 className="font-display text-3xl font-extrabold text-[#171717] sm:text-4xl">
          Terms, Participation Guidelines & Code of Conduct
        </h1>
        <p className="text-sm text-[#666666]">
          Organization: {brandConfig.legalName}
        </p>

        <section className="space-y-3 text-sm leading-relaxed text-[#374151]">
          <h2 className="font-display text-lg font-bold text-[#171717]">
            1. Student Participation & Original Work
          </h2>
          <p>
            All submitted projects must represent authentic work created by the enrolled student.
            Plagiarism, fabricated deployments, or unauthorized access to external systems (including
            in Cybersecurity exercises) results in rejection and potential enrollment termination.
          </p>

          <h2 className="pt-2 font-display text-lg font-bold text-[#171717]">
            2. Certificate Issuance Policy
          </h2>
          <p>
            Certificates are issued solely after meeting all program criteria—including required
            approved projects, mandatory deliverables, minimum duration (when configured), and
            passing rubric scores. Project-based training certificates are distinct from supervised
            internship credentials. Issuance does not constitute a job guarantee or government
            accreditation.
          </p>

          <h2 className="pt-2 font-display text-lg font-bold text-[#171717]">
            3. Revocation & Auditability
          </h2>
          <p>
            {brandConfig.legalName} reserves the right to revoke an issued credential if material
            academic dishonesty or administrative error is confirmed. Revocation status is reflected
            immediately on the public verification portal.
          </p>
        </section>
      </div>
    </div>
  );
}
