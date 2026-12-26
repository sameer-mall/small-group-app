import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { meetings, notes, studies } from "@/db/schema";
import { requireMembership } from "@/lib/membership";
import { isPgError } from "@/lib/pg-errors";

export interface MyNote {
  noteId: string;
  meetingId: string | null;
  meetingTitle: string;
  meetingDate: string;
  studyId: string | null;
  studyTitle: string | null;
  body: string;
}

async function requireMeetingMember(userId: string, meetingId: string) {
  const [meeting] = await db
    .select({
      id: meetings.id,
      groupId: meetings.groupId,
      title: meetings.title,
      date: meetings.date,
    })
    .from(meetings)
    .where(eq(meetings.id, meetingId));
  if (!meeting) throw new Error("not-found");
  await requireMembership(userId, meeting.groupId);
  return meeting;
}

const ownNote = (userId: string, meetingId: string) =>
  and(eq(notes.meetingId, meetingId), eq(notes.authorId, userId));

export async function getMyNote(userId: string, meetingId: string): Promise<string> {
  await requireMeetingMember(userId, meetingId);
  const [row] = await db.select({ body: notes.body }).from(notes).where(ownNote(userId, meetingId));
  return row?.body ?? "";
}

export async function saveMyNote(userId: string, meetingId: string, body: string): Promise<void> {
  const meeting = await requireMeetingMember(userId, meetingId);
  if (body.trim() === "") {
    await db.delete(notes).where(ownNote(userId, meetingId));
    return;
  }
  const snapshot = { meetingTitle: meeting.title, meetingDate: meeting.date };
  try {
    await db
      .insert(notes)
      .values({ groupId: meeting.groupId, meetingId, authorId: userId, body, ...snapshot })
      .onConflictDoUpdate({
        target: [notes.meetingId, notes.authorId],
        set: { body, ...snapshot, updatedAt: new Date() },
      });
  } catch (err) {
    if (isPgError(err, "foreignKeyViolation")) throw new Error("not-found");
    throw err;
  }
}

const noteMeetingDate = sql<string>`coalesce(${meetings.date}, ${notes.meetingDate})::text`;
const myNoteColumns = {
  noteId: notes.id,
  meetingId: notes.meetingId,
  meetingTitle: sql<string>`coalesce(${meetings.title}, ${notes.meetingTitle})`,
  meetingDate: noteMeetingDate,
  studyId: studies.id,
  studyTitle: studies.title,
  body: notes.body,
};

export async function listMyNotes(userId: string, groupId: string): Promise<MyNote[]> {
  await requireMembership(userId, groupId);
  return db
    .select(myNoteColumns)
    .from(notes)
    .leftJoin(meetings, eq(meetings.id, notes.meetingId))
    .leftJoin(studies, eq(studies.id, meetings.studyId))
    .where(and(eq(notes.authorId, userId), eq(notes.groupId, groupId)))
    .orderBy(desc(noteMeetingDate), desc(notes.createdAt), desc(notes.id));
}

async function requireOwnNote(userId: string, noteId: string) {
  const [note] = await db
    .select({ groupId: notes.groupId, authorId: notes.authorId })
    .from(notes)
    .where(eq(notes.id, noteId));
  if (note?.authorId !== userId) throw new Error("not-found");
  await requireMembership(userId, note.groupId);
}

export async function getMyNoteById(userId: string, noteId: string): Promise<MyNote> {
  await requireOwnNote(userId, noteId);
  const [note] = await db
    .select(myNoteColumns)
    .from(notes)
    .leftJoin(meetings, eq(meetings.id, notes.meetingId))
    .leftJoin(studies, eq(studies.id, meetings.studyId))
    .where(eq(notes.id, noteId));
  if (!note) throw new Error("not-found");
  return note;
}

export async function updateMyNote(userId: string, noteId: string, body: string): Promise<void> {
  await requireOwnNote(userId, noteId);
  await db.update(notes).set({ body, updatedAt: new Date() }).where(eq(notes.id, noteId));
}

export async function deleteMyNote(userId: string, noteId: string): Promise<void> {
  await requireOwnNote(userId, noteId);
  await db.delete(notes).where(eq(notes.id, noteId));
}
