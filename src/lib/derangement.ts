import { itemAt } from "@/lib/item-at";

export function derangement(n: number, random: () => number = Math.random): number[] {
  if (!Number.isInteger(n) || n < 2) {
    throw new RangeError("a derangement needs at least 2 items");
  }
  for (;;) {
    const p = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [p[i], p[j]] = [itemAt(p, j), itemAt(p, i)];
    }
    if (p.every((value, index) => value !== index)) return p;
  }
}
