import type { Metadata } from "next";
import { AlertTriangle } from "lucide-react";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/ids";
import { BrandLogo } from "@/components/brand/brand-logo";
import { PaymentCheckoutClient } from "@/components/campaign/payment-checkout-client";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Program Fee Payment",
  robots: { index: false, follow: false },
};

export default async function PaymentInvitationPage({
  params,
}: {
  params: Promise<{ inviteToken: string }>;
}) {
  const { inviteToken } = await params;

  if (!isSupabaseAdminConfigured()) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0D12] text-white">
        Database not configured.
      </div>
    );
  }

  const admin = createAdminSupabaseClient();
  const { data: invitation } = await admin
    .from("payment_invitations")
    .select("*, application:applications(applicant_name, reference_id, program:programs(title))")
    .eq("token_hash", hashToken(inviteToken))
    .maybeSingle();

  const expired =
    !invitation ||
    invitation.status !== "pending" ||
    new Date(invitation.expires_at).getTime() < Date.now();

  const app = invitation?.application as {
    applicant_name: string;
    reference_id: string | null;
    program: { title: string } | null;
  } | null;

  return (
    <div className="min-h-screen bg-[#0B0D12] px-4 py-12">
      <div className="mx-auto max-w-md">
        <div className="mb-8 text-center">
          <BrandLogo variant="dark" size="md" href="/" />
        </div>

        <div className="rounded-3xl border border-white/10 bg-white p-7 text-[#171717] shadow-2xl">
          {expired ? (
            <div className="text-center">
              <AlertTriangle className="mx-auto h-10 w-10 text-[#EA4335]" />
              <h1 className="mt-4 font-display text-xl font-bold">
                Payment Link Unavailable
              </h1>
              <p className="mt-2 text-sm text-[#666666]">
                {!invitation
                  ? "This payment invitation link is invalid."
                  : `This payment link is ${invitation.status} or has expired.`}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <p className="font-mono text-xs font-bold text-[#4285F4]">
                  REF: {app?.reference_id}
                </p>
                <h1 className="mt-1 font-display text-2xl font-extrabold">
                  Complete Enrollment Fee
                </h1>
                <p className="mt-1 text-xs text-[#666666]">
                  {app?.program?.title} • Expires {formatDate(invitation.expires_at)}
                </p>
              </div>
              <PaymentCheckoutClient
                inviteToken={inviteToken}
                amountPaise={invitation.amount_paise}
                applicantName={app?.applicant_name || "Candidate"}
                programTitle={app?.program?.title || "Triwiilow Program"}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
