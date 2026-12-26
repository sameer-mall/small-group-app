import { and, count, desc, eq, inArray, isNull, max, min, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { meetings, organization, studies } from "@/db/schema";
import { requireAdminMembership } from "@/lib/membership";

// Studies: what a group is working through, one at a time. The group keeps its
// members, recipes and invite link while studies come and go. The study with no
// end date is the current one; a group with none is between studies.
//
// The reads do no authorization, like the ones in meetings.ts: call them only
// with a group the member is already confirmed to belong to.

export type Study = {
  id: string;
  groupId: string;
  title: string;
  endedAt: Date | null;
  meetingCount: number;
  // The dates of its first and last meetings, null with none.
  firstDate: string | null;
  lastDate: string | null;
};

const summaries = () =>
  db
    .select({
      id: studies.id,
      groupId: studies.groupId,
      title: studies.title,
      endedAt: studies.endedAt,
      meetingCount: count(meetings.id),
      firstDate: min(meetings.date),
      lastDate: max(meetings.date),
    })
    .from(studies)
    .leftJoin(meetings, eq(meetings.studyId, studies.id))
    .groupBy(studies.id)
    .$dynamic();

// The current study first, then past ones, most recently finished first.
export async function listStudies(groupId: string): Promise<Study[]> {
  return summaries()
    .where(eq(studies.groupId, groupId))
    .orderBy(sql`${studies.endedAt} desc nulls first`, desc(studies.createdAt));
}

export async function getStudy(studyId: string): Promise<Study | null> {
  const [row] = await summaries().where(eq(studies.id, studyId));
  return row ?? null;
}

// What each group is on now, for the switcher. Groups between studies are absent.
export async function currentStudyTitles(groupIds: string[]): Promise<Map<string, string>> {
  if (groupIds.length === 0) return new Map();
  const rows = await db
    .select({ groupId: studies.groupId, title: studies.title })
    .from(studies)
    .where(and(inArray(studies.groupId, groupIds), isNull(studies.endedAt)));
  return new Map(rows.map((row) => [row.groupId, row.title]));
}

// Starts a study and finishes the current one. `finishing` is the current study
// the admin was told about (null for none). If that is no longer the current
// one, nothing changes: a second tap on Start, or a page left open since
// another admin started something, must not finish a study nobody meant to.
export async function startStudy(
  userId: string,
  groupId: string,
  title: string,
  finishing: string | null,
): Promise<{ studyId: string }> {
  await requireAdminMembership(userId, groupId);
  return db.transaction(async (tx) => {
    // Two admins starting at once take turns on the group's row.
    await tx
      .select({ id: organization.id })
      .from(organization)
      .where(eq(organization.id, groupId))
      .for("update");
    const [current] = await tx
      .select({ id: studies.id })
      .from(studies)
      .where(and(eq(studies.groupId, groupId), isNull(studies.endedAt)));
    if ((current?.id ?? null) !== finishing) throw new Error("study-changed");
    if (current) {
      await tx.update(studies).set({ endedAt: new Date() }).where(eq(studies.id, current.id));
    }
    const [row] = await tx
      .insert(studies)
      .values({ groupId, title, createdBy: userId })
      .returning({ id: studies.id });
    return { studyId: row.id };
  });
}

async function requireStudyAdmin(userId: string, studyId: string) {
  const [study] = await db
    .select({ groupId: studies.groupId })
    .from(studies)
    .where(eq(studies.id, studyId));
  if (!study) throw new Error("not-found");
  await requireAdminMembership(userId, study.groupId);
}

export async function renameStudy(userId: string, studyId: string, title: string): Promise<void> {
  await requireStudyAdmin(userId, studyId);
  await db.update(studies).set({ title }).where(eq(studies.id, studyId));
}

// Finishing one that is already finished keeps its original end date.
export async function finishStudy(userId: string, studyId: string): Promise<void> {
  await requireStudyAdmin(userId, studyId);
  await db
    .update(studies)
    .set({ endedAt: new Date() })
    .where(and(eq(studies.id, studyId), isNull(studies.endedAt)));
}
