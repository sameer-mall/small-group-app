"use client";

import { Section } from "@/components/section";
import { useToday } from "@/components/use-today";
import type { AssignedPrayer } from "@/lib/prayers";
import { byStudy } from "@/lib/study-display";
import { daysBetween, formatMeetingDate } from "@/lib/utils";

export function DrawnPrayerList({
  prayers,
  serverToday,
}: {
  prayers: AssignedPrayer[];
  serverToday: string;
}) {
  const today = useToday(serverToday);

  return (
    <div className="flex flex-col gap-6">
      {byStudy(prayers).map((section) => {
        const cards = section.items.map((prayer) => {
          const date = formatMeetingDate(prayer.meetingDate, { month: "short", day: "numeric" });
          const age = daysBetween(prayer.meetingDate, today);
          return (
            <article
              key={prayer.meetingId}
              className="bg-card rounded-card shadow-card flex flex-col gap-2.5 p-5"
            >
              <p className="text-muted-foreground text-[13.5px] break-words">
                {age >= 0 && age < 7 && <span className="text-accent-strong font-bold">This week · </span>}
                {prayer.meetingTitle} · {date}
              </p>
              <p className="text-prayer font-serif text-lg leading-[1.6] break-words whitespace-pre-line">
                &quot;{prayer.body}&quot;
              </p>
              <p className="text-muted-foreground text-[13.5px] break-words">From {prayer.authorName}</p>
            </article>
          );
        });
        return section.heading ? (
          <Section key={section.key} title={section.heading}>
            {cards}
          </Section>
        ) : (
          <div key={section.key} className="flex flex-col gap-2">
            {cards}
          </div>
        );
      })}
    </div>
  );
}
