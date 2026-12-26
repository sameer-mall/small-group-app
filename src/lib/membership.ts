import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { member } from "@/db/auth-schema";

export type Role = "admin" | "member";

export async function getMembership(
  groupId: string,
  userId: string,
): Promise<{ role: Role } | null> {
  const [row] = await db
    .select({ role: member.role })
    .from(member)
    .where(and(eq(member.organizationId, groupId), eq(member.userId, userId)));
  return row ? { role: row.role === "admin" ? "admin" : "member" } : null;
}

export async function requireMembership(
  userId: string,
  groupId: string,
): Promise<{ role: Role }> {
  const membership = await getMembership(groupId, userId);
  if (!membership) throw new Error("forbidden");
  return membership;
}

export async function requireAdminMembership(
  userId: string,
  groupId: string,
): Promise<{ role: Role }> {
  const membership = await getMembership(groupId, userId);
  if (membership?.role !== "admin") throw new Error("forbidden");
  return membership;
}
