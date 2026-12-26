import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Release } from "@/lib/whats-new";
import { formatMeetingDate } from "@/lib/utils";

export function WhatsNewCard({ latest }: { latest: Release }) {
  return (
    <Link
      href="/settings/whats-new"
      className="bg-card rounded-card shadow-card flex items-center justify-between gap-3 p-4"
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="text-muted-foreground text-sm font-semibold">What&apos;s new</p>
        <p className="text-strong truncate font-medium">{latest.title}</p>
        <p className="text-muted-foreground text-xs">
          {formatMeetingDate(latest.date, { month: "short", day: "numeric" })}
        </p>
      </div>
      <ChevronRight aria-hidden className="text-muted-foreground size-5 shrink-0" />
    </Link>
  );
}
