import { readFileSync } from "node:fs";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// The studies migration runs once, against real groups with real meetings, so
// it is tested on a database that stops just short of it. Every group that has
// meetings gets one current study, named after the group, holding all of them.

const journal = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8")) as {
  entries: { tag: string }[];
};
const statements = (tag: string) =>
  readFileSync(`drizzle/${tag}.sql`, "utf8").split("--> statement-breakpoint");

describe("studies migration", () => {
  const name = `studies_migration_${crypto.randomUUID().replace(/-/g, "")}`;
  const admin = new Pool({ connectionString: process.env.DATABASE_URL });
  let db: Pool;

  beforeAll(async () => {
    await admin.query(`create database ${name}`);
    const url = new URL(process.env.DATABASE_URL!);
    url.pathname = `/${name}`;
    db = new Pool({ connectionString: url.toString() });

    const at = journal.entries.findIndex(({ tag }) =>
      statements(tag).some((statement) => statement.includes('CREATE TABLE "studies"')),
    );
    expect(at, "a migration that creates studies").toBeGreaterThan(0);
    for (const { tag } of journal.entries.slice(0, at)) {
      for (const statement of statements(tag)) await db.query(statement);
    }

    await db.query(`insert into "user" (id, name, email, email_verified, created_at, updated_at)
      values ('ann', 'Ann', 'ann@example.com', true, now(), now())`);
    await db.query(`insert into organization (id, name, slug, created_at) values
      ('hurry', 'The Ruthless Elimination of Hurry', 'hurry', now()),
      ('empty', 'Brand new', 'empty', now())`);
    await db.query(`insert into meetings (id, group_id, title, date, created_by, created_at)
      select 'week' || n, 'hurry', 'Week ' || n, date '2026-09-29' + (n - 1) * 7, 'ann',
        timestamp '2026-09-20' + n * interval '1 day'
      from generate_series(1, 8) n`);

    for (const statement of statements(journal.entries[at].tag)) await db.query(statement);
  });

  afterAll(async () => {
    await db?.end();
    await admin.query(`drop database if exists ${name}`);
    await admin.end();
  });

  it("gathers a group's meetings into one current study named after the group", async () => {
    const { rows: studies } = await db.query(`select id, group_id, title, ended_at from studies`);
    expect(studies).toEqual([
      { id: expect.any(String), group_id: "hurry", title: "The Ruthless Elimination of Hurry", ended_at: null },
    ]);
    const { rows: meetings } = await db.query(`select study_id from meetings`);
    expect(meetings).toHaveLength(8);
    expect(new Set(meetings.map((m) => m.study_id))).toEqual(new Set([studies[0].id]));
  });
});
