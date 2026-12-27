import { describe, expect, it } from "vitest";
import { changeRow, removeRow, startingRows } from "./recipe-rows";
import type { RecipeRow } from "./recipe-rows";

const values = (rows: RecipeRow[]) => rows.map((row) => row.value);

describe("startingRows", () => {
  it("starts a new recipe with one empty row", () => {
    expect(values(startingRows([]))).toEqual([""]);
  });
  it("puts an empty row after a saved recipe's items", () => {
    expect(values(startingRows(["beans", "rice"]))).toEqual(["beans", "rice", ""]);
  });
});

describe("changeRow", () => {
  it("adds an empty row once the last one is typed in, and keeps the typed row's key", () => {
    const rows = changeRow(startingRows(["beans"]), 1, "r");
    expect(rows.map((row) => row.key)).toEqual([0, 1, 2]);
    expect(values(rows)).toEqual(["beans", "r", ""]);
  });
  it("adds only one row while typing goes on", () => {
    const rows = changeRow(changeRow(startingRows([]), 0, "r"), 0, "rice");
    expect(values(rows)).toEqual(["rice", ""]);
  });
  it("does not count spaces as an item", () => {
    expect(values(changeRow(startingRows([]), 0, " "))).toEqual([" "]);
  });
  it("leaves one empty row at the end when the last item is cleared", () => {
    const rows = changeRow(startingRows(["beans", "rice"]), 1, "");
    expect(rows).toEqual([
      { key: 0, value: "beans" },
      { key: 1, value: "" },
    ]);
  });
  it("leaves the other rows in place when an earlier item is cleared", () => {
    expect(values(changeRow(startingRows(["beans", "rice"]), 0, ""))).toEqual(["", "rice", ""]);
  });
});

describe("removeRow", () => {
  it("removes one item and keeps the empty last row", () => {
    expect(values(removeRow(startingRows(["beans", "rice"]), 0))).toEqual(["rice", ""]);
    expect(values(removeRow(startingRows(["beans"]), 0))).toEqual([""]);
  });
});
