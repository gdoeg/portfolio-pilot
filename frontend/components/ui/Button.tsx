"use client";

import * as React from "react"
import { type VariantProps } from "class-variance-authority"
import { motion, type HTMLMotionProps } from "framer-motion"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/buttonVariants"

type ButtonProps = Omit<
  HTMLMotionProps<"button">,
  "onDrag" | "onDragStart" | "onDragEnd"
> &
  VariantProps<typeof buttonVariants> & {
    className?: string
    asChild?: boolean
  }

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: ButtonProps) {
  const [mounted, setMounted] = React.useState(false)
  const classes = cn(buttonVariants({ variant, size, className }))
  const slotProps = props as React.ComponentPropsWithoutRef<"button">
  const motionProps = props as HTMLMotionProps<"button">

  React.useEffect(() => {
    setMounted(true)
  }, [])

  if (asChild) {
    const Comp = Slot.Root

    return (
      <Comp
        data-slot="button"
        data-variant={variant}
        data-size={size}
        className={classes}
        {...slotProps}
      />
    )
  }

  return (
    <motion.button
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={classes}
      whileHover={mounted ? { y: -2, scale: 1.01 } : undefined}
      whileTap={mounted ? { scale: 0.99 } : undefined}
      {...motionProps}
    />
  )
}

export { Button, buttonVariants }
export type { ButtonProps }
export default Button
