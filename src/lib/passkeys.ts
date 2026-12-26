import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { passkey } from "@/db/schema";

export const PASSKEY_COOKIE = "sg_passkey";

export interface PasskeySummary {
  id: string;
  name: string | null;
  createdAt: Date | null;
}

export async function passkeysFor(userId: string): Promise<PasskeySummary[]> {
  return db
    .select({ id: passkey.id, name: passkey.name, createdAt: passkey.createdAt })
    .from(passkey)
    .where(eq(passkey.userId, userId))
    .orderBy(asc(passkey.createdAt));
}

export async function passkeyIdForCredential(userId: string, credentialID: string): Promise<string | null> {
  const [row] = await db
    .select({ id: passkey.id })
    .from(passkey)
    .where(and(eq(passkey.userId, userId), eq(passkey.credentialID, credentialID)))
    .limit(1);
  return row?.id ?? null;
}

export async function removePasskey(userId: string, id: string): Promise<void> {
  const rows = await db
    .delete(passkey)
    .where(and(eq(passkey.id, id), eq(passkey.userId, userId)))
    .returning({ id: passkey.id });
  if (rows.length === 0) throw new Error("not-found");
}
