"use client";

import { MeetingRow } from "@/components/meeting-row";
import { useToday } from "@/components/use-client-value";
import type { Meeting } from "@/lib/meetings";

export function MeetingList({
  meetings,
  serverToday,
}: {
  meetings: Meeting[];
  serverToday: string;
}) {
  const today = useToday(serverToday);

  const upcoming = meetings.filter((meeting) => meeting.date >= today);
  const past = meetings.filter((meeting) => meeting.date < today).reverse();

  return (
    <div className="flex flex-col gap-6">
      {upcoming.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="text-muted-foreground tracking-label text-xs uppercase">Upcoming</h2>
          <div className="flex flex-col gap-2">
            {upcoming.map((meeting) => (
              <MeetingRow key={meeting.id} meeting={meeting} />
            ))}
          </div>
        </div>
      )}
      {past.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="text-muted-foreground tracking-label text-xs uppercase">Past</h2>
          <div className="flex flex-col gap-2">
            {past.map((meeting) => (
              <MeetingRow key={meeting.id} meeting={meeting} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
