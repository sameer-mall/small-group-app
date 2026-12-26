import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { user } from "@/db/schema";
import { LATEST_RELEASE_ID } from "@/lib/whats-new";

export const displayNameForm = z.object({
  name: z
    .string({ error: "Name can't be empty." })
    .trim()
    .min(1, "Name can't be empty.")
    .max(60, "Keep your name under 60 characters."),
});

export async function updateDisplayName(userId: string, name: string) {
  const updated = await db
    .update(user)
    .set({ name })
    .where(eq(user.id, userId))
    .returning({ id: user.id });
  if (updated.length === 0) throw new Error("not-found");
}

export const releaseIdInput = z.number().int().positive();

export async function markWhatsNewSeen(userId: string, releaseId: number) {
  const seen = Math.min(releaseId, LATEST_RELEASE_ID);
  const updated = await db
    .update(user)
    .set({ whatsNewSeen: sql`greatest(${user.whatsNewSeen}, ${seen})` })
    .where(eq(user.id, userId))
    .returning({ id: user.id });
  if (updated.length === 0) throw new Error("not-found");
}
