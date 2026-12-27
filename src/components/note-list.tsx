import Link from "next/link";
import { ListCard } from "@/components/list-card";
import { Section } from "@/components/section";
import type { MyNote } from "@/lib/notes";
import { byStudy } from "@/lib/study-display";
import { formatMeetingDate } from "@/lib/utils";

function NoteRow({ note }: { note: MyNote }) {
  return (
    <li>
      <Link
        href={note.meetingId ? `/meetings/${note.meetingId}` : `/notes/${note.noteId}`}
        className="focus-visible:outline-ring flex flex-col gap-[5px] py-4 focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        <div className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 font-serif text-lg font-semibold break-words">{note.meetingTitle}</span>
          <span className="text-muted-foreground shrink-0 text-sm">
            {formatMeetingDate(note.meetingDate, { month: "short", day: "numeric" })}
          </span>
        </div>
        {!note.meetingId && <p className="text-muted-foreground text-sm font-semibold">Meeting deleted</p>}
        <p className="text-muted-foreground text-detail line-clamp-4 leading-normal break-words whitespace-pre-line">
          {note.body}
        </p>
      </Link>
    </li>
  );
}

export function NoteList({ notes }: { notes: MyNote[] }) {
  return byStudy(notes).map((section) => {
    const card = (
      <ListCard key={section.key}>
        {section.items.map((note) => (
          <NoteRow key={note.noteId} note={note} />
        ))}
      </ListCard>
    );
    return section.heading ? (
      <Section key={section.key} title={section.heading}>
        {card}
      </Section>
    ) : (
      card
    );
  });
}
