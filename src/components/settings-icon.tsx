import type { LucideIcon } from "lucide-react";

export function SettingsIcon({ icon: Icon }: { icon: LucideIcon }) {
  return <Icon aria-hidden strokeWidth={1.8} className="text-muted-foreground size-[21px] shrink-0" />;
}
