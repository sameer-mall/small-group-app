import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { getMyNoteById } from "@/lib/notes";
import type { MyNote } from "@/lib/notes";
import { formatMeetingDate } from "@/lib/utils";
import { updateNoteAction } from "@/app/(app)/notes/actions";
import { DeleteNoteButton } from "@/components/delete-note-button";
import { NoteCard } from "@/components/note-card";
import { Page, PageHeader } from "@/components/page";

export default async function NotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/notes/${id}`);

  let note: MyNote;
  try {
    note = await getMyNoteById(user.id, id);
  } catch (err) {
    if (err instanceof Error && (err.message === "not-found" || err.message === "forbidden")) {
      notFound();
    }
    throw err;
  }
  if (note.meetingId) redirect(`/meetings/${note.meetingId}`);

  const date = formatMeetingDate(note.meetingDate, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <Page>
      <PageHeader title={note.meetingTitle} detail={`${date} · Meeting deleted`} />
      <NoteCard
        key={note.noteId}
        initialBody={note.body}
        save={updateNoteAction.bind(null, note.noteId)}
        emptyStatus="Empty notes aren't saved"
      />
      <DeleteNoteButton noteId={note.noteId} />
    </Page>
  );
}
