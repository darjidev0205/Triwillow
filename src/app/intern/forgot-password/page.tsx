"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, Mail, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand/brand-logo";
import { brandConfig } from "@/config/brand";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";

export default function InternForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [sent, setSent] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/intern/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Unable to send recovery email.");
        return;
      }
      setSent(true);
      toast.success("If an eligible account exists, instructions have been sent.");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-white">
      <div className="grid h-1 w-full grid-cols-4">
        <div className="bg-[#EA4335]" />
        <div className="bg-[#4285F4]" />
        <div className="bg-[#34A853]" />
        <div className="bg-[#FBBC05]" />
      </div>

      <div className="mx-auto flex min-h-[calc(100vh-4px)] max-w-5xl flex-col justify-between px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between">
          <BrandLogo variant="dark" size="sm" href="/" />
          <Link
            href="/intern/login"
            className="text-xs font-semibold text-white/70 hover:text-white"
          >
            ← Back to Intern Sign In
          </Link>
        </div>

        <main className="my-10 flex items-center justify-center">
          <div className="w-full max-w-md">
            <GeometricCard accentColor="#4285F4" surface="dark" cut={24} interactive={false}>
              <div className="p-6 sm:p-8">
                <div className="inline-flex items-center gap-2 border border-[#4285F4]/35 bg-[#4285F4]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#60A5FA]">
                  <Mail className="h-3.5 w-3.5" /> Portal Account Recovery
                </div>

                <h1 className="mt-4 font-display text-2xl font-extrabold text-white">
                  Forgot Portal Password
                </h1>
                <p className="mt-1.5 text-sm text-white/60">
                  Enter your administrator-approved email address to receive a secure recovery or activation link.
                </p>

                {sent ? (
                  <div className="mt-6 border border-[#34A853]/35 bg-[#34A853]/10 p-4 text-xs text-white/85">
                    <div className="flex items-center gap-2 font-bold text-[#34A853]">
                      <CheckCircle2 className="h-4 w-4" /> Check Your Inbox
                    </div>
                    <p className="mt-1.5 text-white/70">
                      If an eligible intern account exists for that email address, we have sent a single-use recovery link via email.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    <div>
                      <label
                        htmlFor="forgot-email"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/75"
                      >
                        Registered Email Address
                      </label>
                      <input
                        id="forgot-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="h-11 w-full border border-white/15 bg-[#0B0E14] px-3.5 text-sm text-white focus:border-[#4285F4] focus:outline-none"
                      />
                    </div>

                    <TriwiilowButton
                      type="submit"
                      variant="primary"
                      size="lg"
                      fullWidth
                      arrow="right"
                      disabled={busy}
                    >
                      {busy ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Sending Recovery Link...
                        </>
                      ) : (
                        "Send Recovery Link"
                      )}
                    </TriwiilowButton>
                  </form>
                )}
              </div>
            </GeometricCard>
          </div>
        </main>

        <footer className="text-center text-xs text-white/45">
          {brandConfig.legalName} • Secure Email Recovery
        </footer>
      </div>
    </div>
  );
}
