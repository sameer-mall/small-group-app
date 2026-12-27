import type { WallPerson } from "@/lib/prayers";

function nameForms(name: string) {
  const [first = name, ...rest] = name.trim().split(/\s+/);
  const [lastInitial] = rest.at(-1) ?? "";
  return [first, lastInitial ? `${first} ${lastInitial}.` : first, name];
}

export function shortName(person: WallPerson, everyone: WallPerson[]) {
  const others = everyone.filter((p) => p.userId !== person.userId).map((p) => nameForms(p.name));
  const isTaken = (form: string, length: number) =>
    others.some((forms) => forms[length]?.toLowerCase() === form.toLowerCase());
  return nameForms(person.name).find((form, length) => !isTaken(form, length)) ?? person.name;
}

export function viewerFirst(people: WallPerson[], viewerId: string, label: string) {
  const others = people.filter((p) => p.userId !== viewerId).map((p) => p.name);
  return people.some((p) => p.userId === viewerId) ? [label, ...others] : others;
}

function list(names: string[]) {
  return names.length <= 2 ? names.join(" and ") : `${names.slice(0, -1).join(", ")}, and ${names.at(-1)}`;
}

function waitedOn(writing: WallPerson[], viewerId: string) {
  const names = viewerFirst(writing, viewerId, "you");
  if (names.length <= 3) return list(names);
  return names[0] === "you" ? `you and ${names.length - 1} others` : `${names.length} people`;
}

export function waitingCaption(writing: WallPerson[], viewerId: string) {
  return `Waiting on ${waitedOn(writing, viewerId)} before prayers are assigned`;
}

export function notJoinedCallout(notJoined: WallPerson[], viewerId: string) {
  const names = notJoined.filter((p) => p.userId !== viewerId).map((p) => p.name);
  if (names.length === 0) return null;
  return `${list(names)} ${names.length === 1 ? "hasn't" : "haven't"} joined, so they won't get a prayer this week.`;
}

export function nothingToPrayForCopy(posted: boolean) {
  return posted ? "There isn't a request for you this week." : "Prayers were assigned before you posted.";
}
