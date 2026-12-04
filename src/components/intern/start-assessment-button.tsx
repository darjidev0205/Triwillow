"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlayCircle } from "lucide-react";
import { toast } from "sonner";

export function StartAssessmentButton({
  assessmentId,
  activeAttemptId,
}: {
  assessmentId: string;
  activeAttemptId: string | null;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleStart() {
    if (activeAttemptId) {
      router.push(`/intern/assessment/${assessmentId}/attempt?attemptId=${activeAttemptId}`);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/intern/assessments/${assessmentId}/start`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Unable to start assessment.");
        return;
      }
      router.push(`/intern/assessment/${assessmentId}/attempt?attemptId=${data.attempt.id}`);
    } catch {
      toast.error("Network error starting assessment.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleStart}
      disabled={loading}
      className="inline-flex items-center gap-2 bg-[#4285F4] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#3367D6] disabled:opacity-50"
    >
      <PlayCircle className="h-4 w-4" />
      {loading
        ? "Preparing Assessment..."
        : activeAttemptId
        ? "Resume Active Attempt"
        : "Start Final Assessment"}
    </button>
  );
}
