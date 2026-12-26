import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { user } from "@/db/auth-schema";
import {
  itemClaims,
  mealPlanItems,
  mealPlans,
  meetings,
  recipeItems,
  recipes,
} from "@/db/schema";
import { itemAt } from "@/lib/item-at";
import { requireMembership } from "@/lib/membership";
import { isPgError } from "@/lib/pg-errors";

export interface MealPlanItem {
  id: string;
  label: string;
  position: number;
  source: "recipe" | "adhoc";
  addedBy: string | null;
  claimedBy: string | null;
  claimedByName: string | null;
  claimedByImage: string | null;
}

export interface MealPlan {
  meetingId: string;
  recipeId: string | null;
  recipeName: string | null;
  items: MealPlanItem[];
}

async function requireMeetingMember(userId: string, meetingId: string) {
  const [meeting] = await db
    .select({ id: meetings.id, groupId: meetings.groupId })
    .from(meetings)
    .where(eq(meetings.id, meetingId));
  if (!meeting) throw new Error("not-found");
  const membership = await requireMembership(userId, meeting.groupId);
  return { meeting, membership };
}

export async function setMeal(
  userId: string,
  meetingId: string,
  recipeId: string,
): Promise<{ changed: boolean }> {
  const { meeting } = await requireMeetingMember(userId, meetingId);

  return db.transaction(async (tx) => {
    await tx.select({ id: meetings.id }).from(meetings).where(eq(meetings.id, meetingId)).for("update");
    const [current] = await tx
      .select({ recipeId: mealPlans.recipeId })
      .from(mealPlans)
      .where(eq(mealPlans.meetingId, meetingId));
    if (current?.recipeId === recipeId) return { changed: false };

    const [recipe] = await tx
      .select({ id: recipes.id, groupId: recipes.groupId })
      .from(recipes)
      .where(eq(recipes.id, recipeId));
    if (recipe?.groupId !== meeting.groupId) throw new Error("not-found");

    const items = await tx
      .select({ label: recipeItems.label, position: recipeItems.position })
      .from(recipeItems)
      .where(eq(recipeItems.recipeId, recipeId))
      .orderBy(asc(recipeItems.position));

    await tx.delete(mealPlanItems).where(eq(mealPlanItems.meetingId, meetingId));
    await tx
      .insert(mealPlans)
      .values({ meetingId, recipeId, setBy: userId, setAt: new Date() })
      .onConflictDoUpdate({
        target: mealPlans.meetingId,
        set: { recipeId, setBy: userId, setAt: new Date() },
      });
    if (items.length > 0) {
      await tx.insert(mealPlanItems).values(
        items.map((item) => ({
          meetingId,
          label: item.label,
          position: item.position,
          source: "recipe" as const,
        })),
      );
    }
    return { changed: true };
  });
}

export async function getMealPlan(meetingId: string): Promise<MealPlan | null> {
  const [plan] = await db
    .select({
      meetingId: mealPlans.meetingId,
      recipeId: mealPlans.recipeId,
      recipeName: recipes.name,
    })
    .from(mealPlans)
    .leftJoin(recipes, eq(recipes.id, mealPlans.recipeId))
    .where(eq(mealPlans.meetingId, meetingId));
  if (!plan) return null;

  const items = await db
    .select({
      id: mealPlanItems.id,
      label: mealPlanItems.label,
      position: mealPlanItems.position,
      source: mealPlanItems.source,
      addedBy: mealPlanItems.addedBy,
      claimedBy: itemClaims.userId,
      claimedByName: user.name,
      claimedByImage: user.image,
    })
    .from(mealPlanItems)
    .leftJoin(itemClaims, eq(itemClaims.itemId, mealPlanItems.id))
    .leftJoin(user, eq(user.id, itemClaims.userId))
    .where(eq(mealPlanItems.meetingId, meetingId))
    .orderBy(asc(mealPlanItems.position));

  return { ...plan, items };
}

export async function addAdhocItem(
  userId: string,
  meetingId: string,
  label: string,
): Promise<{ itemId: string }> {
  await requireMeetingMember(userId, meetingId);

  const [plan] = await db
    .select({ meetingId: mealPlans.meetingId })
    .from(mealPlans)
    .where(eq(mealPlans.meetingId, meetingId));
  if (!plan) throw new Error("not-found");

  const positions = await db
    .select({ next: sql<number>`coalesce(max(${mealPlanItems.position}) + 1, 0)::int` })
    .from(mealPlanItems)
    .where(eq(mealPlanItems.meetingId, meetingId));

  const rows = await db
    .insert(mealPlanItems)
    .values({ meetingId, label, position: itemAt(positions, 0).next, source: "adhoc", addedBy: userId })
    .returning({ id: mealPlanItems.id });
  return { itemId: itemAt(rows, 0).id };
}

export async function removeAdhocItem(userId: string, itemId: string): Promise<void> {
  const [item] = await db
    .select({
      id: mealPlanItems.id,
      meetingId: mealPlanItems.meetingId,
      source: mealPlanItems.source,
      addedBy: mealPlanItems.addedBy,
    })
    .from(mealPlanItems)
    .where(eq(mealPlanItems.id, itemId));
  if (!item) throw new Error("not-found");

  const { membership } = await requireMeetingMember(userId, item.meetingId);

  if (item.source !== "adhoc") throw new Error("forbidden");
  if (item.addedBy !== userId && membership.role !== "admin") throw new Error("forbidden");

  const [claimed] = await db
    .select({ itemId: itemClaims.itemId })
    .from(itemClaims)
    .where(eq(itemClaims.itemId, itemId));
  if (claimed) throw new Error("forbidden");

  await db.delete(mealPlanItems).where(eq(mealPlanItems.id, itemId));
}

export async function claimItem(userId: string, itemId: string): Promise<void> {
  const [item] = await db
    .select({ id: mealPlanItems.id, meetingId: mealPlanItems.meetingId })
    .from(mealPlanItems)
    .where(eq(mealPlanItems.id, itemId));
  if (!item) throw new Error("not-found");

  await requireMeetingMember(userId, item.meetingId);

  try {
    await db.insert(itemClaims).values({ itemId, userId, claimedAt: new Date() });
  } catch (err) {
    if (isPgError(err, "uniqueViolation")) throw new Error("already-claimed");
    throw err;
  }
}

export async function releaseItem(userId: string, itemId: string): Promise<void> {
  const released = await db
    .delete(itemClaims)
    .where(and(eq(itemClaims.itemId, itemId), eq(itemClaims.userId, userId)))
    .returning({ itemId: itemClaims.itemId });
  if (released.length === 0) throw new Error("not-claimed");
}
