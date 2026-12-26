import { beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { approveRequest, createGroup, getInviteCode, requestToJoin } from "@/lib/groups";
import { itemAt } from "@/lib/item-at";
import { createMeeting, deleteMeeting, getMeeting, listMeetings, updateMeeting } from "@/lib/meetings";
import { listMyNotes, saveMyNote } from "@/lib/notes";
import { currentStudyTitles, finishStudy, getStudy, listStudies, renameStudy, startStudy } from "@/lib/studies";

async function mkUser(id: string, name = id) {
  await db.execute(sql`insert into "user" (id, name, email, email_verified, created_at, updated_at)
    values (${id}, ${name}, ${id + "@example.com"}, true, now(), now()) on conflict do nothing`);
  return id;
}

async function addMember(adminId: string, groupId: string, userId: string) {
  await requestToJoin(userId, await getInviteCode(groupId));
  const { rows } = await db.execute<{ id: string }>(
    sql`select id from join_requests where group_id = ${groupId} and user_id = ${userId} and status = 'pending'`,
  );
  await approveRequest(adminId, itemAt(rows, 0).id);
}

describe("studies domain", () => {
  let admin: string, bob: string, outsider: string;
  beforeAll(async () => {
    admin = await mkUser(`u_s_admin_${crypto.randomUUID()}`, "Admin");
    bob = await mkUser(`u_s_bob_${crypto.randomUUID()}`, "Bob");
    outsider = await mkUser(`u_s_out_${crypto.randomUUID()}`, "Outsider");
  });

  async function seed(name = "Tuesday group") {
    const { groupId } = await createGroup(admin, name);
    await addMember(admin, groupId, bob);
    return groupId;
  }

  it("a new group is between studies", async () => {
    expect(await listStudies(await seed())).toEqual([]);
  });

  it("an admin starts a study and it becomes current", async () => {
    const groupId = await seed();
    const { studyId } = await startStudy(admin, groupId, { title: "Romans", finishing: null });
    expect(await getStudy(studyId)).toMatchObject({ groupId, title: "Romans", endedAt: null });
  });

  it("starting a study finishes the one before it", async () => {
    const groupId = await seed();
    const first = await startStudy(admin, groupId, { title: "Romans", finishing: null });
    await startStudy(admin, groupId, { title: "James", finishing: first.studyId });
    const studies = await listStudies(groupId);
    expect(studies.map((s) => [s.title, s.endedAt === null])).toEqual([["James", true], ["Romans", false]]);
  });

  it("refuses a start that would finish a study the admin never saw", async () => {
    const groupId = await seed();
    await startStudy(admin, groupId, { title: "Romans", finishing: null });
    await expect(startStudy(admin, groupId, { title: "Romans", finishing: null })).rejects.toThrow("study-changed");
    expect(await listStudies(groupId)).toHaveLength(1);
  });

  it("two starts at once leave one current study", async () => {
    const groupId = await seed();
    const results = await Promise.allSettled([
      startStudy(admin, groupId, { title: "One", finishing: null }),
      startStudy(admin, groupId, { title: "Two", finishing: null }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")).toMatchObject({
      reason: { message: "study-changed" },
    });
    expect((await listStudies(groupId)).filter((s) => s.endedAt === null)).toHaveLength(1);
  });

  it("the database refuses a second current study", async () => {
    const groupId = await seed();
    await startStudy(admin, groupId, { title: "Romans", finishing: null });
    await expect(
      db.execute(sql`insert into studies (id, group_id, title, created_by)
        values (${crypto.randomUUID()}, ${groupId}, 'Sneaky', ${admin})`),
    ).rejects.toThrow();
  });

  it("only admins start, rename and finish", async () => {
    const groupId = await seed();
    const { studyId } = await startStudy(admin, groupId, { title: "Romans", finishing: null });
    for (const who of [bob, outsider]) {
      await expect(startStudy(who, groupId, { title: "Mine", finishing: studyId })).rejects.toThrow("forbidden");
      await expect(renameStudy(who, studyId, "Mine")).rejects.toThrow("forbidden");
      await expect(finishStudy(who, studyId)).rejects.toThrow("forbidden");
    }
    expect(await getStudy(studyId)).toMatchObject({ title: "Romans", endedAt: null });
  });

  it("an admin renames a study", async () => {
    const groupId = await seed();
    const { studyId } = await startStudy(admin, groupId, { title: "Romans", finishing: null });
    await renameStudy(admin, studyId, "Romans 1 to 8");
    expect(await getStudy(studyId)).toMatchObject({ title: "Romans 1 to 8" });
  });

  it("finishing leaves the group between studies, and keeps the first end date", async () => {
    const groupId = await seed();
    const { studyId } = await startStudy(admin, groupId, { title: "Romans", finishing: null });
    await finishStudy(admin, studyId);
    const ended = (await getStudy(studyId))?.endedAt;
    expect(ended).toBeInstanceOf(Date);
    await finishStudy(admin, studyId);
    expect((await getStudy(studyId))?.endedAt).toEqual(ended);
  });

  it("a study that does not exist is not-found", async () => {
    expect(await getStudy(crypto.randomUUID())).toBeNull();
    await expect(finishStudy(admin, crypto.randomUUID())).rejects.toThrow("not-found");
  });

  it("a meeting keeps the study it was planned in, and can have none", async () => {
    const groupId = await seed();
    const { studyId } = await startStudy(admin, groupId, { title: "Romans", finishing: null });
    const inStudy = await createMeeting(bob, groupId, { title: "Week 1", date: "2026-09-10", studyId });
    const social = await createMeeting(bob, groupId, { title: "Cookout", date: "2026-09-12", studyId: null });
    expect(await getMeeting(inStudy.meetingId)).toMatchObject({ studyId });
    expect(await getMeeting(social.meetingId)).toMatchObject({ studyId: null });
    expect((await listMeetings(groupId)).map((m) => m.studyId)).toEqual([studyId, null]);
  });

  it("a meeting cannot use another group's study", async () => {
    const groupId = await seed();
    const other = await seed("Thursday group");
    const { studyId } = await startStudy(admin, other, { title: "Not yours", finishing: null });
    await expect(
      createMeeting(admin, groupId, { title: "Week 1", date: "2026-09-10", studyId }),
    ).rejects.toThrow("study-not-found");
    const { meetingId } = await createMeeting(admin, groupId, { title: "Week 1", date: "2026-09-10", studyId: null });
    await expect(
      updateMeeting(admin, meetingId, { title: "Week 1", date: "2026-09-10", studyId }),
    ).rejects.toThrow("study-not-found");
    expect(await getMeeting(meetingId)).toMatchObject({ studyId: null });
  });

  it("refuses to plan into a study that finished while the form was open", async () => {
    const groupId = await seed();
    const { studyId } = await startStudy(admin, groupId, { title: "Romans", finishing: null });
    await finishStudy(admin, studyId);
    await expect(
      createMeeting(bob, groupId, { title: "Week 1", date: "2026-09-10", studyId }),
    ).rejects.toThrow("study-ended");
    expect(await listMeetings(groupId)).toEqual([]);
  });

  it("editing without naming a study leaves the meeting in its study", async () => {
    const groupId = await seed();
    const { studyId } = await startStudy(admin, groupId, { title: "Romans", finishing: null });
    const { meetingId } = await createMeeting(admin, groupId, { title: "Week 1", date: "2026-09-10", studyId });
    await updateMeeting(admin, meetingId, { title: "Week one", date: "2026-09-10" });
    expect(await getMeeting(meetingId)).toMatchObject({ title: "Week one", studyId });
    await updateMeeting(admin, meetingId, { title: "Week one", date: "2026-09-10", studyId: null });
    expect(await getMeeting(meetingId)).toMatchObject({ studyId: null });
  });

  it("counts each study's own meetings and their first and last dates", async () => {
    const groupId = await seed();
    const { studyId } = await startStudy(admin, groupId, { title: "Romans", finishing: null });
    await createMeeting(admin, groupId, { title: "Week 2", date: "2026-10-06", studyId });
    await createMeeting(admin, groupId, { title: "Week 1", date: "2026-09-29", studyId });
    await createMeeting(admin, groupId, { title: "Cookout", date: "2026-12-01", studyId: null });
    expect(await getStudy(studyId)).toMatchObject({
      meetingCount: 2, firstDate: "2026-09-29", lastDate: "2026-10-06",
    });
  });

  it("knows what each group is on now", async () => {
    const on = await seed("On one");
    const between = await seed("Between");
    const { studyId } = await startStudy(admin, between, { title: "Done", finishing: null });
    await finishStudy(admin, studyId);
    await startStudy(admin, on, { title: "Romans", finishing: null });
    expect(await currentStudyTitles([on, between])).toEqual(new Map([[on, "Romans"]]));
    expect(await currentStudyTitles([])).toEqual(new Map());
  });

  it("finishing keeps a study's meetings, and they can still be edited or moved", async () => {
    const groupId = await seed();
    const first = await startStudy(admin, groupId, { title: "Romans", finishing: null });
    const { meetingId } = await createMeeting(admin, groupId, {
      title: "Week 1", date: "2026-09-10", studyId: first.studyId,
    });
    const second = await startStudy(admin, groupId, { title: "James", finishing: first.studyId });
    expect(await getMeeting(meetingId)).toMatchObject({ studyId: first.studyId });
    await updateMeeting(admin, meetingId, { title: "Week one", date: "2026-09-10", studyId: first.studyId });
    await updateMeeting(admin, meetingId, { title: "Week one", date: "2026-09-10", studyId: second.studyId });
    expect(await getMeeting(meetingId)).toMatchObject({ title: "Week one", studyId: second.studyId });
  });

  it("notes carry their meeting's study, and none once the meeting is deleted", async () => {
    const groupId = await seed();
    const { studyId } = await startStudy(admin, groupId, { title: "Romans", finishing: null });
    const { meetingId } = await createMeeting(admin, groupId, { title: "Week 1", date: "2026-09-10", studyId });
    await saveMyNote(admin, meetingId, "a thought");
    expect(await listMyNotes(admin, groupId)).toMatchObject([{ studyId, studyTitle: "Romans" }]);
    await deleteMeeting(admin, meetingId);
    expect(await listMyNotes(admin, groupId)).toMatchObject([{ studyId: null, studyTitle: null }]);
  });
});
