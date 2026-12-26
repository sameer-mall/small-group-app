import { and, count, desc, eq, inArray, isNull, max, min, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { meetings, organization, studies } from "@/db/schema";
import { itemAt } from "@/lib/item-at";
import { requireAdminMembership } from "@/lib/membership";

export interface Study {
  id: string;
  groupId: string;
  title: string;
  endedAt: Date | null;
  meetingCount: number;
  firstDate: string | null;
  lastDate: string | null;
}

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

export async function listStudies(groupId: string): Promise<Study[]> {
  return summaries()
    .where(eq(studies.groupId, groupId))
    .orderBy(sql`${studies.endedAt} desc nulls first`, desc(studies.createdAt));
}

export async function getStudy(studyId: string): Promise<Study | null> {
  const [row] = await summaries().where(eq(studies.id, studyId));
  return row ?? null;
}

export async function currentStudyTitles(groupIds: string[]): Promise<Map<string, string>> {
  if (groupIds.length === 0) return new Map();
  const rows = await db
    .select({ groupId: studies.groupId, title: studies.title })
    .from(studies)
    .where(and(inArray(studies.groupId, groupIds), isNull(studies.endedAt)));
  return new Map(rows.map((row) => [row.groupId, row.title]));
}

export async function startStudy(
  userId: string,
  groupId: string,
  { title, finishing }: { title: string; finishing: string | null },
): Promise<{ studyId: string }> {
  await requireAdminMembership(userId, groupId);
  return db.transaction(async (tx) => {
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
    const rows = await tx
      .insert(studies)
      .values({ groupId, title, createdBy: userId })
      .returning({ id: studies.id });
    return { studyId: itemAt(rows, 0).id };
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

export async function finishStudy(userId: string, studyId: string): Promise<void> {
  await requireStudyAdmin(userId, studyId);
  await db
    .update(studies)
    .set({ endedAt: new Date() })
    .where(and(eq(studies.id, studyId), isNull(studies.endedAt)));
}
