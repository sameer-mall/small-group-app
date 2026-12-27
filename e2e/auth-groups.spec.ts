import { expect, test } from "@playwright/test";
import { expectApp, memberContext, signIn } from "./helpers";

test("two users: create group, invite, approve, member arrives", async ({ browser }) => {
  const run = Date.now();

  const alice = await (await memberContext(browser)).newPage();
  await signIn(alice, `alice-${run}@example.com`, "Alice");
  await alice.getByRole("link", { name: "Create a group" }).click();
  await alice.getByLabel("Group name").fill(`Tuesday ${run}`);
  await alice.getByRole("button", { name: "Create group" }).click();
  await expectApp(alice.getByRole("button", { name: `Tuesday ${run}` })).toBeVisible();

  await alice.getByRole("link", { name: "Group" }).click();
  await expectApp(alice.getByText(/\/join\//)).toBeVisible();
  const inviteUrl = `http://${await alice.getByText(/\/join\//).innerText()}`;

  const bob = await (await memberContext(browser)).newPage();
  await signIn(bob, `bob-${run}@example.com`, "Bob");
  await bob.goto(new URL(inviteUrl).pathname);
  await bob.getByRole("button", { name: "Ask to join" }).click();
  await expectApp(bob.getByText("Waiting for approval")).toBeVisible();

  await alice.reload();
  await alice.getByRole("button", { name: "Approve" }).click();
  await expectApp(
    alice.getByRole("button", { name: "Manage Bob" }),
  ).toBeVisible();

  await bob.goto("/");
  await expectApp(bob.getByRole("button", { name: `Tuesday ${run}` })).toBeVisible();
});

test("switcher menu creates a second group and switches back", async ({ browser }) => {
  const run = Date.now();

  const carol = await (await memberContext(browser)).newPage();
  await signIn(carol, `carol-${run}@example.com`, "Carol");

  await carol.getByRole("link", { name: "Create a group" }).click();
  await carol.getByLabel("Group name").fill(`Tuesday ${run}`);
  await carol.getByRole("button", { name: "Create group" }).click();
  await expectApp(carol.getByRole("button", { name: `Tuesday ${run}` })).toBeVisible();

  await carol.getByRole("button", { name: `Tuesday ${run}` }).click();
  await carol.getByRole("menuitem", { name: "Create a group" }).click();
  await carol.getByLabel("Group name").fill(`Thursday ${run}`);
  await carol.getByRole("button", { name: "Create group" }).click();
  await expectApp(carol.getByRole("button", { name: `Thursday ${run}` })).toBeVisible();

  await carol.getByRole("button", { name: `Thursday ${run}` }).click();
  await expectApp(
    carol.getByRole("menu").getByText(`Thursday ${run}`),
  ).toBeVisible();
  await carol.getByRole("menuitem", { name: `Tuesday ${run}` }).click();
  await expectApp(carol.getByRole("button", { name: `Tuesday ${run}` })).toBeVisible();
});

test("removing a member asks first, and group changes survive a lost connection", async ({ browser }) => {
  const run = Date.now();
  const context = await memberContext(browser, { serviceWorkers: "block" });
  const page = await context.newPage();
  await signIn(page, `remove-admin-${run}@example.com`, "Alice");
  await page.getByRole("link", { name: "Create a group" }).click();
  await page.getByLabel("Group name").fill(`Remove ${run}`);
  await page.getByRole("button", { name: "Create group" }).click();
  await expectApp(page.getByRole("button", { name: `Remove ${run}` })).toBeVisible();
  await page.getByRole("link", { name: "Group" }).click();
  const invite = await page.getByText(/\/join\//).innerText();

  const bob = await (await memberContext(browser)).newPage();
  await signIn(bob, `remove-member-${run}@example.com`, "Bob");
  await bob.goto(invite.slice(invite.indexOf("/join/")));
  await bob.getByRole("button", { name: "Ask to join" }).click();
  await expectApp(bob.getByText("Waiting for approval")).toBeVisible();

  const unreachable = page.getByText("Couldn't reach the server. Check your connection and try again.");
  const approve = page.getByRole("button", { name: "Approve" });
  const manageBob = page.getByRole("button", { name: "Manage Bob" });
  const sheet = page.getByRole("dialog");
  await page.reload();
  await context.setOffline(true);
  await approve.click();
  await expect(unreachable).toBeVisible();
  await context.setOffline(false);
  await approve.click();
  await expectApp(manageBob).toBeVisible();

  await manageBob.click();
  await sheet.getByRole("button", { name: "Remove from group" }).click();
  await expect(sheet.getByRole("heading", { name: "Remove Bob?" })).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Cancel" })).toBeFocused();
  await sheet.getByRole("button", { name: "Cancel" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(manageBob).toBeVisible();

  await manageBob.click();
  await sheet.getByRole("button", { name: "Remove from group" }).click();
  await context.setOffline(true);
  await sheet.getByRole("button", { name: "Remove from group" }).click();
  await expect(sheet.getByRole("heading", { name: "Remove Bob?" })).toBeVisible();
  await expect(unreachable).toBeVisible();
  await context.setOffline(false);
  await sheet.getByRole("button", { name: "Remove from group" }).click();
  await expectApp(manageBob).toHaveCount(0);
  await expect(sheet).toHaveCount(0);
});
