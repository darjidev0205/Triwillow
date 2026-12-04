"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { KeyRound, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function MandatoryPasswordChangePage() {
  const router = useRouter();
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error("Passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/intern/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Failed to update password.");
        return;
      }
      toast.success("Password updated! Portal unlocked.");
      router.push(d.redirectTo || "/dashboard");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B0D12] px-4 py-12">
      <div className="mb-6">
        <BrandLogo variant="dark" size="md" href="/" />
      </div>
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white p-8 text-[#171717]">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase text-[#EA4335]">
          <KeyRound className="h-4 w-4" /> Security Action Required
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold">Change Your Password</h1>
        <p className="mt-1 text-sm text-[#666666]">
          First-time password setup is required before accessing projects, submissions, or
          certificates.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="new_pw">New Password *</Label>
            <Input
              id="new_pw"
              type="password"
              required
              placeholder="Min 8 chars, 1 uppercase, 1 number"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm_pw">Confirm New Password *</Label>
            <Input
              id="confirm_pw"
              type="password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Updating...
              </>
            ) : (
              "Set Password & Unlock Portal"
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
