import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "neutral" | "red" | "blue" | "green" | "yellow" | "dark";

const badgeStyles: Record<BadgeVariant, string> = {
  neutral: "bg-[#F8F9FA] text-[#171717] border-[#E5E7EB]",
  red: "bg-[#EA4335]/10 text-[#c5221f] border-[#EA4335]/20",
  blue: "bg-[#4285F4]/10 text-[#1967d2] border-[#4285F4]/20",
  green: "bg-[#34A853]/10 text-[#137333] border-[#34A853]/20",
  yellow: "bg-[#FBBC05]/15 text-[#9a6700] border-[#FBBC05]/30",
  dark: "bg-[#171717] text-white border-[#171717]",
};

export function Badge({
  children,
  variant = "neutral",
  className,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        badgeStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-xl border border-[#E5E7EB] bg-white", className)}>
      {children}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-[#E5E7EB]/60", className)} />;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F9FA]/60 px-6 py-12 text-center">
      {icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#666666]">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-[#171717]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[#666666]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
