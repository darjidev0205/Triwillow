import type { Metadata } from "next";
import { AlertTriangle, Calendar, CheckCircle2, ShieldCheck } from "lucide-react";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Badge } from "@/components/ui/primitives";
import { CampaignApplyForm } from "@/components/campaign/campaign-apply-form";
import { computeCampaignFeePaise } from "@/validators/campaign";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Campaign Application",
  robots: { index: false, follow: false },
};

export async function renderCampaignApplicationPage(campaignToken: string) {
  if (!isSupabaseAdminConfigured()) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0D12] px-4 text-white">
        <div className="max-w-md rounded-2xl border border-white/10 bg-[#111827] p-8 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-[#FBBC05]" />
          <h1 className="mt-4 font-display text-xl font-bold">Database Not Configured</h1>
          <p className="mt-2 text-sm text-white/70">
            Configure Supabase credentials in `.env.local` to load active campaign invitations.
          </p>
        </div>
      </div>
    );
  }

  const admin = createAdminSupabaseClient();
  const { data: campaign } = await admin
    .from("recruitment_campaigns")
    .select("*, program:programs(id, title, required_projects_count, domain_id)")
    .eq("campaign_token", campaignToken)
    .maybeSingle();

  const now = Date.now();
  const isInvalid =
    !campaign ||
    campaign.status !== "active" ||
    new Date(campaign.opens_at).getTime() > now ||
    new Date(campaign.closes_at).getTime() < now;

  if (isInvalid) {
    return (
      <div className="min-h-screen bg-[#0B0D12] px-4 py-12 text-white">
        <div className="mx-auto max-w-lg text-center">
          <BrandLogo variant="dark" size="md" href="/" />
          <div className="mt-10 rounded-3xl border border-white/10 bg-[#111827] p-8">
            <AlertTriangle className="mx-auto h-11 w-11 text-[#EA4335]" />
            <h1 className="mt-4 font-display text-2xl font-extrabold">
              Campaign Link Unavailable
            </h1>
            <p className="mt-2 text-sm text-white/70">
              {!campaign
                ? "This application invitation token is invalid."
                : `This campaign (${campaign.campaign_name}) is currently ${campaign.status} or outside its open window.`}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const domainIds = Array.isArray(campaign.available_domain_ids)
    ? (campaign.available_domain_ids as string[])
    : [];
  const { data: domains } =
    domainIds.length > 0
      ? await admin.from("domains").select("id, name").in("id", domainIds)
      : await admin.from("domains").select("id, name").eq("is_published", true).is("deleted_at", null);

  const finalFeePaise = computeCampaignFeePaise(campaign);
  const feeDisplay = finalFeePaise === 0 ? "Zero Fee / Fee Waiver Track" : `₹${(finalFeePaise / 100).toLocaleString("en-IN")}`;
  const program = campaign.program as { title: string; required_projects_count: number } | null;

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <header className="border-b border-white/10 bg-[#0B0D12] px-4 py-4 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <BrandLogo variant="dark" size="sm" href="/" />
          <Badge variant="yellow">Private Campaign Application</Badge>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <Badge variant={campaign.program_type === "supervised_internship" ? "green" : "blue"}>
              {campaign.program_type === "supervised_internship"
                ? "Supervised Internship Program"
                : "Paid / Project-Based Training Program"}
            </Badge>
            <h1 className="mt-3 font-display text-2xl font-extrabold text-[#171717]">
              {campaign.campaign_name}
            </h1>
            <p className="mt-1 text-xs font-semibold text-[#4285F4]">{program?.title}</p>
            <p className="mt-3 text-sm leading-relaxed text-[#666666]">{campaign.description}</p>

            <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4 text-xs">
              <div>
                <dt className="text-[#666666]">Duration</dt>
                <dd className="font-bold text-[#171717]">{campaign.duration_days} Days</dd>
              </div>
              <div>
                <dt className="text-[#666666]">Required Projects</dt>
                <dd className="font-bold text-[#171717]">
                  {program?.required_projects_count ?? 4} Approved
                </dd>
              </div>
              <div>
                <dt className="text-[#666666]">Program Fee</dt>
                <dd className="font-bold text-[#171717]">{feeDisplay}</dd>
              </div>
              <div>
                <dt className="text-[#666666]">Closes On</dt>
                <dd className="font-bold text-[#EA4335]">{formatDate(campaign.closes_at)}</dd>
              </div>
            </dl>
          </div>

          <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 text-xs text-[#374151]">
            <div>
              <p className="flex items-center gap-1.5 font-bold text-[#171717]">
                <CheckCircle2 className="h-4 w-4 text-[#34A853]" /> Eligibility Criteria
              </p>
              <p className="mt-1 leading-relaxed">{campaign.eligibility_criteria}</p>
            </div>
            <div>
              <p className="flex items-center gap-1.5 font-bold text-[#171717]">
                <Calendar className="h-4 w-4 text-[#4285F4]" /> Selection Process
              </p>
              <p className="mt-1 leading-relaxed">{campaign.selection_process_text}</p>
            </div>
            <div>
              <p className="flex items-center gap-1.5 font-bold text-[#171717]">
                <ShieldCheck className="h-4 w-4 text-[#FBBC05]" /> Credential & Access Policy
              </p>
              <p className="mt-1 leading-relaxed">
                Submitting an application does not create an intern account. Access is provisioned
                only after approval and verified fee settlement or approved waiver.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-[#171717]">
              Candidate Application Form
            </h2>
            <p className="mt-1 mb-6 text-xs text-[#666666]">
              Email OTP verification is required before submission.
            </p>
            <CampaignApplyForm
              campaignToken={campaign.campaign_token}
              campaignName={campaign.campaign_name}
              domains={domains ?? []}
              refundPolicyText={campaign.refund_policy_text}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default async function ApplyCampaignPage({
  params,
}: {
  params: Promise<{ campaignToken: string }>;
}) {
  const { campaignToken } = await params;
  return renderCampaignApplicationPage(campaignToken);
}
