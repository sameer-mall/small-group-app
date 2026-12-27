import { DateTile } from "@/components/date-tile";
import { ListLink } from "@/components/list-card";
import type { Meeting } from "@/lib/meetings";
import { formatMeetingDate } from "@/lib/utils";

export function MeetingRow({
  meeting,
  next = false,
  weekday = false,
}: {
  meeting: Meeting;
  next?: boolean;
  weekday?: boolean;
}) {
  return (
    <ListLink
      href={`/meetings/${meeting.id}`}
      serif
      title={meeting.title}
      detail={weekday ? formatMeetingDate(meeting.date, { weekday: "long" }) : undefined}
      leading={<DateTile date={meeting.date} highlighted={next} />}
    />
  );
}
