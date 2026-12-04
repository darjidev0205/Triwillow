import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        primary:
          "bg-[#EA4335] text-white hover:bg-[#d33426] shadow-sm active:scale-[0.99]",
        dark:
          "bg-[#171717] text-white hover:bg-[#2b2b2b] shadow-sm active:scale-[0.99]",
        blue:
          "bg-[#4285F4] text-white hover:bg-[#2f75e8] shadow-sm active:scale-[0.99]",
        outline:
          "border border-[#E5E7EB] bg-white text-[#171717] hover:bg-[#F8F9FA]",
        "outline-dark":
          "border border-white/20 bg-white/5 text-white hover:bg-white/10 hover:border-white/35",
        ghost:
          "text-[#171717] hover:bg-[#F8F9FA]",
        "ghost-dark":
          "text-white/80 hover:text-white hover:bg-white/10",
        destructive:
          "bg-[#EA4335] text-white hover:bg-[#c5221f]",
      },
      size: {
        sm: "h-9 px-3.5 text-xs",
        md: "h-10 px-5 py-2",
        lg: "h-12 px-6 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
