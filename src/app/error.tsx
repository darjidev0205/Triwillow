"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application boundary error:", error.digest || error.message);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FFFFFF] px-4 text-center">
      <p className="font-mono text-sm font-bold text-[#EA4335]">APPLICATION ERROR</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-[#171717]">
        Something unexpected occurred
      </h1>
      <p className="mt-3 max-w-md text-sm text-[#666666]">
        An internal error occurred while loading this page. No sensitive data was exposed.
      </p>
      <div className="mt-6 flex gap-3">
        <Button variant="primary" onClick={reset}>
          Try Again
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">Go Home</Link>
        </Button>
      </div>
    </div>
  );
}
