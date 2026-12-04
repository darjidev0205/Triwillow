"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, FileSpreadsheet, Megaphone, Users, CreditCard } from "lucide-react";

export function AdminRecruitmentDashboardClient() {
  const [funnel, setFunnel] = useState<Record<string, number>>({});
  const [campaignsCount, setCampaignsCount] = useState(0);

  useEffect(() => {
    fetch("/api/admin/recruitment")
      .then((r) => r.json())
      .then((d) => {
        setFunnel(d.funnel || {});
        setCampaignsCount((d.campaigns || []).length);
      });
  }, []);

  const steps = [
    { label: "Applications", val: funnel.applications ?? 0, color: "text-white" },
    { label: "Shortlisted", val: funnel.shortlisted ?? 0, color: "text-[#4285F4]" },
    { label: "Approved", val: funnel.approved ?? 0, color: "text-[#FBBC05]" },
    { label: "Paid / Waived", val: funnel.paid ?? 0, color: "text-[#34A853]" },
    { label: "Provisioned", val: funnel.provisioned ?? 0, color: "text-[#4285F4]" },
    { label: "Activated", val: funnel.activated ?? 0, color: "text-[#34A853]" },
    { label: "Completed", val: funnel.completed ?? 0, color: "text-[#34A853]" },
    { label: "Certs Issued", val: funnel.certificatesIssued ?? 0, color: "text-[#FBBC05]" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">
            Recruitment &amp; Onboarding Hub
          </h1>
          <p className="mt-1 text-xs text-white/60">
            Live database funnel from Google Forms / CSV import through verified certification.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/recruitment/imports"
            className="inline-flex items-center gap-1.5 border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white hover:border-[#34A853]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#34A853]" />
            Import / Sync Sheets
          </Link>
          <Link
            href="/admin/recruitment/applications"
            className="inline-flex items-center gap-1.5 bg-[#4285F4] px-4 py-2 text-xs font-bold text-white"
          >
            Screen Applications
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Funnel */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {steps.map((s) => (
          <div key={s.label} className="border border-white/10 bg-[#14151C] p-4">
            <div className="text-[10px] uppercase tracking-wider text-white/50">{s.label}</div>
            <div className={`mt-1 font-display text-2xl font-extrabold ${s.color}`}>{s.val}</div>
          </div>
        ))}
      </div>

      {/* Quick Modules */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/admin/recruitment/campaigns"
          className="border border-white/10 bg-[#14151C] p-5 hover:border-[#4285F4]"
        >
          <Megaphone className="h-5 w-5 text-[#4285F4]" />
          <h2 className="mt-3 font-display text-sm font-bold text-white">
            Campaigns ({campaignsCount})
          </h2>
          <p className="mt-1 text-xs text-white/55">
            Configure free or paid cohorts, Google Forms, fees, and seats.
          </p>
        </Link>

        <Link
          href="/admin/recruitment/imports"
          className="border border-white/10 bg-[#14151C] p-5 hover:border-[#34A853]"
        >
          <FileSpreadsheet className="h-5 w-5 text-[#34A853]" />
          <h2 className="mt-3 font-display text-sm font-bold text-white">
            Google Sheets &amp; CSV
          </h2>
          <p className="mt-1 text-xs text-white/55">
            Dry-run preview, column mapping, deduplication, and sync history.
          </p>
        </Link>

        <Link
          href="/admin/recruitment/applications"
          className="border border-white/10 bg-[#14151C] p-5 hover:border-[#FBBC05]"
        >
          <Users className="h-5 w-5 text-[#FBBC05]" />
          <h2 className="mt-3 font-display text-sm font-bold text-white">
            Candidate Screening
          </h2>
          <p className="mt-1 text-xs text-white/55">
            Shortlist, approve, send payment links, verify UPI, and bulk provision.
          </p>
        </Link>

        <Link
          href="/admin/payments"
          className="border border-white/10 bg-[#14151C] p-5 hover:border-[#EA4335]"
        >
          <CreditCard className="h-5 w-5 text-[#EA4335]" />
          <h2 className="mt-3 font-display text-sm font-bold text-white">
            Payments &amp; Reconciliation
          </h2>
          <p className="mt-1 text-xs text-white/55">
            Review Razorpay test/live payments, manual UPI UTRs, and refunds.
          </p>
        </Link>
      </div>
    </div>
  );
}
