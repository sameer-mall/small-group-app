import { cn, formatMeetingDate } from "@/lib/utils";

export function DateTile({ date, highlighted = false }: { date: string; highlighted?: boolean }) {
  return (
    <span
      className={cn(
        "rounded-chip flex h-12 w-[46px] shrink-0 flex-col items-center justify-center",
        highlighted ? "bg-accent-tint text-accent-strong" : "bg-background text-muted-foreground",
      )}
    >
      <span className="text-xs leading-[1.1] font-semibold">{formatMeetingDate(date, { month: "short" })}</span>{" "}
      <span className="font-serif text-[19px] leading-[1.15] font-semibold">
        {formatMeetingDate(date, { day: "numeric" })}
      </span>
    </span>
  );
}
