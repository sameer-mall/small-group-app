import { describe, expect, it } from "vitest";
import { meetingDateLabel } from "@/lib/meeting-display";

describe("meetingDateLabel", () => {
  it("leaves out the current year", () => {
    expect(meetingDateLabel("2026-12-30", "2026-12-26")).toBe("Wednesday, December 30");
  });
  it("names any other year", () => {
    expect(meetingDateLabel("2027-01-06", "2026-12-26")).toBe("Wednesday, January 6, 2027");
    expect(meetingDateLabel("2025-10-07", "2026-12-26")).toBe("Tuesday, October 7, 2025");
  });
});
