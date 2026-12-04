"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, ShieldAlert, Eye, EyeOff } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!isSupabaseConfigured()) {
      setErrorMsg("Supabase environment variables are not configured.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        setErrorMsg("Unable to sign in. Verify your administrator credentials.");
        return;
      }

      const res = await fetch("/api/auth/post-login", { method: "POST" });
      const data = await res.json();

      if (!res.ok || data.accountType !== "admin") {
        await supabase.auth.signOut();
        setErrorMsg("Access denied. Administrator role permissions are required.");
        return;
      }

      toast.success("Administrator session verified.");
      router.push(data.redirectTo || "/admin/dashboard");
      router.refresh();
    } catch {
      setErrorMsg("Authentication request failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <GeometricCard accentColor="#EA4335" surface="dark" cut={24} interactive={false}>
        <div className="p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 border border-[#EA4335]/35 bg-[#EA4335]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#EA4335]">
            <ShieldAlert className="h-3.5 w-3.5" />
            Super Admin Console
          </div>

          <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-white">
            Triwiilow Admin Sign In
          </h1>
          <p className="mt-1.5 text-sm text-white/60">
            Role-protected access for Super Administrators and authorized program operations staff.
          </p>

          {errorMsg && (
            <div className="mt-5 border border-[#EA4335]/40 bg-[#EA4335]/10 px-3.5 py-2.5 text-xs font-medium text-[#FCA5A5]">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                Administrator Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                placeholder="admin@triwiilow.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex h-11 w-full border border-white/15 bg-[#0B0E14] px-3.5 text-sm text-white placeholder:text-white/35 focus:border-[#4285F4] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="admin-password" className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-[#4285F4] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••••••"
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
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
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
                    <Loader2 className="h-4 w-4 animate-spin" /> Verifying Credentials...
                  </>
                ) : (
                  "Sign In to Admin Portal"
                )}
              </TriwiilowButton>
            </div>
          </form>

          <p className="mt-5 text-center text-xs text-white/45">
            All login sessions and administrative actions are written to immutable audit logs.
          </p>
        </div>
      </GeometricCard>
    </div>
  );
}
