import { describe, expect, it } from "vitest";
import { betweenStudiesCopy, byStudy, meetingsForHome, otherMeetings, studySummary } from "@/lib/study-display";

type SummarizedStudy = Parameters<typeof studySummary>[0];

const study = (over: Partial<SummarizedStudy>): SummarizedStudy => ({
  endedAt: null,
  meetingCount: 3,
  firstDate: "2027-01-05",
  lastDate: "2027-01-19",
  ...over,
});

describe("studySummary", () => {
  const today = "2027-01-14";
  it("says when the current study started", () => {
    expect(studySummary(study({}), today)).toBe("3 meetings since January");
    expect(studySummary(study({ firstDate: "2026-11-03" }), today)).toBe("3 meetings since November 2026");
  });
  it("doesn't say a study started before its first meeting", () => {
    expect(studySummary(study({ meetingCount: 1, firstDate: "2027-01-19" }), today)).toBe("1 meeting");
  });
  it("gives a finished study's months", () => {
    const past = (firstDate: string, lastDate: string) =>
      studySummary(study({ endedAt: new Date(), meetingCount: 8, firstDate, lastDate }), today);
    expect(past("2026-09-29", "2026-11-24")).toBe("8 meetings, Sep to Nov 2026");
    expect(past("2026-11-03", "2026-11-24")).toBe("8 meetings, Nov 2026");
    expect(past("2026-11-03", "2027-02-02")).toBe("8 meetings, Nov 2026 to Feb 2027");
  });
  it("handles a study with no meetings", () => {
    const none = { meetingCount: 0, firstDate: null, lastDate: null };
    expect(studySummary(study(none), today)).toBe("No meetings yet");
    expect(studySummary(study({ ...none, endedAt: new Date() }), today)).toBe("No meetings");
  });
});

const meetings = [
  { id: "old-social", studyId: null, date: "2027-01-01" },
  { id: "week1", studyId: "s1", date: "2027-01-05" },
  { id: "social-today", studyId: null, date: "2027-01-14" },
  { id: "week2", studyId: "s1", date: "2027-01-19" },
  { id: "past-study", studyId: "s0", date: "2027-01-20" },
];
const ids = (list: { id: string }[]) => list.map((m) => m.id);

describe("which meetings show where", () => {
  it("Meetings has the current study's, plus upcoming ones with no study", () => {
    expect(ids(meetingsForHome(meetings, { currentStudyId: "s1", hasStudies: true }, "2027-01-14"))).toEqual(["week1", "social-today", "week2"]);
  });
  it("between studies, only upcoming ones with no study", () => {
    expect(ids(meetingsForHome(meetings, { currentStudyId: null, hasStudies: true }, "2027-01-14"))).toEqual(["social-today"]);
  });
  it("a group that has never had a study keeps every meeting on Meetings", () => {
    const plain = meetings.filter((m) => m.studyId === null);
    expect(ids(meetingsForHome(plain, { currentStudyId: null, hasStudies: false }, "2027-01-14"))).toEqual([
      "old-social", "social-today",
    ]);
  });
  it("Other meetings has the past ones with no study, newest first", () => {
    expect(ids(otherMeetings(meetings, "2027-01-15"))).toEqual(["social-today", "old-social"]);
  });
});

describe("byStudy", () => {
  const item = (id: string, studyId: string | null) => ({ id, studyId, studyTitle: studyId && `Title ${studyId}` });
  it("gathers each study under one heading, in the order it first appears", () => {
    const groups = byStudy([item("a", "s1"), item("b", null), item("c", "s1"), item("d", "s0"), item("e", null)]);
    expect(groups.map((g) => [g.heading, ids(g.items)])).toEqual([
      ["Title s1", ["a", "c"]], ["Other meetings", ["b", "e"]], ["Title s0", ["d"]],
    ]);
  });
  it("keeps two studies with the same name apart", () => {
    const same = [{ studyId: "s1", studyTitle: "Romans" }, { studyId: "s2", studyTitle: "Romans" }];
    expect(byStudy(same)).toHaveLength(2);
  });
  it("needs no heading when nothing belongs to a study", () => {
    expect(byStudy([item("a", null)])).toEqual([{ key: "none", heading: null, items: [item("a", null)] }]);
  });
});

describe("betweenStudiesCopy", () => {
  it("only invites admins to start one", () => {
    expect(betweenStudiesCopy("Romans", true)).toBe("Romans is finished. Start the next one when your group is ready.");
    expect(betweenStudiesCopy("Romans", false)).toBe("Romans is finished. An admin can start the next one.");
    expect(betweenStudiesCopy(null, true)).toBe("Start your first study, or plan a meeting without one.");
    expect(betweenStudiesCopy(null, false)).toBe("An admin can start your group's first study.");
  });
});
