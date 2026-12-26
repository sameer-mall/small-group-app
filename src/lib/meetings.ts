import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { meetings, notes, studies } from "@/db/schema";
import { itemAt } from "@/lib/item-at";
import { requireMembership } from "@/lib/membership";

export interface Meeting {
  id: string;
  groupId: string;
  studyId: string | null;
  title: string;
  date: string;
  createdBy: string;
}

export interface MeetingInput {
  title: string;
  date: string;
  studyId?: string | null;
}

async function requireMeetingManager(userId: string, meetingId: string): Promise<Meeting> {
  const meeting = await getMeeting(meetingId);
  if (!meeting) throw new Error("not-found");
  const membership = await requireMembership(userId, meeting.groupId);
  if (meeting.createdBy !== userId && membership.role !== "admin") {
    throw new Error("forbidden");
  }
  return meeting;
}

async function requireStudyInGroup(studyId: string, groupId: string) {
  const [study] = await db
    .select({ endedAt: studies.endedAt })
    .from(studies)
    .where(and(eq(studies.id, studyId), eq(studies.groupId, groupId)));
  if (!study) throw new Error("study-not-found");
  return study;
}

export async function createMeeting(
  userId: string,
  groupId: string,
  input: MeetingInput,
): Promise<{ meetingId: string }> {
  await requireMembership(userId, groupId);
  if (input.studyId) {
    const study = await requireStudyInGroup(input.studyId, groupId);
    if (study.endedAt) throw new Error("study-ended");
  }
  const rows = await db
    .insert(meetings)
    .values({
      groupId,
      studyId: input.studyId ?? null,
      title: input.title,
      date: input.date,
      createdBy: userId,
    })
    .returning({ id: meetings.id });
  return { meetingId: itemAt(rows, 0).id };
}

export async function getMeeting(meetingId: string): Promise<Meeting | null> {
  const [row] = await db
    .select({
      id: meetings.id,
      groupId: meetings.groupId,
      studyId: meetings.studyId,
      title: meetings.title,
      date: meetings.date,
      createdBy: meetings.createdBy,
    })
    .from(meetings)
    .where(eq(meetings.id, meetingId));
  return row ?? null;
}

export async function listMeetings(groupId: string): Promise<Meeting[]> {
  return db
    .select({
      id: meetings.id,
      groupId: meetings.groupId,
      studyId: meetings.studyId,
      title: meetings.title,
      date: meetings.date,
      createdBy: meetings.createdBy,
    })
    .from(meetings)
    .where(eq(meetings.groupId, groupId))
    .orderBy(asc(meetings.date));
}

export async function updateMeeting(
  userId: string,
  meetingId: string,
  input: MeetingInput,
): Promise<void> {
  const meeting = await requireMeetingManager(userId, meetingId);
  if (input.studyId) await requireStudyInGroup(input.studyId, meeting.groupId);
  await db
    .update(meetings)
    .set({ title: input.title, date: input.date, studyId: input.studyId })
    .where(eq(meetings.id, meetingId));
}

export async function deleteMeeting(userId: string, meetingId: string): Promise<void> {
  const meeting = await requireMeetingManager(userId, meetingId);
  await db.transaction(async (tx) => {
    await tx
      .update(notes)
      .set({ meetingTitle: meeting.title, meetingDate: meeting.date })
      .where(eq(notes.meetingId, meetingId));
    await tx.delete(meetings).where(eq(meetings.id, meetingId));
  });
}
