import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { member, user } from "@/db/auth-schema";
import {
  meetings,
  prayerAssignments,
  prayerParticipants,
  prayerRequests,
  prayerSessions,
  studies,
} from "@/db/schema";
import { derangement } from "@/lib/derangement";
import { listMembers } from "@/lib/groups";
import { itemAt } from "@/lib/item-at";
import { requireMembership } from "@/lib/membership";

export interface WallPerson {
  userId: string;
  name: string;
}
export interface WallRequest {
  id: string;
  authorId: string;
  name: string;
  image: string | null;
  body: string;
  updatedAt: Date;
  isMine: boolean;
}
export interface PrayerWall {
  meetingId: string;
  status: "open" | "drawn";
  requests: WallRequest[];
  writing: WallPerson[];
  notJoined: WallPerson[];
  viewerJoined: boolean;
  mine: { body: string } | null;
  assigned: { body: string; authorName: string; authorImage: string | null } | null;
  myRequestIsAssigned: boolean;
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function requireMeetingMember(userId: string, meetingId: string) {
  const [meeting] = await db
    .select({ id: meetings.id, groupId: meetings.groupId })
    .from(meetings)
    .where(eq(meetings.id, meetingId));
  if (!meeting) throw new Error("not-found");
  await requireMembership(userId, meeting.groupId);
  return meeting;
}

async function ensureSession(tx: Tx, meetingId: string, userId: string) {
  await tx.insert(prayerSessions).values({ meetingId, startedBy: userId }).onConflictDoNothing();
}

async function ensureParticipant(tx: Tx, meetingId: string, userId: string) {
  await tx.insert(prayerParticipants).values({ meetingId, userId }).onConflictDoNothing();
}

function cryptoRandom(): number {
  return itemAt(crypto.getRandomValues(new Uint32Array(1)), 0) / 2 ** 32;
}

async function lockOpenSession(tx: Tx, meetingId: string) {
  const [session] = await tx
    .select({ status: prayerSessions.status })
    .from(prayerSessions)
    .where(eq(prayerSessions.meetingId, meetingId))
    .for("share");
  if (session?.status === "drawn") throw new Error("session-closed");
}

export async function joinPrayerWall(userId: string, meetingId: string): Promise<void> {
  await requireMeetingMember(userId, meetingId);
  await db.transaction(async (tx) => {
    await ensureSession(tx, meetingId, userId);
    await lockOpenSession(tx, meetingId);
    await ensureParticipant(tx, meetingId, userId);
  });
}

export async function postPrayerRequest(
  userId: string,
  meetingId: string,
  input: { body: string },
): Promise<void> {
  await requireMeetingMember(userId, meetingId);
  await db.transaction(async (tx) => {
    await ensureSession(tx, meetingId, userId);
    await lockOpenSession(tx, meetingId);
    await ensureParticipant(tx, meetingId, userId);
    await tx
      .insert(prayerRequests)
      .values({ meetingId, authorId: userId, body: input.body })
      .onConflictDoUpdate({
        target: [prayerRequests.meetingId, prayerRequests.authorId],
        set: { body: input.body, updatedAt: new Date() },
      });
  });
}

export async function deletePrayerRequest(userId: string, meetingId: string): Promise<void> {
  await requireMeetingMember(userId, meetingId);
  await db.transaction(async (tx) => {
    await lockOpenSession(tx, meetingId);
    await tx
      .delete(prayerRequests)
      .where(and(eq(prayerRequests.meetingId, meetingId), eq(prayerRequests.authorId, userId)));
  });
}

export async function leavePrayerWall(userId: string, meetingId: string): Promise<void> {
  await requireMeetingMember(userId, meetingId);
  await db.transaction(async (tx) => {
    await lockOpenSession(tx, meetingId);
    await tx
      .delete(prayerRequests)
      .where(and(eq(prayerRequests.meetingId, meetingId), eq(prayerRequests.authorId, userId)));
    await tx
      .delete(prayerParticipants)
      .where(
        and(eq(prayerParticipants.meetingId, meetingId), eq(prayerParticipants.userId, userId)),
      );
  });
}

export async function assignPrayers(
  userId: string,
  meetingId: string,
): Promise<{ assigned: boolean }> {
  const meeting = await requireMeetingMember(userId, meetingId);

  return db.transaction(async (tx) => {
    const [flipped] = await tx
      .update(prayerSessions)
      .set({ status: "drawn", drawnBy: userId, drawnAt: new Date() })
      .where(and(eq(prayerSessions.meetingId, meetingId), eq(prayerSessions.status, "open")))
      .returning({ meetingId: prayerSessions.meetingId });

    if (!flipped) {
      const [session] = await tx
        .select({ status: prayerSessions.status })
        .from(prayerSessions)
        .where(eq(prayerSessions.meetingId, meetingId));
      if (session?.status === "drawn") return { assigned: false };
      throw new Error("too-few-requests");
    }

    const requests = await tx
      .select({ id: prayerRequests.id, authorId: prayerRequests.authorId })
      .from(prayerRequests)
      .innerJoin(
        member,
        and(eq(member.userId, prayerRequests.authorId), eq(member.organizationId, meeting.groupId)),
      )
      .where(eq(prayerRequests.meetingId, meetingId))
      .orderBy(asc(prayerRequests.id));

    if (requests.length < 2) throw new Error("too-few-requests");

    const [stillWriting] = await tx
      .select({ userId: prayerParticipants.userId })
      .from(prayerParticipants)
      .innerJoin(
        member,
        and(eq(member.userId, prayerParticipants.userId), eq(member.organizationId, meeting.groupId)),
      )
      .leftJoin(
        prayerRequests,
        and(
          eq(prayerRequests.meetingId, meetingId),
          eq(prayerRequests.authorId, prayerParticipants.userId),
        ),
      )
      .where(and(eq(prayerParticipants.meetingId, meetingId), isNull(prayerRequests.id)))
      .limit(1);
    if (stillWriting) throw new Error("still-writing");

    const p = derangement(requests.length, cryptoRandom);
    await tx.insert(prayerAssignments).values(
      requests.map((request, i) => ({
        requestId: request.id,
        meetingId,
        assigneeId: itemAt(requests, itemAt(p, i)).authorId,
      })),
    );
    return { assigned: true };
  });
}

export async function getPrayerWall(viewerId: string, meetingId: string): Promise<PrayerWall> {
  const meeting = await requireMeetingMember(viewerId, meetingId);

  const [[session], members, participants, requestRows, [assignedRow], [myAssignment]] = await Promise.all([
    db
      .select({ status: prayerSessions.status })
      .from(prayerSessions)
      .where(eq(prayerSessions.meetingId, meetingId)),
    listMembers(meeting.groupId),
    db
      .select({ userId: prayerParticipants.userId })
      .from(prayerParticipants)
      .where(eq(prayerParticipants.meetingId, meetingId)),
    db
      .select({
        id: prayerRequests.id,
        authorId: prayerRequests.authorId,
        body: prayerRequests.body,
        updatedAt: prayerRequests.updatedAt,
      })
      .from(prayerRequests)
      .where(eq(prayerRequests.meetingId, meetingId))
      .orderBy(desc(prayerRequests.updatedAt), asc(prayerRequests.id)),
    db
      .select({
        authorId: prayerRequests.authorId,
        body: prayerRequests.body,
        authorName: user.name,
        authorImage: user.image,
      })
      .from(prayerAssignments)
      .innerJoin(prayerRequests, eq(prayerRequests.id, prayerAssignments.requestId))
      .innerJoin(user, eq(user.id, prayerRequests.authorId))
      .where(
        and(eq(prayerAssignments.meetingId, meetingId), eq(prayerAssignments.assigneeId, viewerId)),
      ),
    db
      .select({ requestId: prayerAssignments.requestId })
      .from(prayerAssignments)
      .innerJoin(prayerRequests, eq(prayerRequests.id, prayerAssignments.requestId))
      .where(and(eq(prayerAssignments.meetingId, meetingId), eq(prayerRequests.authorId, viewerId)))
      .limit(1),
  ]);

  const byId = new Map(members.map((m) => [m.userId, m]));
  const requests = requestRows.flatMap((r): WallRequest[] => {
    const author = byId.get(r.authorId);
    if (!author) return [];
    return [{ ...r, name: author.name, image: author.image, isMine: r.authorId === viewerId }];
  });

  const joined = new Set(participants.map((p) => p.userId));
  const wrote = new Set(requests.map((r) => r.authorId));
  const people = members
    .map((m) => ({ userId: m.userId, name: m.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const mineRow = requests.find((r) => r.isMine);

  return {
    meetingId,
    status: session?.status ?? "open",
    requests,
    writing: people.filter((p) => joined.has(p.userId) && !wrote.has(p.userId)),
    notJoined: people.filter((p) => !joined.has(p.userId) && !wrote.has(p.userId)),
    viewerJoined: joined.has(viewerId) || wrote.has(viewerId),
    mine: mineRow ? { body: mineRow.body } : null,
    assigned:
      assignedRow && byId.has(assignedRow.authorId)
        ? {
            body: assignedRow.body,
            authorName: assignedRow.authorName,
            authorImage: assignedRow.authorImage,
          }
        : null,
    myRequestIsAssigned: Boolean(myAssignment),
  };
}

export interface AssignedPrayer {
  meetingId: string;
  meetingTitle: string;
  meetingDate: string;
  studyId: string | null;
  studyTitle: string | null;
  body: string;
  authorName: string;
}

export async function listMyAssignedPrayers(
  userId: string,
  groupId: string,
): Promise<AssignedPrayer[]> {
  await requireMembership(userId, groupId);
  return db
    .select({
      meetingId: meetings.id,
      meetingTitle: meetings.title,
      meetingDate: meetings.date,
      studyId: studies.id,
      studyTitle: studies.title,
      body: prayerRequests.body,
      authorName: user.name,
    })
    .from(prayerAssignments)
    .innerJoin(prayerRequests, eq(prayerRequests.id, prayerAssignments.requestId))
    .innerJoin(meetings, eq(meetings.id, prayerAssignments.meetingId))
    .leftJoin(studies, eq(studies.id, meetings.studyId))
    .innerJoin(user, eq(user.id, prayerRequests.authorId))
    .innerJoin(
      member,
      and(eq(member.userId, prayerRequests.authorId), eq(member.organizationId, meetings.groupId)),
    )
    .where(and(eq(prayerAssignments.assigneeId, userId), eq(meetings.groupId, groupId)))
    .orderBy(desc(meetings.date), desc(meetings.createdAt));
}
