import { requireAuthenticatedUser } from "@/lib/auth/session";
import { StudentSettingsClient } from "@/components/student/settings-client";

export default async function StudentSettingsPage() {
  const ctx = await requireAuthenticatedUser();
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Account Settings</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Manage certificate verification privacy, password security, and account lifecycle.
        </p>
      </div>
      <StudentSettingsClient profile={ctx.profile} />
    </div>
  );
}
