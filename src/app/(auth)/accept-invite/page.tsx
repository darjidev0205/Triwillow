"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ShieldCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

function AcceptInviteInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/accept-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Could not accept invitation.");
        return;
      }
      toast.success("Administrator account activated! Please sign in.");
      router.push("/login?next=/admin");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white p-8 text-[#171717]">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase text-[#34A853]">
        <ShieldCheck className="h-4 w-4" /> Admin Onboarding
      </div>
      <h1 className="mt-2 font-display text-2xl font-bold">Accept Administrator Invitation</h1>
      <p className="mt-1 text-sm text-[#666666]">
        Set a strong password to activate your assigned administrator role.
      </p>

      <form onSubmit={handleAccept} className="mt-6 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="password">New Password *</Label>
          <Input
            id="password"
            type="password"
            required
            placeholder="Min 8 chars, 1 uppercase, 1 number"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirm">Confirm Password *</Label>
          <Input
            id="confirm"
            type="password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting || !token}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Activating...
            </>
          ) : (
            "Activate Administrator Account"
          )}
        </Button>
      </form>
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <React.Suspense fallback={<div className="h-80 w-full max-w-md animate-pulse rounded-2xl bg-white/10" />}>
      <AcceptInviteInner />
    </React.Suspense>
  );
}
