import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B0D12] px-4 text-center text-white">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#EA4335]/30 bg-[#EA4335]/10 text-[#EA4335]">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <p className="mt-6 font-mono text-xs font-bold tracking-wider text-[#EA4335]">
        403 — ACCESS RESTRICTED
      </p>
      <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">
        Permission Required
      </h1>
      <p className="mt-3 max-w-md text-sm text-white/65">
        Your account does not hold the required permissions to view this resource. All access
        checks are enforced server-side.
      </p>
      <div className="mt-7 flex gap-3">
        <Button variant="primary" asChild>
          <Link href="/dashboard">Student Portal</Link>
        </Button>
        <Button variant="outline-dark" asChild>
          <Link href="/">Back to Home</Link>
        </Button>
      </div>
    </div>
  );
}
