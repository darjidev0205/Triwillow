"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Lock, Mail, Smartphone, Info } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { loginSchema, type LoginFormValues } from "@/validators/auth";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";

  const [mode, setMode] = React.useState<"otp" | "password" | "sms">("otp");
  const [otpEmail, setOtpEmail] = React.useState("");
  const [otpSent, setOtpSent] = React.useState(false);
  const [otpCode, setOtpCode] = React.useState("");
  const [otpBusy, setOtpBusy] = React.useState(false);
  const [mobileNumber, setMobileNumber] = React.useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onPasswordSubmit = async (values: LoginFormValues) => {
    if (!isSupabaseConfigured()) {
      toast.error("Supabase is not configured. Use Email OTP verification or add Supabase keys.");
      return;
    }

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    const res = await fetch("/api/auth/post-login", { method: "POST" });
    const meta = res.ok ? await res.json() : { redirectTo: "/dashboard" };
    const safeNext =
      nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
        ? nextParam
        : meta.redirectTo;

    toast.success("Signed in successfully.");
    router.push(safeNext);
    router.refresh();
  };

  const handleSendLoginOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpBusy(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: "email",
          target: otpEmail,
          purpose: "login",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not send OTP.");
        return;
      }
      setOtpSent(true);
      toast.success(`6-digit OTP sent to ${otpEmail}`);
    } finally {
      setOtpBusy(false);
    }
  };

  const handleVerifyLoginOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpBusy(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: otpEmail,
          purpose: "login",
          code: otpCode.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "OTP verification failed.");
        return;
      }

      if (!data.supabaseConfigured) {
        toast.success(data.message || "Email OTP verified via Resend!");
        return;
      }

      const safeNext =
        nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
          ? nextParam
          : data.redirectTo || "/dashboard";
      toast.success("OTP verified! Signed in.");
      router.push(safeNext);
      router.refresh();
    } finally {
      setOtpBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    const origin = window.location.origin;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${origin}/auth/callback${nextParam ? `?next=${encodeURIComponent(nextParam)}` : ""}`,
      },
    });
  };

  return (
    <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white p-7 text-[#171717] shadow-2xl sm:p-8">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4285F4]">
        <Lock className="h-3.5 w-3.5" /> Secure Portal Access
      </div>
      <h1 className="mt-2 font-display text-2xl font-extrabold text-[#171717]">
        Sign In to Your Account
      </h1>
      <p className="mt-1 text-sm text-[#666666]">
        Verify with Email OTP via Resend or sign in with your password.
      </p>

      {/* Sign-In Mode Tabs */}
      <div className="mt-5 grid grid-cols-3 gap-1.5 rounded-xl bg-[#F8F9FA] p-1 border border-[#E5E7EB]">
        <button
          type="button"
          onClick={() => setMode("otp")}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold cursor-pointer ${
            mode === "otp" ? "bg-[#171717] text-white" : "text-[#666666] hover:text-[#171717]"
          }`}
        >
          <Mail className="h-3.5 w-3.5" /> Email OTP
        </button>
        <button
          type="button"
          onClick={() => setMode("password")}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold cursor-pointer ${
            mode === "password" ? "bg-[#171717] text-white" : "text-[#666666] hover:text-[#171717]"
          }`}
        >
          <Lock className="h-3.5 w-3.5" /> Password
        </button>
        <button
          type="button"
          onClick={() => setMode("sms")}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold cursor-pointer ${
            mode === "sms" ? "bg-[#171717] text-white" : "text-[#666666] hover:text-[#171717]"
          }`}
        >
          <Smartphone className="h-3.5 w-3.5" /> Mobile OTP
        </button>
      </div>

      {mode === "otp" && (
        <div className="mt-5">
          {!otpSent ? (
            <form onSubmit={handleSendLoginOtp} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="otp_email">Email Address</Label>
                <Input
                  id="otp_email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={otpEmail}
                  onChange={(e) => setOtpEmail(e.target.value)}
                />
              </div>
              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={otpBusy}>
                {otpBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Sending OTP...
                  </>
                ) : (
                  "Send 6-Digit Email OTP"
                )}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyLoginOtp} className="space-y-4">
              <p className="text-xs text-[#666666]">
                Code sent to <strong className="text-[#171717]">{otpEmail}</strong>.{" "}
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtpCode("");
                  }}
                  className="font-semibold text-[#4285F4] hover:underline"
                >
                  Change email
                </button>
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="login_otp_code">6-Digit OTP</Label>
                <Input
                  id="login_otp_code"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  placeholder="123456"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="text-center font-mono text-xl font-bold tracking-[0.4em]"
                />
              </div>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={otpBusy || otpCode.length !== 6}
              >
                {otpBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Verifying...
                  </>
                ) : (
                  "Verify OTP & Sign In"
                )}
              </Button>
            </form>
          )}
        </div>
      )}

      {mode === "password" && (
        <form onSubmit={handleSubmit(onPasswordSubmit)} className="mt-5 space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address</Label>
            <Input id="email" type="email" placeholder="you@example.com" {...register("email")} />
            {errors.email && <p className="text-xs text-[#EA4335]">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link href="/forgot-password" className="text-xs font-medium text-[#4285F4] hover:underline">
                Forgot password?
              </Link>
            </div>
            <Input id="password" type="password" placeholder="••••••••" {...register("password")} />
            {errors.password && <p className="text-xs text-[#EA4335]">{errors.password.message}</p>}
          </div>

          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Signing In...
              </>
            ) : (
              "Sign In with Password"
            )}
          </Button>
        </form>
      )}

      {mode === "sms" && (
        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-[#FBBC05]/40 bg-[#FBBC05]/10 p-4 text-xs leading-relaxed text-[#171717]">
            <p className="flex items-center gap-1.5 font-bold text-[#9a6700]">
              <Info className="h-4 w-4 shrink-0" /> SMS Gateway Required for Mobile OTP
            </p>
            <p className="mt-1.5 text-[#374151]">
              Resend delivers <strong>Email OTPs</strong> only and does not send SMS messages. To
              enable Mobile SMS OTP, connect an SMS provider (Twilio, MSG91, or Supabase Phone
              Auth). Meanwhile, please use the <strong>Email OTP</strong> tab above.
            </p>
          </div>
          <div className="space-y-1.5 opacity-60">
            <Label htmlFor="mobile_otp_num">Mobile Number</Label>
            <Input
              id="mobile_otp_num"
              disabled
              placeholder="+91 98765 43210"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
            />
          </div>
          <Button type="button" variant="outline" className="w-full" onClick={() => setMode("otp")}>
            Switch to Email OTP
          </Button>
        </div>
      )}

      {googleEnabled && (
        <>
          <div className="my-5 flex items-center gap-3 text-xs text-[#666666]">
            <div className="h-px flex-1 bg-[#E5E7EB]" />
            <span>OR</span>
            <div className="h-px flex-1 bg-[#E5E7EB]" />
          </div>
          <Button type="button" variant="outline" size="lg" className="w-full" onClick={handleGoogleLogin}>
            Continue with Google
          </Button>
        </>
      )}

      <p className="mt-6 text-center text-xs text-[#666666]">
        Interns must sign in via{" "}
        <Link href="/intern/login" className="font-semibold text-[#171717] hover:underline">
          Intern Portal (Intern ID)
        </Link>
        . Public registration is closed.
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={<div className="h-96 w-full max-w-md animate-pulse rounded-2xl bg-white/10" />}>
      <LoginFormInner />
    </React.Suspense>
  );
}
