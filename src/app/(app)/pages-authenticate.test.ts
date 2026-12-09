import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// The (app) layout streams its frame without waiting for the session, so it
// no longer stands between a signed-out request and a page: a page renders
// alongside the layout's own check, not after it. Every page under (app)
// therefore has to ask who is there itself, through one of the DAL guards
// (src/lib/dal.ts).

const APP = __dirname;
const GUARD = /\b(requireUser|requireMember|requireAdmin|requireAccount)\(/;

function pages(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return pages(path);
    return entry.name === "page.tsx" ? [path] : [];
  });
}

describe("pages under (app)", () => {
  it.each(pages(APP).map((path) => [relative(APP, path), path]))("%s checks who is signed in", (_name, path) => {
    expect(readFileSync(path, "utf8")).toMatch(GUARD);
  });
});
