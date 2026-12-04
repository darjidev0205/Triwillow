import { requireAuthenticatedUser } from "@/lib/auth/session";
import { StudentProfileForm } from "@/components/student/profile-form";

export default async function StudentProfilePage() {
  const ctx = await requireAuthenticatedUser();
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">My Profile</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Keep your academic details and portfolio links up to date.
        </p>
      </div>
      <StudentProfileForm profile={ctx.profile} />
    </div>
  );
}
