const TAB_SCREENS = ["/", "/recipes", "/prayers", "/group", "/settings"];

export function isTabScreen(path: string): boolean {
  return TAB_SCREENS.includes(path);
}

export function nextJourney(journey: string[], path: string): string[] {
  if (isTabScreen(path)) return [path];
  const earlier = journey.indexOf(path);
  if (earlier !== -1) return journey.slice(0, earlier + 1);
  return [...journey, path];
}

export interface BackTarget {
  href: string;
  label: string;
}

export function backTarget(journey: string[]): BackTarget | null {
  const current = journey.at(-1);
  if (current === undefined || isTabScreen(current)) return null;
  const href = journey.at(-2) ?? parentOf(current);
  return { href, label: labelFor(href) };
}

function parentOf(path: string): string {
  if (/^\/recipes\/[^/]+\/edit$/.test(path)) return path.slice(0, -"/edit".length);
  if (path.startsWith("/recipes/")) return "/recipes";
  if (path.startsWith("/notes/")) return "/notes";
  if (path.startsWith("/settings/")) return "/settings";
  if (path.startsWith("/studies/")) return "/studies";
  if (/^\/meetings\/[^/]+\/prayers$/.test(path)) return path.slice(0, -"/prayers".length);
  return "/";
}

const LABELS: Record<string, string> = {
  "/": "Meetings",
  "/recipes": "Recipes",
  "/prayers": "My prayers",
  "/group": "Group",
  "/notes": "My notes",
  "/studies": "Studies",
  "/settings": "Settings",
  "/settings/whats-new": "What's new",
};

function labelFor(path: string): string {
  if (LABELS[path]) return LABELS[path];
  if (/^\/meetings\/[^/]+$/.test(path)) return "Meeting";
  if (/^\/studies\/[^/]+$/.test(path)) return "Study";
  if (/^\/recipes\/[^/]+$/.test(path) && path !== "/recipes/new") return "Recipe";
  return "Back";
}
