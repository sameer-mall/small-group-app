import { cn, formatMeetingDate } from "@/lib/utils";

export function WallStatusPill({
  assigned,
  requestCount,
  meetingDate,
}: {
  assigned: boolean;
  requestCount: number;
  meetingDate: string;
}) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2.5 py-1 text-xs",
        assigned ? "bg-success-tint text-success" : "bg-surface-tint text-muted-foreground",
      )}
    >
      {assigned
        ? `Assigned · ${formatMeetingDate(meetingDate, { month: "short", day: "numeric" })}`
        : `${requestCount} ${requestCount === 1 ? "request" : "requests"}`}
    </span>
  );
}
