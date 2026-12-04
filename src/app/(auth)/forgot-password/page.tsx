"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { forgotPasswordSchema } from "@/validators/auth";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { z } from "zod";

type FormValues = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = React.useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = async (values: FormValues) => {
    if (!isSupabaseConfigured()) {
      toast.error("Supabase is not configured.");
      return;
    }
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
    toast.success("Password reset link sent if an account exists.");
  };

  return (
    <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white p-8 text-[#171717]">
      <h1 className="font-display text-2xl font-bold">Forgot Password</h1>
      <p className="mt-1 text-sm text-[#666666]">
        Enter your account email and we will send you a password recovery link.
      </p>
      {sent ? (
        <div className="mt-6 rounded-xl border border-[#34A853]/30 bg-[#34A853]/5 p-4 text-sm text-[#137333]">
          Recovery instructions have been sent. Check your inbox and spam folder.
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address</Label>
            <Input id="email" type="email" {...register("email")} />
            {errors.email && <p className="text-xs text-[#EA4335]">{errors.email.message}</p>}
          </div>
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Sending..." : "Send Reset Link"}
          </Button>
        </form>
      )}
      <p className="mt-5 text-center text-xs text-[#666666]">
        <Link href="/login" className="font-semibold text-[#171717] hover:underline">
          ← Back to Sign In
        </Link>
      </p>
    </div>
  );
}
