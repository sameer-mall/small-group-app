"use client";

import { MeetingRow } from "@/components/meeting-row";
import { Section } from "@/components/section";
import { useToday } from "@/components/use-today";
import type { Meeting } from "@/lib/meetings";
import { otherMeetings } from "@/lib/study-display";

// Past meetings with no study. Which are past depends on the member's date.
export function OtherMeetings({ meetings, serverToday }: { meetings: Meeting[]; serverToday: string }) {
  const past = otherMeetings(meetings, useToday(serverToday));
  if (past.length === 0) return null;
  return (
    <Section title="Other meetings">
      {past.map((meeting) => (
        <MeetingRow key={meeting.id} meeting={meeting} />
      ))}
    </Section>
  );
}
