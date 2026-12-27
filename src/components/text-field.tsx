import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function TextField({
  id,
  label,
  className,
  ...input
}: ComponentProps<"input"> & { id: string; label: string }) {
  return (
    <div className="flex flex-col gap-[7px]">
      <label htmlFor={id} className="text-sm leading-[1.2] font-semibold">
        {label}
      </label>
      <input
        id={id}
        className={cn(
          "bg-card border-border focus:border-primary rounded-input h-[50px] w-full border-[1.5px] px-4 text-base outline-none",
          className,
        )}
        {...input}
      />
    </div>
  );
}
