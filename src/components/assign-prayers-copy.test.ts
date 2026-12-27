import { describe, expect, it } from "vitest";
import { notJoinedCallout, shortName, waitingCaption } from "./assign-prayers-copy";

const me = { userId: "me", name: "Sam" };
const dan = { userId: "dan", name: "Dan" };
const ruth = { userId: "ruth", name: "Ruth" };
const ben = { userId: "ben", name: "Ben" };
const tail = "before prayers are assigned";
const joinedTail = "so they won't get a prayer this week.";

describe("notJoinedCallout", () => {
  it("shows nothing when the viewer is the only one not joined", () => {
    expect(notJoinedCallout([me], "me")).toBeNull();
    expect(notJoinedCallout([], "me")).toBeNull();
  });
  it("leaves the viewer out when others haven't joined either", () => {
    expect(notJoinedCallout([me, dan], "me")).toBe(`Dan hasn't joined, ${joinedTail}`);
  });
  it("names others only, with a plural verb for two or more", () => {
    expect(notJoinedCallout([dan], "me")).toBe(`Dan hasn't joined, ${joinedTail}`);
    expect(notJoinedCallout([dan, ruth], "me")).toBe(`Dan and Ruth haven't joined, ${joinedTail}`);
    expect(notJoinedCallout([me, dan, ruth], "me")).toBe(`Dan and Ruth haven't joined, ${joinedTail}`);
  });
});

describe("waitingCaption", () => {
  it("says lowercase 'you' for a viewer who is the only one writing", () => {
    expect(waitingCaption([me], "me")).toBe(`Waiting on you ${tail}`);
  });
  it("puts the viewer first, lowercase, with one other", () => {
    expect(waitingCaption([dan, me], "me")).toBe(`Waiting on you and Dan ${tail}`);
  });
  it("names others only when the viewer isn't writing", () => {
    expect(waitingCaption([dan], "me")).toBe(`Waiting on Dan ${tail}`);
    expect(waitingCaption([dan, ruth], "me")).toBe(`Waiting on Dan and Ruth ${tail}`);
  });
  it("uses a serial comma for three", () => {
    expect(waitingCaption([dan, me, ruth], "me")).toBe(`Waiting on you, Dan, and Ruth ${tail}`);
  });
  it("counts people instead of naming them past three", () => {
    expect(waitingCaption([dan, me, ruth, ben], "me")).toBe(`Waiting on you and 3 others ${tail}`);
    expect(waitingCaption([dan, ruth, ben, { userId: "ann", name: "Ann" }], "me")).toBe(`Waiting on 4 people ${tail}`);
  });
});

describe("shortName", () => {
  const people = (...names: string[]) => names.map((name) => ({ userId: name, name }));
  const short = (...names: string[]) => people(...names).map((person, _, everyone) => shortName(person, everyone));

  it("uses first names", () => {
    expect(short("Tom Whitfield", "Ruth Olsen", "Ben")).toEqual(["Tom", "Ruth", "Ben"]);
  });
  it("adds an initial when two people share a first name", () => {
    expect(short("Tom Whitfield", "tom Baker", "Ruth Olsen")).toEqual(["Tom W.", "tom B.", "Ruth"]);
    expect(short("Tom", "Tom Whitfield")).toEqual(["Tom", "Tom W."]);
  });
  it("uses the whole name when the initial matches too", () => {
    expect(short("Tom Whitfield", "Tom Webb", "Tom Baker")).toEqual(["Tom Whitfield", "Tom Webb", "Tom B."]);
  });
  it("copes with two people of the same name", () => {
    const twins = [{ userId: "a", name: "Tom Webb" }, { userId: "b", name: "Tom Webb" }];
    expect(twins.map((person) => shortName(person, twins))).toEqual(["Tom Webb", "Tom Webb"]);
  });
});
