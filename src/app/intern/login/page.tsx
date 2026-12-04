"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { brandConfig } from "@/config/brand";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";

export default function InternLoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [rememberMe, setRememberMe] = React.useState(true);
  const [showPassword, setShowPassword] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setBusy(true);

    try {
      const res = await fetch("/api/intern/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          remember_me: rememberMe,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          data.error ||
            "Unable to sign in. Please check your credentials or contact your program administrator."
        );
        return;
      }

      toast.success("Signed in to Triwiilow Intern Portal.");
      router.push(data.redirectTo || "/intern/dashboard");
      router.refresh();
    } catch {
      setErrorMsg(
        "Unable to sign in. Please check your credentials or contact your program administrator."
      );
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
          <span className="border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white/75">
            Private Intern Portal
          </span>
        </div>

        <main className="my-10 flex items-center justify-center">
          <div className="w-full max-w-md">
            <GeometricCard accentColor="#4285F4" surface="dark" cut={24} interactive={false}>
              <div className="p-6 sm:p-8">
                <div className="inline-flex items-center gap-2 border border-[#4285F4]/35 bg-[#4285F4]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#60A5FA]">
                  <LockKeyhole className="h-3.5 w-3.5" /> Authorized Candidates Only
                </div>

                <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-white">
                  Intern Portal Sign In
                </h1>
                <p className="mt-1.5 text-sm text-white/60">
                  Enter your administrator-approved email address and portal password.
                </p>

                {errorMsg && (
                  <div
                    role="alert"
                    className="mt-5 border border-[#EA4335]/40 bg-[#EA4335]/10 px-3.5 py-2.5 text-xs font-medium text-[#FCA5A5]"
                  >
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="intern-email"
                      className="block text-xs font-semibold uppercase tracking-wider text-white/75"
                    >
                      Registered Email Address
                    </label>
                    <input
                      id="intern-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="flex h-11 w-full border border-white/15 bg-[#0B0E14] px-3.5 text-sm text-white placeholder:text-white/35 focus:border-[#4285F4] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="intern-password"
                        className="block text-xs font-semibold uppercase tracking-wider text-white/75"
                      >
                        Password
                      </label>
                      <Link
                        href="/intern/forgot-password"
                        className="text-xs font-medium text-[#4285F4] hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className="relative">
                      <input
                        id="intern-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        required
                        autoComplete="current-password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="flex h-11 w-full border border-white/15 bg-[#0B0E14] px-3.5 pr-10 text-sm text-white placeholder:text-white/35 focus:border-[#4285F4] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-white/70">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    Remember me on this device
                  </label>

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
                          <Loader2 className="h-4 w-4 animate-spin" /> Verifying Access...
                        </>
                      ) : (
                        "Access Intern Portal"
                      )}
                    </TriwiilowButton>
                  </div>
                </form>

                <div className="mt-6 border border-white/10 bg-[#0B0E14] p-3.5 text-xs leading-relaxed text-white/60">
                  <p className="flex items-center gap-1.5 font-semibold text-white/85">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#34A853]" /> Invitation Required
                  </p>
                  <p className="mt-1">
                    Only administrator-approved email addresses can sign in. If you were approved
                    recently, open the activation link in your inbox first or contact{" "}
                    <span className="text-white">{brandConfig.contact.supportEmail}</span>.
                  </p>
                </div>
              </div>
            </GeometricCard>
          </div>
        </main>

        <footer className="text-center text-xs text-white/45">
          {brandConfig.legalName} • Private Invitation-Only Intern Workspace
        </footer>
      </div>
    </div>
  );
}
