import { Lock } from "lucide-react";

export function OnlyYou() {
  return (
    <span className="text-muted-foreground flex shrink-0 items-center gap-[5px] text-sm">
      <Lock aria-hidden className="size-3.5" />
      Only you
    </span>
  );
}
