"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";

export function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Verification link copied.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy link.");
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className="inline-flex items-center gap-1.5 border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white hover:border-[#4285F4]"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-[#34A853]" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied!" : "Copy Verification Link"}
    </button>
  );
}
