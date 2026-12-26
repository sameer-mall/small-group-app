import type { Study } from "@/lib/studies";
import { formatMeetingDate } from "@/lib/utils";

// How studies read on screen, and which meetings show where. Pure, and shared
// with the browser, which is the only side that knows the member's date.

const month = (date: string, options: Intl.DateTimeFormatOptions = {}) =>
  formatMeetingDate(date, { month: "short", ...options });

function months(first: string, last: string): string {
  const year = { year: "numeric" } as const;
  if (first.slice(0, 7) === last.slice(0, 7)) return month(last, year);
  const sameYear = first.slice(0, 4) === last.slice(0, 4);
  return `${month(first, sameYear ? {} : year)} to ${month(last, year)}`;
}

export function meetingCountLabel(count: number): string {
  return `${count} ${count === 1 ? "meeting" : "meetings"}`;
}

// "3 meetings · started January 2027", or "8 meetings · Sep to Nov 2026" once finished.
export function studySummary(
  study: Pick<Study, "endedAt" | "meetingCount" | "firstDate" | "lastDate">,
  today: string,
): string {
  const { firstDate, lastDate } = study;
  if (!firstDate || !lastDate) return study.endedAt ? "No meetings" : "No meetings yet";
  const count = meetingCountLabel(study.meetingCount);
  if (study.endedAt) return `${count} · ${months(firstDate, lastDate)}`;
  if (firstDate > today) return count;
  return `${count} · started ${formatMeetingDate(firstDate, { month: "long", year: "numeric" })}`;
}

// Under "Between studies" on Meetings. `lastTitle` is null for a group that
// hasn't had a study yet.
export function betweenStudiesCopy(lastTitle: string | null, isAdmin: boolean): string {
  if (lastTitle) {
    return `${lastTitle} is finished. ${
      isAdmin ? "Start the next one when your group is ready." : "An admin can start the next one."
    }`;
  }
  return isAdmin
    ? "Start your first study, or plan a meeting without one."
    : "An admin can start your group's first study.";
}

type Dated = { studyId: string | null; date: string };

// Meetings shows the current study's, plus anything coming up outside a study.
// A group that has never had a study sees them all: with no studies there is
// nothing for its past weeks to make way for.
export function meetingsForHome<T extends Dated>(
  meetings: T[],
  { currentStudyId, hasStudies }: { currentStudyId: string | null; hasStudies: boolean },
  today: string,
): T[] {
  return meetings.filter((meeting) =>
    meeting.studyId === null ? !hasStudies || meeting.date >= today : meeting.studyId === currentStudyId,
  );
}

// Once they've happened, meetings with no study move to All studies. `meetings`
// is date-ascending; this is newest first.
export function otherMeetings<T extends Dated>(meetings: T[], today: string): T[] {
  return meetings.filter((meeting) => meeting.studyId === null && meeting.date < today).reverse();
}

export type StudySection<T> = { key: string; heading: string | null; items: T[] };

// My prayers and My notes under study headings. Both lists are newest first, so
// taking studies in the order they appear keeps this week's at the top. With no
// studies at all there is nothing to tell apart, so no heading.
export function byStudy<T extends { studyId: string | null; studyTitle: string | null }>(
  items: T[],
): StudySection<T>[] {
  const anyStudy = items.some((item) => item.studyId !== null);
  const sections = new Map<string, StudySection<T>>();
  for (const item of items) {
    const key = item.studyId ?? "none";
    const section = sections.get(key) ?? {
      key,
      heading: item.studyTitle ?? (anyStudy ? "Other meetings" : null),
      items: [],
    };
    section.items.push(item);
    sections.set(key, section);
  }
  return [...sections.values()];
}
