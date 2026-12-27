import { beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { itemAt } from "@/lib/item-at";
import { db } from "@/db/client";
import {
  approveRequest,
  createGroup,
  getInviteCode,
  leaveGroup,
  removeMember,
  requestToJoin,
} from "@/lib/groups";
import { createMeeting } from "@/lib/meetings";
import { createRecipe, updateRecipe } from "@/lib/recipes";
import {
  addAdhocItem,
  claimItem,
  getMealPlan,
  releaseItem,
  removeAdhocItem,
  setMeal,
} from "@/lib/meals";

async function mkUser(id: string, name = id) {
  await db.execute(sql`insert into "user" (id, name, email, email_verified, created_at, updated_at)
    values (${id}, ${name}, ${id + "@example.com"}, true, now(), now()) on conflict do nothing`);
  return id;
}

async function addMember(adminId: string, groupId: string, userId: string) {
  await requestToJoin(userId, await getInviteCode(groupId));
  const req = itemAt((await db.execute<{ id: string }>(
    sql`select id from join_requests where group_id = ${groupId} and user_id = ${userId} and status = 'pending'`,
  )).rows, 0);
  await approveRequest(adminId, req.id);
}

async function mkGroupWithMeal(alice: string, bob: string, name: string) {
  const { groupId } = await createGroup(alice, name);
  await addMember(alice, groupId, bob);
  const { meetingId } = await createMeeting(alice, groupId, {
    title: "Taco Thursday",
    date: "2026-09-10",
  });
  const { recipeId } = await createRecipe(alice, groupId, {
    name: "Taco night",
    items: ["ground beef", "tortilla chips", "shredded cheese"],
  });
  return { groupId, meetingId, recipeId };
}

async function mealPlanOf(meetingId: string) {
  const plan = await getMealPlan(meetingId);
  if (!plan) throw new Error("the meeting has no meal");
  return plan;
}

async function claim(itemId: string, userId: string) {
  await db.execute(
    sql`insert into item_claims (item_id, user_id, claimed_at) values (${itemId}, ${userId}, now())`,
  );
}

describe("meals domain", () => {
  let alice: string, bob: string, carol: string, outsider: string;
  beforeAll(async () => {
    alice = await mkUser(`u_ml_alice_${crypto.randomUUID()}`, "Alice");
    bob = await mkUser(`u_ml_bob_${crypto.randomUUID()}`, "Bob");
    carol = await mkUser(`u_ml_carol_${crypto.randomUUID()}`, "Carol");
    outsider = await mkUser(`u_ml_out_${crypto.randomUUID()}`, "Outsider");
  });

  async function seedPlan() {
    const { groupId } = await createGroup(alice, "Claiming");
    const { meetingId } = await createMeeting(alice, groupId, {
      title: "Taco Thursday",
      date: "2026-09-10",
    });
    const { recipeId } = await createRecipe(alice, groupId, {
      name: "Taco night",
      items: ["ground beef", "tortilla chips", "shredded cheese"],
    });
    await setMeal(alice, meetingId, recipeId);
    const plan = await mealPlanOf(meetingId);
    return { groupId, meetingId, itemId: itemAt(plan.items, 0).id };
  }

  it("setting a meal copies the recipe's items in order", async () => {
    const { meetingId, recipeId } = await mkGroupWithMeal(alice, bob, "Copying");
    await setMeal(alice, meetingId, recipeId);

    const plan = await mealPlanOf(meetingId);
    expect(plan).toMatchObject({ meetingId, recipeId, recipeName: "Taco night" });
    expect(plan.items.map((i) => i.label)).toEqual([
      "ground beef",
      "tortilla chips",
      "shredded cheese",
    ]);
    expect(plan.items.map((i) => i.position)).toEqual([0, 1, 2]);
    expect(plan.items.every((i) => i.source === "recipe")).toBe(true);
    expect(plan.items.every((i) => i.addedBy === null)).toBe(true);
  });

  it("returns null when no meal has been set", async () => {
    const { meetingId } = await mkGroupWithMeal(alice, bob, "No meal");
    expect(await getMealPlan(meetingId)).toBeNull();
  });

  it("editing the recipe afterwards does not change the plan", async () => {
    const { meetingId, recipeId } = await mkGroupWithMeal(alice, bob, "Copy guarantee");
    await setMeal(alice, meetingId, recipeId);

    await updateRecipe(alice, recipeId, { name: "Taco night v2", items: ["nothing but beans"] });

    const plan = await mealPlanOf(meetingId);
    expect(plan.items.map((i) => i.label)).toEqual([
      "ground beef",
      "tortilla chips",
      "shredded cheese",
    ]);
  });

  it("setting a different recipe clears the previous items and their claims", async () => {
    const { groupId, meetingId, recipeId } = await mkGroupWithMeal(alice, bob, "Replacing");
    await setMeal(alice, meetingId, recipeId);

    const before = await mealPlanOf(meetingId);
    await claim(itemAt(before.items, 0).id, bob);

    const { recipeId: soupId } = await createRecipe(alice, groupId, {
      name: "Soup night",
      items: ["broth", "bread"],
    });
    await setMeal(alice, meetingId, soupId);

    const after = await mealPlanOf(meetingId);
    expect(after.recipeName).toBe("Soup night");
    expect(after.items.map((i) => i.label)).toEqual(["broth", "bread"]);
    expect(after.items.every((i) => i.claimedBy === null)).toBe(true);

    const claims = (await db.execute<{
      item_id: string;
    }>(sql`select item_id from item_claims`)).rows;
    expect(claims.map((c) => c.item_id)).not.toContain(itemAt(before.items, 0).id);
  });

  it("setMeal reports whether the meal changed", async () => {
    const { groupId, meetingId, recipeId } = await mkGroupWithMeal(alice, bob, "Changed flag");
    expect(await setMeal(alice, meetingId, recipeId)).toEqual({ changed: true });

    const { recipeId: soupId } = await createRecipe(alice, groupId, {
      name: "Soup night",
      items: ["broth"],
    });
    expect(await setMeal(alice, meetingId, soupId)).toEqual({ changed: true });
  });

  it("picking the recipe that's already set changes nothing and keeps claims", async () => {
    const { meetingId, recipeId } = await mkGroupWithMeal(alice, bob, "Same pick");
    await setMeal(alice, meetingId, recipeId);
    const before = await mealPlanOf(meetingId);
    await claim(itemAt(before.items, 0).id, bob);

    expect(await setMeal(bob, meetingId, recipeId)).toEqual({ changed: false });

    const after = await mealPlanOf(meetingId);
    expect(after.items.map((i) => i.id)).toEqual(before.items.map((i) => i.id));
    expect(itemAt(after.items, 0).claimedBy).toBe(bob);
  });

  it("getMealPlan reports who claimed an item, by name", async () => {
    const { meetingId, recipeId } = await mkGroupWithMeal(alice, bob, "Claim names");
    await setMeal(alice, meetingId, recipeId);

    const plan = await mealPlanOf(meetingId);
    await claim(itemAt(plan.items, 1).id, bob);

    const after = await mealPlanOf(meetingId);
    expect(itemAt(after.items, 1)).toMatchObject({ claimedBy: bob, claimedByName: "Bob", claimedByImage: null });
    expect(itemAt(after.items, 0)).toMatchObject({ claimedBy: null, claimedByName: null, claimedByImage: null });
  });

  it("addAdhocItem records the adder and appends after the recipe items", async () => {
    const { meetingId, recipeId } = await mkGroupWithMeal(alice, bob, "Ad-hoc append");
    await setMeal(alice, meetingId, recipeId);

    const { itemId } = await addAdhocItem(bob, meetingId, "brownies");

    const plan = await mealPlanOf(meetingId);
    expect(plan.items.map((i) => i.label)).toEqual([
      "ground beef",
      "tortilla chips",
      "shredded cheese",
      "brownies",
    ]);
    const added = plan.items.find((i) => i.id === itemId);
    expect(added).toMatchObject({
      position: 3,
      source: "adhoc",
      addedBy: bob,
    });
  });

  it("removeAdhocItem lets the member who added it remove it", async () => {
    const { meetingId, recipeId } = await mkGroupWithMeal(alice, bob, "Adder removes");
    await setMeal(alice, meetingId, recipeId);
    const { itemId } = await addAdhocItem(bob, meetingId, "brownies");

    await removeAdhocItem(bob, itemId);

    const plan = await mealPlanOf(meetingId);
    expect(plan.items.map((i) => i.label)).not.toContain("brownies");
  });

  it("removeAdhocItem lets an admin remove someone else's item", async () => {
    const { meetingId, recipeId } = await mkGroupWithMeal(alice, bob, "Admin removes");
    await setMeal(alice, meetingId, recipeId);
    const { itemId } = await addAdhocItem(bob, meetingId, "brownies");

    await removeAdhocItem(alice, itemId);

    const plan = await mealPlanOf(meetingId);
    expect(plan.items.map((i) => i.label)).not.toContain("brownies");
  });

  it("removeAdhocItem refuses another plain member", async () => {
    const { groupId, meetingId, recipeId } = await mkGroupWithMeal(alice, bob, "Other member");
    await addMember(alice, groupId, carol);
    await setMeal(alice, meetingId, recipeId);
    const { itemId } = await addAdhocItem(bob, meetingId, "brownies");

    await expect(removeAdhocItem(carol, itemId)).rejects.toThrow("forbidden");
  });

  it("removeAdhocItem refuses once the item is claimed", async () => {
    const { meetingId, recipeId } = await mkGroupWithMeal(alice, bob, "Claimed adhoc");
    await setMeal(alice, meetingId, recipeId);
    const { itemId } = await addAdhocItem(bob, meetingId, "brownies");
    await claim(itemId, alice);

    await expect(removeAdhocItem(bob, itemId)).rejects.toThrow("forbidden");
  });

  it("removeAdhocItem refuses a copied recipe item", async () => {
    const { meetingId, recipeId } = await mkGroupWithMeal(alice, bob, "Not adhoc");
    await setMeal(alice, meetingId, recipeId);
    const plan = await mealPlanOf(meetingId);

    await expect(removeAdhocItem(alice, itemAt(plan.items, 0).id)).rejects.toThrow("forbidden");
  });

  it("non-members cannot set a meal or add an item", async () => {
    const { meetingId, recipeId } = await mkGroupWithMeal(alice, bob, "Sealed meal");

    await expect(setMeal(outsider, meetingId, recipeId)).rejects.toThrow("forbidden");
    await setMeal(alice, meetingId, recipeId);
    await expect(addAdhocItem(outsider, meetingId, "intruder")).rejects.toThrow("forbidden");
  });

  it("a recipe from another group cannot be planted in this meeting", async () => {
    const { meetingId } = await mkGroupWithMeal(alice, bob, "Target group");
    const { groupId: otherGroupId } = await createGroup(carol, "Other group");
    const { recipeId: foreignRecipeId } = await createRecipe(carol, otherGroupId, {
      name: "Foreign",
      items: ["x"],
    });

    await expect(setMeal(alice, meetingId, foreignRecipeId)).rejects.toThrow("not-found");
  });

  it("setMeal throws not-found for a meeting that does not exist", async () => {
    const { recipeId } = await mkGroupWithMeal(alice, bob, "Missing meeting");
    await expect(setMeal(alice, crypto.randomUUID(), recipeId)).rejects.toThrow("not-found");
  });
  it("one member claims an item; a second claimer is rejected", async () => {
    const { groupId, meetingId, itemId } = await seedPlan();
    await addMember(alice, groupId, bob);

    await claimItem(alice, itemId);
    await expect(claimItem(bob, itemId)).rejects.toThrow("already-claimed");

    const plan = await mealPlanOf(meetingId);
    expect(itemAt(plan.items, 0).claimedBy).toBe(alice);
  });

  it("exactly one of many simultaneous claims wins", async () => {
    const { groupId, meetingId, itemId } = await seedPlan();
    await addMember(alice, groupId, bob);
    await addMember(alice, groupId, carol);

    const claimers = [alice, bob, carol, alice, bob, carol, alice, bob];
    const results = await Promise.allSettled(
      claimers.map((claimer) => claimItem(claimer, itemId)),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    for (const rejected of results.filter((r) => r.status === "rejected")) {
      expect(rejected).toMatchObject({ reason: { message: "already-claimed" } });
    }

    const plan = await mealPlanOf(meetingId);
    expect(itemAt(plan.items, 0).claimedBy).not.toBeNull();
  });

  it("only the claimer can release; releasing a free item throws", async () => {
    const { groupId, itemId } = await seedPlan();
    await addMember(alice, groupId, bob);

    await claimItem(alice, itemId);
    await expect(releaseItem(bob, itemId)).rejects.toThrow("not-claimed");
    await releaseItem(alice, itemId);
    await expect(releaseItem(alice, itemId)).rejects.toThrow("not-claimed");
  });

  it("a non-member cannot claim", async () => {
    const { itemId } = await seedPlan();
    await expect(claimItem(outsider, itemId)).rejects.toThrow("forbidden");
  });

  it("claiming a item that does not exist throws not-found", async () => {
    await expect(claimItem(alice, crypto.randomUUID())).rejects.toThrow("not-found");
  });

  it("a released item can be claimed again, by someone else", async () => {
    const { groupId, meetingId, itemId } = await seedPlan();
    await addMember(alice, groupId, bob);

    await claimItem(alice, itemId);
    await releaseItem(alice, itemId);
    await claimItem(bob, itemId);

    const plan = await mealPlanOf(meetingId);
    expect(itemAt(plan.items, 0)).toMatchObject({ claimedBy: bob, claimedByName: "Bob" });
  });

  it.each([
    ["leaving", (_admin: string, groupId: string, memberId: string) => leaveGroup(memberId, groupId)],
    ["being removed", (admin: string, groupId: string, memberId: string) => removeMember(admin, groupId, memberId)],
  ])("%s frees a member's claims on coming meals and keeps past ones", async (_how, depart) => {
    const { groupId, meetingId: past, recipeId } = await mkGroupWithMeal(alice, bob, "Departures");
    const { meetingId: tonight } = await createMeeting(alice, groupId, {
      title: "Tonight",
      date: new Date().toISOString().slice(0, 10),
    });
    const other = await mkGroupWithMeal(alice, bob, "Still a member here");
    await db.execute(sql`update meetings set date = '2020-01-01' where id = ${past}`);
    await db.execute(sql`update meetings set date = '2099-01-01' where id = ${other.meetingId}`);
    const claimed = [
      { meetingId: past, recipeId },
      { meetingId: tonight, recipeId },
      other,
    ];
    for (const { meetingId, recipeId } of claimed) {
      await setMeal(alice, meetingId, recipeId);
      const { items } = await mealPlanOf(meetingId);
      await claimItem(bob, itemAt(items, 0).id);
      await claimItem(alice, itemAt(items, 1).id);
    }

    await depart(alice, groupId, bob);

    const claimers = async (meetingId: string) =>
      (await mealPlanOf(meetingId)).items.map((item) => item.claimedBy);
    expect(await claimers(tonight)).toEqual([null, alice, null]);
    expect(await claimers(past)).toEqual([bob, alice, null]);
    expect(await claimers(other.meetingId)).toEqual([bob, alice, null]);
  });
});
