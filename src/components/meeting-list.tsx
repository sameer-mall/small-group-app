"use client";

import { MeetingRow } from "@/components/meeting-row";
import { MeetingsEmpty } from "@/components/meetings-empty";
import { Section } from "@/components/section";
import { useToday } from "@/components/use-today";
import type { Meeting } from "@/lib/meetings";
import { meetingsForHome } from "@/lib/study-display";

// The Meetings screen's list. `meetings` is every meeting in the group; which
// of them belong here depends on the member's own date.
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

  // `meetings` arrives date-ascending from the domain (src/lib/meetings.ts).
  // Upcoming keeps that order (soonest first); past is reversed (most recent
  // first).
  const shown = meetingsForHome(meetings, { currentStudyId, hasStudies }, today);
  const upcoming = shown.filter((meeting) => meeting.date >= today);
  const past = shown.filter((meeting) => meeting.date < today).reverse();

  if (shown.length === 0) return currentStudyId ? <MeetingsEmpty /> : null;

  return (
    <div className="flex flex-col gap-6">
      {upcoming.length > 0 && (
        <Section title="Upcoming">
          {upcoming.map((meeting) => (
            <MeetingRow key={meeting.id} meeting={meeting} />
          ))}
        </Section>
      )}
      {past.length > 0 && (
        <Section title="Past">
          {past.map((meeting) => (
            <MeetingRow key={meeting.id} meeting={meeting} />
          ))}
        </Section>
      )}
    </div>
  );
}
