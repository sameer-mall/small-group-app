import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva } from "class-variance-authority"
import type { VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils"

const HIT_AREA =
  "after:absolute after:top-1/2 after:left-1/2 after:size-full after:min-h-tap after:min-w-tap after:-translate-1/2"

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full font-semibold whitespace-nowrap transition-all select-none hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:not-aria-[haspopup]:translate-y-px aria-expanded:brightness-95 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        solid: "bg-button-solid text-button-solid-foreground",
        quiet: "bg-button-quiet text-button-quiet-foreground",
        danger: "bg-button-danger text-button-danger-foreground",
        primary: "bg-button-solid text-button-solid-foreground",
        success: "bg-button-solid text-button-solid-foreground",
        secondary: "bg-button-quiet text-button-quiet-foreground",
        outline: "bg-button-quiet text-button-quiet-foreground",
        neutral: "bg-button-quiet text-button-quiet-foreground",
        destructive: "bg-button-danger text-button-danger-foreground",
      },
      size: {
        full: "h-[50px] w-full px-[22px] text-base",
        small: `h-9 px-[15px] text-sm ${HIT_AREA}`,
        icon: `size-9 ${HIT_AREA} [&_svg:not([class*='size-'])]:size-5`,
        block: "h-[50px] w-full px-[22px] text-base",
        pill: `h-9 px-[15px] text-sm ${HIT_AREA}`,
      },
    },
    defaultVariants: {
      variant: "solid",
      size: "full",
    },
  }
)

function Button({
  className,
  variant = "solid",
  size = "full",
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
