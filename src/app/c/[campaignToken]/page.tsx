import type { Metadata } from "next";
import { renderCampaignApplicationPage } from "@/app/apply/[campaignToken]/page";

export const metadata: Metadata = {
  title: "Campaign Application",
  robots: { index: false, follow: false },
};

export default async function ApplySubdomainCampaignPage({
  params,
}: {
  params: Promise<{ campaignToken: string }>;
}) {
  const { campaignToken } = await params;
  return renderCampaignApplicationPage(campaignToken);
}
