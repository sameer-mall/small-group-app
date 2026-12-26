import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Study } from "@/lib/studies";
import { studySummary } from "@/lib/study-display";

export function PastStudyRow({ study, today }: { study: Study; today: string }) {
  return (
    <Link
      href={`/studies/${study.id}`}
      className="bg-card rounded-card shadow-card min-h-tap flex items-center gap-3 px-4 py-3"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="font-serif text-lg leading-snug font-semibold break-words">{study.title}</span>
        <span className="text-muted-foreground text-sm">{studySummary(study, today)}</span>
      </span>
      <ChevronRight aria-hidden className="text-muted-foreground size-[18px] shrink-0" />
    </Link>
  );
}
