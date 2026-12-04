import Link from "next/link";
import { brandConfig } from "@/config/brand";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  variant?: "dark" | "light" | "outline";
  showText?: boolean;
  showTagline?: boolean;
  href?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function BrandMark({
  variant = "dark",
  size = "md",
}: {
  variant?: "dark" | "light" | "outline";
  size?: "sm" | "md" | "lg";
}) {
  const dim = size === "sm" ? 30 : size === "lg" ? 44 : 36;

  if (variant === "outline") {
    return (
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path d="M2 16 Q6 3 18 3 H32 L22 16Z" stroke="currentColor" strokeWidth="2.2" />
        <path d="M22 16 L32 3 H47 Q42 16 33 16Z" stroke="currentColor" strokeWidth="2.2" />
        <path d="M14 20 L25 17 L18 40 Q9 34 14 20Z" stroke="currentColor" strokeWidth="2.2" />
        <path d="M25 17 H36 L25 43 Q18 49 15 42Z" stroke="currentColor" strokeWidth="2.2" />
      </svg>
    );
  }

  return (
    <svg
      width={dim}
      height={dim}
      viewBox="0 0 48 48"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M2 16 Q6 3 18 3 H32 L22 16Z" fill="#EA4335" />
      <path d="M22 16 L32 3 H47 Q42 16 33 16Z" fill="#4285F4" />
      <path d="M14 20 L25 17 L18 40 Q9 34 14 20Z" fill="#34A853" />
      <path d="M25 17 H36 L25 43 Q18 49 15 42Z" fill="#FBBC05" />
    </svg>
  );
}

export function BrandLogo({
  variant = "dark",
  showText = true,
  showTagline = false,
  href = "/",
  size = "md",
  className,
}: BrandLogoProps) {
  const isLightText = variant === "dark";

  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark variant={variant} size={size} />
      {showText && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              "font-display font-bold tracking-tight",
              size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-xl",
              isLightText ? "text-white" : "text-[#171717]"
            )}
          >
            {brandConfig.name}
          </span>
          {showTagline && (
            <span
              className={cn(
                "mt-1 text-[10px] font-semibold uppercase tracking-[0.18em]",
                isLightText ? "text-white/60" : "text-[#666666]"
              )}
            >
              {brandConfig.tagline}
            </span>
          )}
        </span>
      )}
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]"
    >
      {content}
    </Link>
  );
}
