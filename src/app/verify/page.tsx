"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, ShieldCheck } from "lucide-react";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/primitives";

export default function VerifySearchPage() {
  const router = useRouter();
  const [certId, setCertId] = React.useState("");

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = certId.trim();
    if (!cleaned) return;
    router.push(`/verify/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0E14]">
      <PublicNavbar />
      <main data-nav-theme="dark" className="flex flex-1 items-center justify-center px-4 pt-32 pb-20">
        <div className="w-full max-w-xl">
          <GeometricCard accentColor="#34A853" surface="light" cut={26} interactive={false} innerClassName="p-8 text-center sm:p-10">
            <div className="mx-auto flex h-12 w-12 items-center justify-center bg-[#34A853]/12 text-[#34A853] clip-hexagon">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <Badge variant="green" className="mt-4">
              Official Credential Verification
            </Badge>
            <h1 className="mt-3 font-display text-3xl font-extrabold text-[#111111]">
              Verify a Certificate
            </h1>
            <p className="mt-2 text-sm text-[#52525B]">
              Enter the unique verification ID printed on the certificate or scan its QR code to
              confirm authenticity.
            </p>

            <form onSubmit={handleLookup} className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Input
                placeholder="e.g. TW-8F2A-41C9-B3E0"
                value={certId}
                onChange={(e) => setCertId(e.target.value)}
                className="font-mono uppercase"
                aria-label="Certificate Verification ID"
              />
              <TriwiilowButton type="submit" variant="primary" size="lg" arrow="none">
                <Search className="h-4 w-4" /> Verify
              </TriwiilowButton>
            </form>
          </GeometricCard>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
