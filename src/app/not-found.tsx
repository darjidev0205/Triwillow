import Link from "next/link";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand/brand-logo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FFFFFF] px-4 text-center">
      <BrandLogo variant="light" size="md" />
      <p className="mt-8 font-mono text-sm font-bold text-[#EA4335]">404 — NOT FOUND</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-[#171717] sm:text-4xl">
        This page could not be found.
      </h1>
      <p className="mt-3 max-w-md text-sm text-[#666666]">
        The route may have moved, been unpublished, or the URL contains a typo.
      </p>
      <div className="mt-7 flex gap-3">
        <Button variant="primary" asChild>
          <Link href="/">Return Home</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/contact">Contact Support</Link>
        </Button>
      </div>
    </div>
  );
}
