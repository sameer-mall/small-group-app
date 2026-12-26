"use client";

import { useToday } from "@/components/use-client-value";
import { cn, daysBetween, formatMeetingDate } from "@/lib/utils";
import type { AssignedPrayer } from "@/lib/prayers";

export function DrawnPrayerList({
  prayers,
  serverToday,
}: {
  prayers: AssignedPrayer[];
  serverToday: string;
}) {
  const today = useToday(serverToday);

  return (
    <div className="flex flex-col gap-2.5">
      {prayers.map((prayer, index) => {
        const date = formatMeetingDate(prayer.meetingDate, { month: "short", day: "numeric" });
        const age = daysBetween(prayer.meetingDate, today);
        const label = age >= 0 && age < 7 ? `This week · ${date}` : date;
        return (
          <div key={prayer.meetingId} className="flex flex-col gap-2.5">
            <p
              className={cn(
                "text-tertiary tracking-label px-1 text-xs font-bold uppercase",
                index > 0 && "pt-2.5",
              )}
            >
              {label}
            </p>
            <article className="bg-card rounded-card shadow-card flex flex-col gap-2.5 p-5">
              <p className="text-prayer font-serif text-lg leading-[1.6] break-words whitespace-pre-line">
                &quot;{prayer.body}&quot;
              </p>
              <div className="flex justify-between gap-3 text-[13.5px]">
                <span className="text-muted-foreground">From {prayer.authorName}</span>
                <span className="text-tertiary text-right break-words">{prayer.meetingTitle}</span>
              </div>
            </article>
          </div>
        );
      })}
    </div>
  );
}
