import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { meetings, notes, studies } from "@/db/schema";
import { requireMembership } from "@/lib/membership";

export type Meeting = {
  id: string;
  groupId: string;
  // Null for a meeting outside any study.
  studyId: string | null;
  title: string;
  date: string;
  createdBy: string;
};

export type MeetingInput = {
  title: string;
  date: string;
  // Null for no study. Left out, a new meeting has none and an edited one
  // stays where it is.
  studyId?: string | null;
};

// Loads the meeting and confirms the actor may manage it: its creator, or an
// admin of its group. Any non-member fails the membership check first.
async function requireMeetingManager(userId: string, meetingId: string): Promise<Meeting> {
  const meeting = await getMeeting(meetingId);
  if (!meeting) throw new Error("not-found");
  const membership = await requireMembership(userId, meeting.groupId);
  if (meeting.createdBy !== userId && membership.role !== "admin") {
    throw new Error("forbidden");
  }
  return meeting;
}

// The study id comes from a form, so it is checked against the meeting's group
// rather than trusted.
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
    // Finished while the form was open. Planned into it, the meeting would
    // never show on Meetings and look lost.
    if (study.endedAt) throw new Error("study-ended");
  }
  const [row] = await db
    .insert(meetings)
    .values({
      groupId,
      studyId: input.studyId ?? null,
      title: input.title,
      date: input.date,
      createdBy: userId,
    })
    .returning({ id: meetings.id });
  return { meetingId: row.id };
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

// Date ascending, and deliberately clock-free. "Upcoming" vs "past" depends on
// the viewer's local date, which this process does not know: the host runs UTC,
// where new Date() rolls over to tomorrow at 8pm US Eastern — dropping that
// evening's meeting into "past" while the group is still sitting in it. The
// split therefore belongs in the UI (Task 2), where the browser's timezone is
// known. Staying clock-free also makes this function's test deterministic.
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
    // Drizzle leaves out a column set to undefined.
    .set({ title: input.title, date: input.date, studyId: input.studyId })
    .where(eq(meetings.id, meetingId));
}

export async function deleteMeeting(userId: string, meetingId: string): Promise<void> {
  const meeting = await requireMeetingManager(userId, meetingId);
  // The meal plan and its items/claims cascade from the FK chain, but notes
  // don't: a note outlives its meeting, carrying a snapshot of the title and
  // date it showed when last saved. Refresh every note's snapshot from the
  // live meeting right before it's gone, in the same transaction as the
  // delete, so a meeting renamed or moved since a note's last save still
  // leaves the final title and date behind rather than a stale one.
  await db.transaction(async (tx) => {
    await tx
      .update(notes)
      .set({ meetingTitle: meeting.title, meetingDate: meeting.date })
      .where(eq(notes.meetingId, meetingId));
    await tx.delete(meetings).where(eq(meetings.id, meetingId));
  });
}
