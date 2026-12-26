import type { WallPerson } from "@/lib/prayers";

export function viewerFirst(people: WallPerson[], viewerId: string, label: string) {
  const others = people.filter((p) => p.userId !== viewerId).map((p) => p.name);
  return people.some((p) => p.userId === viewerId) ? [label, ...others] : others;
}

function list(names: string[]) {
  return names.length <= 2 ? names.join(" and ") : `${names.slice(0, -1).join(", ")}, and ${names.at(-1)}`;
}

export function waitingCaption(writing: WallPerson[], viewerId: string) {
  return `Waiting on ${list(viewerFirst(writing, viewerId, "you"))} to post. Prayers can be assigned once everyone who's in has posted.`;
}

export function notJoinedCallout(notJoined: WallPerson[], viewerId: string) {
  const names = notJoined.filter((p) => p.userId !== viewerId).map((p) => p.name);
  if (names.length === 0) return null;
  return `${list(names)} ${names.length === 1 ? "hasn't" : "haven't"} joined. They can still see the wall, but won't get a prayer this week.`;
}
