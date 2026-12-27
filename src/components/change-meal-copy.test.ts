import { describe, expect, it } from "vitest";
import { changeMealWarning } from "./change-meal-copy";

const recipeItem = { source: "recipe" as const, claimedBy: null };
const addedItem = { source: "adhoc" as const, claimedBy: null };

describe("changeMealWarning", () => {
  it("says nothing when only the recipe's own unclaimed items would go", () => {
    expect(changeMealWarning([recipeItem])).toBeUndefined();
    expect(changeMealWarning([])).toBeUndefined();
  });
  it("warns that items people added would go too", () => {
    expect(changeMealWarning([recipeItem, addedItem])).toBe(
      "This clears the current items, including the ones people added.",
    );
  });
  it("warns about claims first", () => {
    expect(changeMealWarning([addedItem, { ...recipeItem, claimedBy: "bob" }])).toBe(
      "This clears the current items and everyone's claims.",
    );
  });
});
