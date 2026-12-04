import Link from "next/link";
import { BrandLogo } from "@/components/brand/brand-logo";
import { brandConfig } from "@/config/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0B0D12] text-white">
      <div className="grid h-1 w-full grid-cols-4">
        <div className="bg-[#EA4335]" />
        <div className="bg-[#4285F4]" />
        <div className="bg-[#34A853]" />
        <div className="bg-[#FBBC05]" />
      </div>
      <div className="mx-auto flex min-h-[calc(100vh-4px)] max-w-6xl flex-col justify-between px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <BrandLogo variant="dark" size="sm" />
          <Link href="/" className="text-xs font-medium text-white/65 hover:text-white">
            ← Back to Website
          </Link>
        </div>

        <main className="my-8 flex flex-1 items-center justify-center">{children}</main>

        <footer className="text-center text-xs text-white/45">
          {brandConfig.legalName} • Protected by Supabase Auth & Row Level Security
        </footer>
      </div>
    </div>
  );
}
