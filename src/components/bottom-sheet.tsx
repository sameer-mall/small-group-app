"use client";

import { useRef, type ComponentProps } from "react";
import { DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// A dialog that rises from the bottom edge, for forms and confirmations. It
// takes focus itself rather than its first field: on a phone that would raise
// the keyboard over the rest of the sheet before anyone has read it.
export function BottomSheet({ className, ...props }: ComponentProps<typeof DialogContent>) {
  const sheet = useRef<HTMLDivElement>(null);
  return (
    <DialogContent
      ref={sheet}
      initialFocus={sheet}
      className={cn(
        "fixed top-auto right-0 bottom-0 left-0 max-h-[85dvh] w-full max-w-full translate-x-0 translate-y-0 overflow-y-auto rounded-t-sheet rounded-b-none pb-[max(1.5rem,env(safe-area-inset-bottom))] duration-150 data-closed:slide-out-to-bottom data-open:slide-in-from-bottom sm:max-w-full",
        className,
      )}
      {...props}
    />
  );
}
