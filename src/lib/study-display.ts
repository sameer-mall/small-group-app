import type { Study } from "@/lib/studies";
import { formatMeetingDate } from "@/lib/utils";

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

export function studySummary(
  study: Pick<Study, "endedAt" | "meetingCount" | "firstDate" | "lastDate">,
  today: string,
): string {
  const { firstDate, lastDate } = study;
  if (!firstDate || !lastDate) return study.endedAt ? "No meetings" : "No meetings yet";
  const count = meetingCountLabel(study.meetingCount);
  if (study.endedAt) return `${count}, ${months(firstDate, lastDate)}`;
  if (firstDate > today) return count;
  const thisYear = firstDate.slice(0, 4) === today.slice(0, 4);
  return `${count} since ${formatMeetingDate(firstDate, { month: "long", ...(thisYear ? {} : { year: "numeric" }) })}`;
}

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

interface Dated {
  studyId: string | null;
  date: string;
}

export function meetingsForHome<T extends Dated>(
  meetings: T[],
  { currentStudyId, hasStudies }: { currentStudyId: string | null; hasStudies: boolean },
  today: string,
): T[] {
  return meetings.filter((meeting) =>
    meeting.studyId === null ? !hasStudies || meeting.date >= today : meeting.studyId === currentStudyId,
  );
}

export function otherMeetings<T extends Dated>(meetings: T[], today: string): T[] {
  return meetings.filter((meeting) => meeting.studyId === null && meeting.date < today).reverse();
}

export interface StudySection<T> {
  key: string;
  heading: string | null;
  items: T[];
}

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
