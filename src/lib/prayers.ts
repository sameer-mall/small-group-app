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
import { requireMembership } from "@/lib/membership";

export type WallPerson = { userId: string; name: string };
export type WallRequest = {
  id: string;
  authorId: string;
  name: string;
  image: string | null;
  body: string;
  updatedAt: Date;
  isMine: boolean;
};
export type PrayerWall = {
  meetingId: string;
  status: "open" | "drawn";
  requests: WallRequest[]; // newest first, current members only
  writing: WallPerson[]; // joined, no request; current members; by name
  notJoined: WallPerson[]; // current members neither joined nor posted; by name
  viewerJoined: boolean;
  mine: { body: string } | null;
  assigned: { body: string; authorName: string; authorImage: string | null } | null;
  myRequestIsAssigned: boolean;
};

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Loads the meeting and confirms the actor belongs to its group. Every entry
// point starts from a meeting id the client supplied, so the group is read
// back off the row rather than trusted from the caller.
async function requireMeetingMember(userId: string, meetingId: string) {
  const [meeting] = await db
    .select({ id: meetings.id, groupId: meetings.groupId })
    .from(meetings)
    .where(eq(meetings.id, meetingId));
  if (!meeting) throw new Error("not-found");
  await requireMembership(userId, meeting.groupId);
  return meeting;
}

// The wall starts itself: no row exists until the first member joins or
// writes, and that member is recorded as having started it. ON CONFLICT DO
// NOTHING makes members acting in the same instant land in one session rather
// than racing to create two.
async function ensureSession(tx: Tx, meetingId: string, userId: string) {
  await tx.insert(prayerSessions).values({ meetingId, startedBy: userId }).onConflictDoNothing();
}

async function ensureParticipant(tx: Tx, meetingId: string, userId: string) {
  await tx.insert(prayerParticipants).values({ meetingId, userId }).onConflictDoNothing();
}

// A cryptographically random source for assigning, rather than Math.random —
// the assignment decides who reads whose private words, so it should not
// rest on a PRNG that is predictable from its outputs.
function cryptoRandom(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
}

// Locks the session's row until this transaction ends and confirms it is still
// open. FOR SHARE conflicts with assigning's UPDATE, so a write and an assign can
// never interleave: either the write commits first and the assign includes it,
// or the assign commits first and the write is refused. Without the lock, a
// request can land after assigning has read the requests and before it
// commits — stranded on an assigned wall, given to nobody.
//
// It must be FOR SHARE, not the weaker FOR KEY SHARE. An UPDATE that touches
// no key column (status, drawn_by, drawn_at) takes FOR NO KEY UPDATE, which
// does not conflict with FOR KEY SHARE — the very lock the foreign-key checks
// on these inserts already take. That is why the FK checks alone don't keep
// a write out of an assign, and why this explicit lock exists.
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

// One request per person per meeting, so posting again edits it. Posting also
// joins you: a request on the wall is the clearest possible "I'm in".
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

// Takes your request back out. You stay in — you're just not holding
// a request any more — and doing it twice is harmless.
export async function deletePrayerRequest(userId: string, meetingId: string): Promise<void> {
  await requireMeetingMember(userId, meetingId);
  await db.transaction(async (tx) => {
    // No session means nothing to withdraw; lockOpenSession lets that through.
    await lockOpenSession(tx, meetingId);
    await tx
      .delete(prayerRequests)
      .where(and(eq(prayerRequests.meetingId, meetingId), eq(prayerRequests.authorId, userId)));
  });
}

// Takes you out (I'm out), and your request with you if you wrote one.
// Since prayers can't be assigned while anyone who's in is still writing, this
// is how someone who tapped "I'm in" and changed their mind stops holding
// everyone else up. Doing it twice is harmless.
export async function leavePrayerWall(userId: string, meetingId: string): Promise<void> {
  await requireMeetingMember(userId, meetingId);
  await db.transaction(async (tx) => {
    // No session means nothing to leave; lockOpenSession lets that through.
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
    // The guarded transition. The UPDATE takes the row lock, so of any number
    // of simultaneous assigns exactly one flips open → drawn; the rest wait,
    // re-check the WHERE once it commits, match nothing, and fall through.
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
      // Already assigned — by someone else, a moment ago. What the tap asked for
      // has happened, so this is a no-op rather than an error.
      if (session?.status === "drawn") return { assigned: false };
      // No session at all: nobody has joined, so there is nothing to assign.
      throw new Error("too-few-requests");
    }

    // Only requests from people still in the group. Someone removed after
    // writing would be assigned a request they can never open, and theirs would
    // reach someone else unread, so they are left out entirely.
    const requests = await tx
      .select({ id: prayerRequests.id, authorId: prayerRequests.authorId })
      .from(prayerRequests)
      .innerJoin(
        member,
        and(eq(member.userId, prayerRequests.authorId), eq(member.organizationId, meeting.groupId)),
      )
      .where(eq(prayerRequests.meetingId, meetingId))
      .orderBy(asc(prayerRequests.id));

    // Throwing rolls the transition back, so the wall stays open for more.
    if (requests.length < 2) throw new Error("too-few-requests");

    // Nobody who's in gets left behind: while anyone has joined without
    // writing, assigning waits for them to write or leave. Read after the
    // UPDATE, like the requests above, so a join can't slip in between this
    // check and the transition. Current members only, matching the buckets.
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

    // Request i goes to the author of request p[i]. p has no fixed points and
    // each author wrote exactly one request, so nobody gets their own.
    const p = derangement(requests.length, cryptoRandom);
    await tx.insert(prayerAssignments).values(
      requests.map((request, i) => ({
        requestId: request.id,
        meetingId,
        assigneeId: requests[p[i]].authorId,
      })),
    );
    return { assigned: true };
  });
}

// The read model behind the wall page and the meeting card. Every request is
// group-visible by design; what stays private is who was assigned whose, so
// the only assignment read here is filtered to the viewer.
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
    // Whether someone was assigned the viewer's own request. Keyed on author,
    // not request id, so it runs alongside the reads above.
    db
      .select({ requestId: prayerAssignments.requestId })
      .from(prayerAssignments)
      .innerJoin(prayerRequests, eq(prayerRequests.id, prayerAssignments.requestId))
      .where(and(eq(prayerAssignments.meetingId, meetingId), eq(prayerRequests.authorId, viewerId)))
      .limit(1),
  ]);

  // Current members only: a removed member drops out of every list and their
  // words leave the wall.
  const byId = new Map(members.map((m) => [m.userId, m]));
  const requests: WallRequest[] = requestRows
    .filter((r) => byId.has(r.authorId))
    .map((r) => {
      const author = byId.get(r.authorId)!;
      return {
        id: r.id,
        authorId: r.authorId,
        name: author.name,
        image: author.image,
        body: r.body,
        updatedAt: r.updatedAt,
        isMine: r.authorId === viewerId,
      };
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

export type AssignedPrayer = {
  meetingId: string;
  meetingTitle: string;
  meetingDate: string;
  // Null for a meeting outside any study.
  studyId: string | null;
  studyTitle: string | null;
  body: string;
  authorName: string;
};

// Every request this member has been assigned in this group, newest meeting
// first, so past weeks stay prayable. The assignee filter keeps it to the
// caller's own assignments.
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
    // Current members only, as on the wall: once an author leaves the group,
    // their words leave My prayers too.
    .innerJoin(
      member,
      and(eq(member.userId, prayerRequests.authorId), eq(member.organizationId, meetings.groupId)),
    )
    .where(and(eq(prayerAssignments.assigneeId, userId), eq(meetings.groupId, groupId)))
    .orderBy(desc(meetings.date), desc(meetings.createdAt));
}
