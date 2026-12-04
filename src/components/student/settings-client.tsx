"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Profile } from "@/types/database";

export function StudentSettingsClient({ profile }: { profile: Profile }) {
  const [publicName, setPublicName] = React.useState(profile.consent_certificate_public_name);
  const [saving, setSaving] = React.useState(false);

  const savePrivacy = async () => {
    setSaving(true);
    const res = await fetch("/api/student/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: profile.full_name,
        consent_certificate_public_name: publicName,
      }),
    });
    setSaving(false);
    if (res.ok) toast.success("Privacy preference updated.");
    else toast.error("Failed to save preference.");
  };

  const requestDeletion = async () => {
    const res = await fetch("/api/student/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "request_deletion" }),
    });
    if (res.ok) {
      toast.success("Account deletion request logged for review.");
    } else {
      toast.error("Unable to submit deletion request.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <h2 className="font-display text-lg font-bold text-[#171717]">
          Certificate Verification Privacy
        </h2>
        <p className="mt-1 text-sm text-[#666666]">
          Control whether your full name appears alongside verification status on `/verify`.
        </p>
        <label className="mt-4 flex items-center gap-3 text-sm font-medium text-[#171717] cursor-pointer">
          <input
            type="checkbox"
            checked={publicName}
            onChange={(e) => setPublicName(e.target.checked)}
            className="h-4 w-4 accent-[#4285F4]"
          />
          Display my full name on public certificate verification pages
        </label>
        <Button className="mt-4" variant="dark" size="sm" onClick={savePrivacy} disabled={saving}>
          {saving ? "Saving..." : "Save Privacy Setting"}
        </Button>
      </div>

      <div className="rounded-2xl border border-[#EA4335]/30 bg-[#EA4335]/5 p-6">
        <h2 className="font-display text-lg font-bold text-[#c5221f]">
          Request Account Deletion
        </h2>
        <p className="mt-1 text-sm text-[#374151]">
          Submit a formal request to delete your personal account data. Issued certificate audit
          integrity records are handled per policy.
        </p>
        <Button className="mt-4" variant="destructive" size="sm" onClick={requestDeletion}>
          Request Account Deletion
        </Button>
      </div>
    </div>
  );
}
