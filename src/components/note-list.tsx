import Link from "next/link";
import { Section } from "@/components/section";
import type { MyNote } from "@/lib/notes";
import { byStudy } from "@/lib/study-display";
import { formatMeetingDate } from "@/lib/utils";

// One card per note, newest meeting first, each opening where the note is
// read in full and edited: its meeting page, or — when the meeting was
// deleted — the note's own page (/notes/[id]). The body clamps at four lines
// here; a title never truncates.
function NoteCardLink({ note }: { note: MyNote }) {
  const date = formatMeetingDate(note.meetingDate, { month: "short", day: "numeric" });
  return (
    <Link
      href={note.meetingId ? `/meetings/${note.meetingId}` : `/notes/${note.noteId}`}
      className="bg-card rounded-card shadow-card flex flex-col gap-2 p-5"
    >
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 font-serif text-[17px] font-semibold break-words">
          {note.meetingTitle}
        </span>
        <span className="text-tertiary shrink-0 text-right text-xs">
          {note.meetingId ? date : `${date} · Meeting deleted`}
        </span>
      </div>
      <p className="text-prayer line-clamp-4 text-[15px] leading-[1.55] break-words whitespace-pre-line">
        {note.body}
      </p>
    </Link>
  );
}

export function NoteList({ notes }: { notes: MyNote[] }) {
  return (
    <div className="flex flex-col gap-6">
      {byStudy(notes).map((section) => {
        const cards = section.items.map((note) => <NoteCardLink key={note.noteId} note={note} />);
        return section.heading ? (
          <Section key={section.key} title={section.heading}>
            {cards}
          </Section>
        ) : (
          <div key={section.key} className="flex flex-col gap-2">
            {cards}
          </div>
        );
      })}
    </div>
  );
}
