import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] backdrop-blur-xl",
  {
    variants: {
      variant: {
        default: "border-white/10 bg-white/8 text-slate-200",
        success: "border-emerald-400/20 bg-emerald-400/12 text-emerald-200",
        warning: "border-amber-400/20 bg-amber-400/12 text-amber-100",
        danger: "border-rose-400/20 bg-rose-400/12 text-rose-100",
        info: "border-sky-400/20 bg-sky-400/12 text-sky-100",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

type BadgeProps = HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>;

export default function Badge({
  children,
  variant,
  className,
  ...props
}: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {children}
    </span>
  );
}
