interface PlannedItem {
  source: "recipe" | "adhoc";
  claimedBy: string | null;
}

export function changeMealWarning(items: PlannedItem[]): string | undefined {
  if (items.some((item) => item.claimedBy !== null)) {
    return "This clears the current items and everyone's claims.";
  }
  if (items.some((item) => item.source === "adhoc")) {
    return "This clears the current items, including the ones people added.";
  }
  return undefined;
}
