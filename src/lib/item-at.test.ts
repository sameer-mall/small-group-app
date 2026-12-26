import { describe, expect, it } from "vitest";
import { itemAt } from "./item-at";

describe("itemAt", () => {
  it("returns the item, falsy ones included", () => {
    expect(itemAt([0, 7], 0)).toBe(0);
    expect(itemAt([0, 7], 1)).toBe(7);
  });

  it("throws when nothing is there", () => {
    expect(() => itemAt([], 0)).toThrow("No item at 0 in a list of 0");
    expect(() => itemAt(["a"], 1)).toThrow(RangeError);
  });
});
