"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand/brand-logo";
import { brandConfig } from "@/config/brand";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";

function ResetPasswordInner() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";

  const [verifying, setVerifying] = React.useState(Boolean(token));
  const [verifyError, setVerifyError] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const strengthScore =
    (password.length >= 8 ? 1 : 0) +
    (/[A-Z]/.test(password) ? 1 : 0) +
    (/[0-9]/.test(password) ? 1 : 0) +
    (/[^A-Za-z0-9]/.test(password) ? 1 : 0);

  React.useEffect(() => {
    if (!token) {
      setVerifyError("Missing password reset token.");
      setVerifying(false);
      return;
    }

    let cancelled = false;
    setVerifying(true);
    fetch(`/api/intern/reset-password/verify?token=${encodeURIComponent(token)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok || !data.valid) {
          setVerifyError(data.error || "Invalid or expired password reset link.");
        }
      })
      .catch(() => {
        if (!cancelled) setVerifyError("Unable to verify password reset link.");
      })
      .finally(() => {
        if (!cancelled) setVerifying(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/intern/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          password,
          confirm_password: confirm,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update password.");
        return;
      }
      toast.success("Password updated! Sign in with your new password.");
      router.push(data.redirectTo || "/intern/login");
      router.refresh();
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
            Sign In
          </Link>
        </div>

        <main className="my-10 flex items-center justify-center">
          <div className="w-full max-w-md">
            <GeometricCard accentColor="#34A853" surface="dark" cut={24} interactive={false}>
              <div className="p-6 sm:p-8">
                <div className="inline-flex items-center gap-2 border border-[#34A853]/35 bg-[#34A853]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#34A853]">
                  <KeyRound className="h-3.5 w-3.5" /> Secure Recovery
                </div>

                <h1 className="mt-4 font-display text-2xl font-extrabold text-white">
                  Reset Your Password
                </h1>

                {verifying ? (
                  <div className="mt-8 flex items-center gap-3 text-sm text-white/70">
                    <Loader2 className="h-4 w-4 animate-spin text-[#4285F4]" />
                    Verifying reset link...
                  </div>
                ) : verifyError ? (
                  <div className="mt-6 space-y-4">
                    <div className="border border-[#EA4335]/40 bg-[#EA4335]/10 p-4 text-xs text-[#FCA5A5]">
                      <div className="flex items-center gap-2 font-bold">
                        <AlertTriangle className="h-4 w-4" /> Invalid Reset Link
                      </div>
                      <p className="mt-1">{verifyError}</p>
                    </div>
                    <Link
                      href="/intern/forgot-password"
                      className="inline-block text-xs font-semibold text-[#4285F4] hover:underline"
                    >
                      Request a new recovery link →
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    <div>
                      <label
                        htmlFor="reset-password"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/75"
                      >
                        New Password
                      </label>
                      <div className="relative">
                        <input
                          id="reset-password"
                          type={showPassword ? "text" : "password"}
                          required
                          minLength={8}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Min 8 chars, 1 uppercase, 1 number"
                          className="h-11 w-full border border-white/15 bg-[#0B0E14] px-3.5 pr-10 text-sm text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute top-1/2 right-3 -translate-y-1/2 text-white/50 hover:text-white"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      {password.length > 0 && (
                        <div className="mt-2 flex items-center gap-2">
                          <div className="grid flex-1 grid-cols-4 gap-1">
                            {[1, 2, 3, 4].map((lvl) => (
                              <div
                                key={lvl}
                                className={`h-1 ${
                                  strengthScore >= lvl
                                    ? strengthScore >= 3
                                      ? "bg-[#34A853]"
                                      : "bg-[#FBBC05]"
                                    : "bg-white/15"
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-[10px] font-bold uppercase text-white/60">
                            {strengthScore <= 1 ? "Weak" : strengthScore === 2 ? "Fair" : strengthScore === 3 ? "Good" : "Strong"}
                          </span>
                        </div>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="reset-confirm"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/75"
                      >
                        Confirm Password
                      </label>
                      <input
                        id="reset-confirm"
                        type={showPassword ? "text" : "password"}
                        required
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        placeholder="Repeat new password"
                        className="h-11 w-full border border-white/15 bg-[#0B0E14] px-3.5 text-sm text-white"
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
                          <Loader2 className="h-4 w-4 animate-spin" /> Updating Password...
                        </>
                      ) : (
                        "Update Password"
                      )}
                    </TriwiilowButton>
                  </form>
                )}
              </div>
            </GeometricCard>
          </div>
        </main>

        <footer className="text-center text-xs text-white/45">
          {brandConfig.legalName} • Single-use expiring recovery link
        </footer>
      </div>
    </div>
  );
}

export default function InternResetPasswordPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-[#0B0E14]" />}>
      <ResetPasswordInner />
    </React.Suspense>
  );
}
