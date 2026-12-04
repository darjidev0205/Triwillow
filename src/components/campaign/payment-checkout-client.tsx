"use client";

import * as React from "react";
import Script from "next/script";
import { toast } from "sonner";
import { CheckCircle2, CreditCard, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function PaymentCheckoutClient({
  inviteToken,
  amountPaise,
  applicantName,
  programTitle,
}: {
  inviteToken: string;
  amountPaise: number;
  applicantName: string;
  programTitle: string;
}) {
  const [loading, setLoading] = React.useState(false);
  const [completedInternId, setCompletedInternId] = React.useState<string | null>(null);

  const startPayment = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invite_token: inviteToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not initiate payment order.");
        setLoading(false);
        return;
      }

      if (data.zeroFeeActivated) {
        setCompletedInternId(data.internId);
        toast.success("Account provisioned cleanly!");
        setLoading(false);
        return;
      }

      if (!window.Razorpay) {
        toast.error("Razorpay checkout script failed to load. Refresh and retry.");
        setLoading(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: data.razorpayKeyId,
        amount: data.amountPaise,
        currency: data.currency,
        name: "Triwiilow",
        description: programTitle,
        order_id: data.orderId,
        prefill: {
          name: data.applicantName,
          email: data.applicantEmail,
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(response),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) {
            toast.error(verifyData.error || "Payment verification failed.");
            return;
          }
          setCompletedInternId(verifyData.internId);
          toast.success("Payment verified & Intern account provisioned!");
        },
        modal: {
          ondismiss: () => setLoading(false),
        },
      });
      rzp.open();
    } catch {
      toast.error("Payment initialization failed.");
      setLoading(false);
    }
  };

  if (completedInternId) {
    return (
      <div className="rounded-2xl border border-[#34A853]/30 bg-[#34A853]/5 p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-[#34A853]" />
        <h2 className="mt-3 font-display text-xl font-bold text-[#171717]">
          Payment Verified & Account Provisioned
        </h2>
        <p className="mt-2 text-sm text-[#666666]">
          Your Intern ID is <strong className="font-mono text-[#171717]">{completedInternId}</strong>.
          Check your email for your secure single-use activation link to set your password.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4 text-sm">
        <p className="text-xs text-[#666666]">Approved Applicant</p>
        <p className="font-bold text-[#171717]">{applicantName}</p>
        <p className="mt-2 text-xs text-[#666666]">Program Fee</p>
        <p className="font-display text-2xl font-extrabold text-[#171717]">
          {amountPaise === 0 ? "₹0 (Fee Waiver)" : `₹${(amountPaise / 100).toLocaleString("en-IN")}`}
        </p>
      </div>

      <Button type="button" variant="primary" size="lg" className="w-full" onClick={startPayment} disabled={loading}>
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Processing...
          </>
        ) : (
          <>
            <CreditCard className="h-4 w-4" />{" "}
            {amountPaise === 0 ? "Complete Zero-Fee Activation" : "Pay Securely with Razorpay"}
          </>
        )}
      </Button>

      <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#666666]">
        <ShieldCheck className="h-3.5 w-3.5 text-[#34A853]" />
        Server-verified signature & webhook reconciliation
      </p>
    </div>
  );
}
