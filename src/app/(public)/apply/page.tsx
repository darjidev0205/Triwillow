import type { Metadata } from "next";
import { Lock } from "lucide-react";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";

export const metadata: Metadata = {
  title: "Invitation Required",
  robots: { index: false, follow: false },
};

export default function ApplyIndexPage() {
  return (
    <div className="flex min-h-[65vh] items-center justify-center bg-[#F8F9FA] px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-[#E5E7EB] bg-white p-8 text-center shadow-xs sm:p-10">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#171717] text-white">
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-extrabold text-[#171717]">
          Campaign Invitation Required
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#666666]">
          Program applications are accepted exclusively through active campaign invitation links.
          Public registration is closed.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <TriwiilowButton variant="primary" size="md" href="/contact" arrow="diagonal">
            Contact Us
          </TriwiilowButton>
          <TriwiilowButton variant="outline" size="md" href="/" arrow="none">
            Back to Home
          </TriwiilowButton>
        </div>
      </div>
    </div>
  );
}
