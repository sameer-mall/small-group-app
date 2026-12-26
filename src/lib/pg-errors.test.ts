import { describe, expect, it } from "vitest";
import { isPgError } from "./pg-errors";

const duplicate = Object.assign(new Error("duplicate key"), { code: "23505" });

describe("isPgError", () => {
  it("finds the code on the error or on a cause it wraps", () => {
    expect(isPgError(duplicate, "uniqueViolation")).toBe(true);
    expect(isPgError(new Error("Failed query", { cause: duplicate }), "uniqueViolation")).toBe(true);
  });

  it("is false for another code, or no error at all", () => {
    expect(isPgError(duplicate, "foreignKeyViolation")).toBe(false);
    expect(isPgError(new Error("forbidden"), "uniqueViolation")).toBe(false);
    expect(isPgError(null, "uniqueViolation")).toBe(false);
  });
});
