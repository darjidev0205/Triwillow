import type { Metadata } from "next";
import { brandConfig } from "@/config/brand";
import { Badge } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Privacy Policy (Draft)",
  description: `Data collection, retention, and certificate verification privacy practices for ${brandConfig.name}.`,
};

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-white py-16">
      <div className="mx-auto max-w-3xl space-y-6 px-4 sm:px-6 lg:px-8">
        <Badge variant="yellow">Draft Policy — Legal Review Required Before Launch</Badge>
        <h1 className="font-display text-3xl font-extrabold text-[#171717] sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="text-sm text-[#666666]">
          Organization: {brandConfig.legalName} • Contact: {brandConfig.contact.supportEmail}
        </p>

        <section className="space-y-3 text-sm leading-relaxed text-[#374151]">
          <h2 className="font-display text-lg font-bold text-[#171717]">1. Information Collected</h2>
          <p>
            When you register as a student, we collect your name, email address, phone number,
            college/university, course, academic year, country, and project submission links or
            files. When you submit a business enquiry, we collect your contact details and project
            requirements.
          </p>

          <h2 className="pt-2 font-display text-lg font-bold text-[#171717]">
            2. Certificate Public Verification Privacy
          </h2>
          <p>
            Our public verification portal (/verify) displays only the verification status,
            program name, credential type, issue date, and student name (subject to consent).
            Emails, phone numbers, academic institutions, and internal rubric scores are never
            exposed publicly.
          </p>

          <h2 className="pt-2 font-display text-lg font-bold text-[#171717]">
            3. Data Correction & Account Deletion
          </h2>
          <p>
            Authenticated users may update their profile details or submit an account deletion /
            data correction request from Account Settings or by emailing{" "}
            {brandConfig.contact.supportEmail}.
          </p>
        </section>
      </div>
    </div>
  );
}
