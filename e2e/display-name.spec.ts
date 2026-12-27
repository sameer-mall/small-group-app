import { expect, test } from "@playwright/test";
import { expectApp, memberContext, signIn } from "./helpers";

test("a refused name stays typed, and a new one shows on meal claims, the prayer wall, and the member list", async ({ browser }) => {
  const run = Date.now();
  const recipeName = `Soup night ${run}`;
  const meetingTitle = `Week ${run}`;
  const newName = `Alicia ${run}`;
  const today = new Date().toLocaleDateString("en-CA");
  const options = { serviceWorkers: "block" as const };

  const alice = await (await memberContext(browser, options)).newPage();
  await signIn(alice, `rename-alice-${run}@example.com`, "Alice");
  await alice.getByRole("link", { name: "Create a group" }).click();
  await alice.getByLabel("Group name").fill(`Rename ${run}`);
  await alice.getByRole("button", { name: "Create group" }).click();
  await expectApp(alice.getByRole("button", { name: `Rename ${run}` })).toBeVisible();

  await alice.getByRole("link", { name: "Group" }).click();
  await alice.getByRole("button", { name: "Group actions" }).click();
  await alice.getByRole("menuitem", { name: "Rename" }).click();
  const groupName = alice.locator('input[name="name"]');
  await groupName.fill("  ");
  await alice.getByRole("button", { name: "Save" }).click();
  await expectApp(alice.getByText("Group name can't be empty.")).toBeVisible();
  await expect(groupName).toHaveValue("  ");
  await groupName.fill(`Renamed ${run}`);
  await alice.getByRole("button", { name: "Save" }).click();
  await expectApp(alice.getByRole("heading", { name: `Renamed ${run}` })).toBeVisible();
  const inviteUrl = `http://${await alice.getByText(/\/join\//).innerText()}`;
  const bob = await (await memberContext(browser, options)).newPage();
  await signIn(bob, `rename-bob-${run}@example.com`, "Bob");
  await bob.goto(new URL(inviteUrl).pathname);
  await bob.getByRole("button", { name: "Ask to join" }).click();
  await expectApp(bob.getByText("Waiting for approval")).toBeVisible();
  await alice.reload();
  await alice.getByRole("button", { name: "Approve" }).click();
  await expectApp(alice.getByRole("button", { name: "Manage Bob" })).toBeVisible();

  await alice.getByRole("link", { name: "Recipes" }).click();
  await alice.getByRole("link", { name: "Add a recipe" }).click();
  await alice.getByPlaceholder("Recipe name").fill(recipeName);
  await alice.getByPlaceholder("What someone brings").fill("bread");
  await alice.getByRole("button", { name: "Save recipe" }).click();
  await expectApp(alice.getByText(recipeName)).toBeVisible();

  await alice.getByRole("link", { name: "Meetings" }).click();
  await alice.getByRole("button", { name: "Plan a meeting" }).click();
  await alice.getByPlaceholder("Meeting title").fill(meetingTitle);
  await alice.locator('input[name="date"]').fill(today);
  await alice.getByRole("button", { name: "Create meeting" }).click();
  const meetingLink = alice.getByRole("link", { name: new RegExp(meetingTitle) });
  await expectApp(meetingLink).toBeVisible();
  await meetingLink.click();
  await alice.getByRole("button", { name: "Pick a recipe" }).click();
  await alice.getByRole("button", { name: new RegExp(recipeName) }).click();
  const aliceMeal = alice.locator("section").filter({ hasText: recipeName });
  await aliceMeal.getByRole("button", { name: "Claim" }).click();
  await expectApp(aliceMeal.getByRole("button", { name: "Release" })).toBeVisible();
  const meetingPath = new URL(alice.url()).pathname;

  await bob.goto(meetingPath);
  const bobMeal = bob.locator("section").filter({ hasText: recipeName });
  await expectApp(bobMeal.getByText("Alice", { exact: true })).toBeVisible();
  await alice.getByRole("link", { name: "Open the prayer wall" }).click();
  await alice.getByRole("button", { name: "I'm in" }).click();
  await expectApp(alice.getByRole("button", { name: "I'm out" })).toBeVisible();
  const wallPath = new URL(alice.url()).pathname;
  await bob.goto(wallPath);
  const writingRow = (page: typeof bob) => page.getByText("Writing", { exact: true }).locator("..");
  await expectApp(writingRow(bob).getByText("Alice", { exact: true })).toBeVisible();
  await bob.getByRole("link", { name: "Group" }).click();
  await expectApp(bob.getByRole("listitem").filter({ hasText: "Alice" })).toBeVisible();

  await alice.getByRole("link", { name: "Group" }).click();
  await alice.getByRole("link", { name: "Settings" }).click();
  await alice.getByRole("button", { name: /^Edit profile/ }).click();
  await alice.getByRole("dialog").getByRole("textbox").fill("  ");
  await alice.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expectApp(alice.getByText("Name can't be empty.")).toBeVisible();
  await expect(alice.getByRole("dialog").getByRole("textbox")).toHaveValue("  ");
  await alice.getByRole("dialog").getByRole("textbox").fill(newName);
  await alice.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(alice.getByRole("dialog")).toHaveCount(0);
  await expectApp(alice.getByText(newName, { exact: true })).toBeVisible();

  const sw = await alice.request.get("/serwist/sw.js");
  expect(sw.status()).toBe(200);
  expect(sw.headers()["x-nextjs-cache"]).toBe("HIT");

  await bob.getByRole("link", { name: "Meetings" }).click();
  await bob.getByRole("link", { name: new RegExp(meetingTitle) }).click();
  await expectApp(bobMeal.getByText(newName, { exact: true })).toBeVisible();
  await bob.getByRole("link", { name: "Open the prayer wall" }).click();
  await bob.waitForURL(/\/prayers$/);
  await expectApp(writingRow(bob).getByText(newName, { exact: true })).toBeVisible();
  await bob.getByRole("link", { name: "Group" }).click();
  await expectApp(bob.getByRole("listitem").filter({ hasText: newName })).toBeVisible();
});
