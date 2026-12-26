import { notFound } from "next/navigation";
import { requireMember, requireUser } from "@/lib/dal";
import { getMeeting } from "@/lib/meetings";
import { getMyNote } from "@/lib/notes";
import { listStudies } from "@/lib/studies";
import { saveNoteAction } from "@/app/(app)/notes/actions";
import { formatMeetingDate } from "@/lib/utils";
import { MeetingActionsMenu } from "@/components/meeting-actions-menu";
import { MealSection } from "@/components/meal-section";
import { PrayerPreviewCard } from "@/components/prayer-preview-card";
import { NoteCard } from "@/components/note-card";
import { RefreshOnFocus } from "@/components/refresh-on-focus";
import { BackRowAction } from "@/components/back-bar";
import { Page, PageHeader } from "@/components/page";

export default async function MeetingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/meetings/${id}`);

  const meeting = await getMeeting(id);
  if (!meeting) notFound();

  const { role } = await requireMember(meeting.groupId);
  const canManage = meeting.createdBy === user.id || role === "admin";

  const [note, studies] = await Promise.all([
    getMyNote(user.id, meeting.id),
    canManage ? listStudies(meeting.groupId) : [],
  ]);

  return (
    <Page>
      <RefreshOnFocus />
      {canManage && (
        <BackRowAction>
          <MeetingActionsMenu
            meeting={meeting}
            studies={studies.map(({ id, title }) => ({ id, title }))}
          />
        </BackRowAction>
      )}
      <PageHeader
        title={meeting.title}
        detail={formatMeetingDate(meeting.date, {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
        })}
      />
      <MealSection
        meetingId={meeting.id}
        groupId={meeting.groupId}
        currentUserId={user.id}
        isAdmin={role === "admin"}
      />
      <PrayerPreviewCard meetingId={meeting.id} meetingDate={meeting.date} currentUserId={user.id} />
      <NoteCard key={meeting.id} initialBody={note} save={saveNoteAction.bind(null, meeting.id)} />
    </Page>
  );
}
