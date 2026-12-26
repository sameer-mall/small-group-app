import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva } from "class-variance-authority"
import type { VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils"

const HIT_AREA =
  "after:absolute after:top-1/2 after:left-1/2 after:size-full after:min-h-tap after:min-w-tap after:-translate-1/2"

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center gap-1.5 border-[1.5px] border-transparent font-bold whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary: "bg-button-primary text-button-primary-foreground hover:bg-button-primary/90",
        secondary:
          "bg-button-secondary text-button-secondary-foreground hover:bg-button-secondary/80",
        outline:
          "border-button-outline-border bg-button-outline text-button-outline-foreground hover:bg-muted aria-expanded:bg-muted",
        destructive:
          "border-button-destructive-border bg-button-destructive text-button-destructive-foreground hover:bg-destructive/10 focus-visible:border-destructive focus-visible:ring-destructive/20",
        success: "bg-button-success text-button-success-foreground hover:bg-button-success/90",
        neutral:
          "bg-button-neutral text-button-neutral-foreground hover:text-strong aria-expanded:text-strong",
      },
      size: {
        default: "min-h-tap rounded-input px-4 text-sm",
        block: "min-h-tap w-full rounded-input px-4 py-3.5 text-base",
        pill: `rounded-full px-3.5 py-1.5 text-sm ${HIT_AREA}`,
        icon: `size-9 rounded-full ${HIT_AREA} [&_svg:not([class*='size-'])]:size-[18px]`,
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "primary",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
