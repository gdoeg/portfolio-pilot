import { cva } from "class-variance-authority";

export const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border text-sm font-medium transition-[transform,box-shadow,border-color,background-color,color] duration-300 outline-none select-none focus-visible:ring-4 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "border-white/15 bg-[linear-gradient(135deg,rgba(124,58,237,0.96),rgba(59,130,246,0.92))] text-primary-foreground shadow-[0_18px_50px_rgba(76,92,255,0.35)] hover:shadow-[0_22px_58px_rgba(76,92,255,0.42)]",
        primary:
          "border-white/15 bg-[linear-gradient(135deg,rgba(124,58,237,0.96),rgba(59,130,246,0.92))] text-primary-foreground shadow-[0_18px_50px_rgba(76,92,255,0.35)] hover:shadow-[0_22px_58px_rgba(76,92,255,0.42)]",
        outline:
          "border-sky-300/20 bg-slate-950/35 text-slate-100 backdrop-blur-xl hover:border-sky-300/40 hover:bg-slate-900/60",
        secondary:
          "border-white/10 bg-white/8 text-secondary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_16px_40px_rgba(2,6,23,0.25)] backdrop-blur-xl hover:bg-white/12 hover:border-white/15",
        ghost:
          "border-transparent bg-transparent text-slate-300 hover:bg-white/8 hover:text-white",
        destructive:
          "border-rose-400/20 bg-rose-500/12 text-rose-100 hover:bg-rose-500/18 focus-visible:ring-rose-400/20",
        link: "border-transparent bg-transparent p-0 text-sky-300 shadow-none hover:text-sky-200",
      },
      size: {
        default: "h-9 px-4",
        xs: "h-8 rounded-xl px-3 text-xs",
        sm: "h-9 rounded-xl px-3.5 text-sm",
        lg: "h-10 px-4 text-base",
        icon: "size-9",
        "icon-xs": "size-8 rounded-xl",
        "icon-sm": "size-8 rounded-xl",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);