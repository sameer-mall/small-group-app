import { formatMeetingDate } from "@/lib/utils";

export function meetingDateLabel(date: string, today: string): string {
  const thisYear = date.slice(0, 4) === today.slice(0, 4);
  return formatMeetingDate(date, {
    weekday: "long",
    month: "long",
    day: "numeric",
    ...(thisYear ? {} : { year: "numeric" }),
  });
}
