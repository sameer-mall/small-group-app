import { describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { itemAt } from "@/lib/item-at";
import { db } from "@/db/client";
import { auth } from "@/lib/auth";
import { LATEST_RELEASE_ID } from "@/lib/whats-new";

describe("a new account and what's new", () => {
  it("starts caught up, so a new member never gets a backlog", async () => {
    const ctx = await auth.$context;
    const created = await ctx.internalAdapter.createUser({
      email: `new-${crypto.randomUUID()}@example.com`,
      name: "",
      emailVerified: true,
    });
    const { rows } = await db.execute<{ whats_new_seen: number }>(
      sql`select whats_new_seen from "user" where id = ${created.id}`,
    );
    expect(itemAt(rows, 0).whats_new_seen).toBe(LATEST_RELEASE_ID);
  });
});
