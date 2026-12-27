"use client";

import { Avatar } from "@/components/avatar";
import { ListCard } from "@/components/list-card";
import { Section } from "@/components/section";
import { useToday } from "@/components/use-today";
import type { AssignedPrayer } from "@/lib/prayers";
import { byStudy } from "@/lib/study-display";
import { daysBetween, formatMeetingDate } from "@/lib/utils";

function PrayerRow({ prayer, today }: { prayer: AssignedPrayer; today: string }) {
  const age = daysBetween(prayer.meetingDate, today);
  return (
    <li className="flex flex-col gap-3 py-[18px]">
      <p className="font-serif text-lg leading-normal break-words whitespace-pre-line">{prayer.body}</p>
      <div className="flex items-center gap-2.5 text-sm">
        <Avatar name={prayer.authorName} image={null} className="size-7" />
        <span className="min-w-0 flex-1 font-semibold break-words">{prayer.authorName}</span>
        <span className="text-muted-foreground shrink-0">
          {age >= 0 && age < 7 && <span className="text-accent-strong font-semibold">This week · </span>}
          {formatMeetingDate(prayer.meetingDate, { month: "short", day: "numeric" })}
        </span>
      </div>
    </li>
  );
}

export function DrawnPrayerList({
  prayers,
  serverToday,
}: {
  prayers: AssignedPrayer[];
  serverToday: string;
}) {
  const today = useToday(serverToday);

  return byStudy(prayers).map((section) => {
    const card = (
      <ListCard key={section.key}>
        {section.items.map((prayer) => (
          <PrayerRow key={prayer.meetingId} prayer={prayer} today={today} />
        ))}
      </ListCard>
    );
    return section.heading ? (
      <Section key={section.key} title={section.heading}>
        {card}
      </Section>
    ) : (
      card
    );
  });
}
