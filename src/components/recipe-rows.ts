import { itemAt } from "@/lib/item-at";

export interface RecipeRow {
  key: number;
  value: string;
}

function isBlank(row: RecipeRow): boolean {
  return row.value.trim() === "";
}

function withEmptyLastRow(rows: RecipeRow[]): RecipeRow[] {
  const key = Math.max(-1, ...rows.map((row) => row.key)) + 1;
  return [...rows, { key, value: "" }];
}

export function startingRows(labels: string[]): RecipeRow[] {
  return withEmptyLastRow(labels.map((value, key) => ({ key, value })));
}

export function changeRow(rows: RecipeRow[], key: number, value: string): RecipeRow[] {
  const changed = rows.map((row) => (row.key === key ? { key, value } : row));
  if (!isBlank(itemAt(changed, changed.length - 1))) return withEmptyLastRow(changed);

  const beforeLast = changed.at(-2);
  const clearedTheRowBeforeLast = beforeLast?.key === key && isBlank(beforeLast);
  return clearedTheRowBeforeLast ? changed.slice(0, -1) : changed;
}

export function removeRow(rows: RecipeRow[], key: number): RecipeRow[] {
  return rows.filter((row) => row.key !== key);
}
