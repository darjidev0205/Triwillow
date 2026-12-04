"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

interface TxRow {
  id: string;
  gateway_payment_id: string | null;
  amount_paise: number;
  status: string;
  verified_via: string | null;
  created_at: string;
  application?: { reference_id: string | null; applicant_name: string | null; applicant_email: string | null } | null;
}

export function AdminPaymentsClient({ transactions }: { transactions: TxRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const issueRefund = async (txId: string) => {
    const reason = window.prompt("Enter documented reason for refund (min 5 chars):");
    if (!reason || reason.trim().length < 5) return;
    setBusyId(txId);
    try {
      const res = await fetch("/api/admin/payments/refund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transaction_id: txId, reason: reason.trim() }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Refund failed.");
        return;
      }
      toast.success(`Refund processed (${d.refundId})`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  if (transactions.length === 0) {
    return <EmptyState title="No payment transactions yet" description="Razorpay transactions and webhooks will be logged here." />;
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-xs uppercase text-[#666666]">
          <tr>
            <th className="px-4 py-3">Applicant / Ref</th>
            <th className="px-4 py-3">Payment ID</th>
            <th className="px-4 py-3">Amount</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Verified Via</th>
            <th className="px-4 py-3">Date</th>
            <th className="px-4 py-3">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E5E7EB]">
          {transactions.map((tx) => (
            <tr key={tx.id}>
              <td className="px-4 py-3">
                <p className="font-semibold text-[#171717]">{tx.application?.applicant_name || "—"}</p>
                <p className="font-mono text-[11px] text-[#4285F4]">{tx.application?.reference_id}</p>
              </td>
              <td className="px-4 py-3 font-mono text-xs text-[#666666]">{tx.gateway_payment_id || "—"}</td>
              <td className="px-4 py-3 font-bold text-[#171717]">₹{(tx.amount_paise / 100).toLocaleString("en-IN")}</td>
              <td className="px-4 py-3">
                <Badge variant={tx.status === "paid" ? "green" : tx.status === "failed" ? "red" : "neutral"} className="capitalize">
                  {tx.status}
                </Badge>
              </td>
              <td className="px-4 py-3 text-xs text-[#666666]">{tx.verified_via || "—"}</td>
              <td className="px-4 py-3 text-xs text-[#666666]">{formatDate(tx.created_at)}</td>
              <td className="px-4 py-3">
                {tx.status === "paid" && tx.gateway_payment_id && (
                  <Button variant="outline" size="sm" disabled={busyId === tx.id} onClick={() => issueRefund(tx.id)}>
                    <RotateCcw className="h-3.5 w-3.5" /> Refund
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
