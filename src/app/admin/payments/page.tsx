import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminPaymentsClient } from "@/components/admin/payments-client";

export default async function AdminPaymentsPage() {
  await requirePermission("enquiries.manage");
  const admin = createAdminSupabaseClient();

  const { data: txs } = await admin
    .from("payment_transactions")
    .select("*, application:applications(reference_id, applicant_name, applicant_email)")
    .order("created_at", { ascending: false })
    .limit(150);

  const paidRevenue = (txs ?? [])
    .filter((t) => t.status === "paid")
    .reduce((sum, t) => sum + (t.amount_paise || 0), 0);

  const failedCount = (txs ?? []).filter((t) => t.status === "failed").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Payments & Refunds</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Server-verified Razorpay transactions, failed attempts, and refund reconciliation.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#666666]">Verified Revenue</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#34A853]">
            ₹{(paidRevenue / 100).toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#666666]">Total Transactions</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#171717]">{txs?.length ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#666666]">Failed Payments</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#EA4335]">{failedCount}</p>
        </div>
      </div>

      <AdminPaymentsClient
        transactions={(txs ?? []).map((t) => ({
          ...t,
          application: t.application as unknown as {
            reference_id: string | null;
            applicant_name: string | null;
            applicant_email: string | null;
          } | null,
        }))}
      />
    </div>
  );
}
