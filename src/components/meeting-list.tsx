"use client";

import { ListCard } from "@/components/list-card";
import { MeetingRow } from "@/components/meeting-row";
import { MeetingsEmpty } from "@/components/meetings-empty";
import { Section } from "@/components/section";
import { useToday } from "@/components/use-today";
import type { Meeting } from "@/lib/meetings";
import { meetingsForHome } from "@/lib/study-display";

export function MeetingList({
  meetings,
  currentStudyId,
  hasStudies,
  serverToday,
}: {
  meetings: Meeting[];
  currentStudyId: string | null;
  hasStudies: boolean;
  serverToday: string;
}) {
  const today = useToday(serverToday);

  const shown = meetingsForHome(meetings, { currentStudyId, hasStudies }, today);
  const upcoming = shown.filter((meeting) => meeting.date >= today);
  const past = shown.filter((meeting) => meeting.date < today).reverse();

  if (shown.length === 0) return currentStudyId ? <MeetingsEmpty /> : null;

  return (
    <div className="flex flex-col gap-6">
      {upcoming.length > 0 && (
        <Section title="Upcoming">
          <ListCard>
            {upcoming.map((meeting, index) => (
              <MeetingRow key={meeting.id} meeting={meeting} next={index === 0} weekday />
            ))}
          </ListCard>
        </Section>
      )}
      {past.length > 0 && (
        <Section title="Past">
          <ListCard>
            {past.map((meeting) => (
              <MeetingRow key={meeting.id} meeting={meeting} />
            ))}
          </ListCard>
        </Section>
      )}
    </div>
  );
}
