"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Loader2, KeyRound, CheckCircle2, AlertTriangle, Eye, EyeOff } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { brandConfig } from "@/config/brand";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";

interface CandidatePreview {
  full_name: string;
  email: string;
  intern_id: string | null;
  domain_name: string;
  duration_days: number;
  start_date: string;
  end_date: string;
}

function ActivateInner() {
  const router = useRouter();
  const params = useSearchParams();
  const initialToken = params.get("token") ?? "";

  const [token, setToken] = React.useState(initialToken);
  const [verifying, setVerifying] = React.useState(Boolean(initialToken));
  const [verifyError, setVerifyError] = React.useState("");
  const [candidate, setCandidate] = React.useState<CandidatePreview | null>(null);
  const [purpose, setPurpose] = React.useState("intern_activation");

  const [email, setEmail] = React.useState("");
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
    if (!initialToken) {
      setVerifying(false);
      return;
    }

    let cancelled = false;
    setVerifying(true);
    fetch(`/api/intern/activate/verify?token=${encodeURIComponent(initialToken)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok || !data.valid) {
          setVerifyError(data.error || "This activation link is invalid or expired.");
        } else {
          setCandidate(data.candidate ?? null);
          setPurpose(data.purpose ?? "intern_activation");
          if (data.candidate?.email) {
            setEmail(data.candidate.email);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setVerifyError("Unable to verify activation link.");
      })
      .finally(() => {
        if (!cancelled) setVerifying(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialToken]);

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/intern/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          email: email.trim(),
          password,
          confirm_password: confirm,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Activation failed.");
        return;
      }

      toast.success("Account activated! Redirecting to your Intern Dashboard...");
      router.push(data.redirectTo || "/intern/dashboard");
      router.refresh();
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
          <Link href="/intern/login" className="text-xs font-semibold text-[#4285F4] hover:underline">
            Already activated? Sign In →
          </Link>
        </div>

        <main className="my-10 flex items-center justify-center">
          <div className="w-full max-w-md">
            <GeometricCard accentColor="#34A853" surface="dark" cut={24} interactive={false}>
              <div className="p-6 sm:p-8">
                <div className="inline-flex items-center gap-2 border border-[#34A853]/35 bg-[#34A853]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#34A853]">
                  <KeyRound className="h-3.5 w-3.5" />
                  {purpose === "password_reset" ? "Reset Portal Password" : "Email Verification & Activation"}
                </div>

                <h1 className="mt-4 font-display text-2xl font-extrabold text-white">
                  {purpose === "password_reset"
                    ? "Create New Portal Password"
                    : "Activate Your Intern Account"}
                </h1>

                {verifying ? (
                  <div className="flex items-center gap-2 py-10 text-sm text-white/70">
                    <Loader2 className="h-4 w-4 animate-spin text-[#4285F4]" />
                    Verifying single-use activation token...
                  </div>
                ) : verifyError ? (
                  <div className="mt-5 space-y-4">
                    <div className="flex items-start gap-2 border border-[#EA4335]/40 bg-[#EA4335]/10 p-4 text-xs text-[#FCA5A5]">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#EA4335]" />
                      <span>{verifyError}</span>
                    </div>
                    <TriwiilowButton href="/intern/login" variant="secondary" fullWidth tone="dark">
                      Go to Intern Sign In
                    </TriwiilowButton>
                  </div>
                ) : (
                  <>
                    {candidate && (
                      <div className="mt-4 border border-white/10 bg-[#0B0E14] p-4 text-xs">
                        <p className="flex items-center gap-1.5 font-bold text-[#34A853]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Authorized Candidate Verified
                        </p>
                        <div className="mt-2 space-y-1 text-white/75">
                          <p>
                            <span className="text-white/45">Name:</span>{" "}
                            <strong className="text-white">{candidate.full_name}</strong>
                          </p>
                          <p>
                            <span className="text-white/45">Intern ID:</span>{" "}
                            <strong className="font-mono text-[#60A5FA]">
                              {candidate.intern_id}
                            </strong>
                          </p>
                          <p>
                            <span className="text-white/45">Track:</span>{" "}
                            <strong className="text-white">{candidate.domain_name}</strong> (
                            {candidate.duration_days} Days)
                          </p>
                        </div>
                      </div>
                    )}

                    <form onSubmit={handleActivate} className="mt-5 space-y-4">
                      {!initialToken && (
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/75">
                            Activation Token
                          </label>
                          <input
                            required
                            value={token}
                            onChange={(e) => setToken(e.target.value)}
                            placeholder="Paste secure token from invitation email"
                            className="h-11 w-full border border-white/15 bg-[#0B0E14] px-3.5 font-mono text-xs text-white"
                          />
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="activate-email"
                          className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/75"
                        >
                          Confirm Registered Email Address
                        </label>
                        <input
                          id="activate-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="student@example.com"
                          className="h-11 w-full border border-white/15 bg-[#0B0E14] px-3.5 text-sm text-white"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="activate-password"
                          className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/75"
                        >
                          New Password
                        </label>
                        <div className="relative">
                          <input
                            id="activate-password"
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
                          htmlFor="activate-confirm"
                          className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/75"
                        >
                          Confirm New Password
                        </label>
                        <input
                          id="activate-confirm"
                          type={showPassword ? "text" : "password"}
                          required
                          value={confirm}
                          onChange={(e) => setConfirm(e.target.value)}
                          placeholder="Repeat password"
                          className="h-11 w-full border border-white/15 bg-[#0B0E14] px-3.5 text-sm text-white"
                        />
                      </div>

                      <div className="pt-2">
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
                              <Loader2 className="h-4 w-4 animate-spin" /> Activating Account...
                            </>
                          ) : (
                            "Activate Account"
                          )}
                        </TriwiilowButton>
                      </div>
                    </form>
                  </>
                )}
              </div>
            </GeometricCard>
          </div>
        </main>

        <footer className="text-center text-xs text-white/45">
          {brandConfig.legalName} • Single-use expiring verification link
        </footer>
      </div>
    </div>
  );
}

export default function InternActivatePage() {
  return (
    <React.Suspense
      fallback={<div className="min-h-screen bg-[#0B0E14]" />}
    >
      <ActivateInner />
    </React.Suspense>
  );
}
