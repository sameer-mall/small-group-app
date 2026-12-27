import { expect, test } from "@playwright/test";
import { expectApp, memberContext, signIn } from "./helpers";

test("members post to the wall, joining holds assigning, and each poster gets the other's request", async ({ browser }) => {
  const run = Date.now();
  const aliceRequest = `For my dad's surgery ${run}`;
  const bobRequest = `For a new job ${run}`;
  const today = new Date().toLocaleDateString("en-CA");

  const alice = await (await memberContext(browser)).newPage();
  await signIn(alice, `prayer-alice-${run}@example.com`, "Alice");
  await alice.getByRole("link", { name: "Create a group" }).click();
  await alice.getByLabel("Group name").fill(`Wall ${run}`);
  await alice.getByRole("button", { name: "Create group" }).click();
  await expectApp(alice.getByRole("button", { name: `Wall ${run}` })).toBeVisible();

  await alice.getByRole("link", { name: "Group" }).click();
  const inviteUrl = await alice.getByTestId("invite-url").innerText();
  const bob = await (await memberContext(browser)).newPage();
  await signIn(bob, `prayer-bob-${run}@example.com`, "Bob");
  await bob.goto(new URL(inviteUrl).pathname);
  await bob.getByRole("button", { name: "Ask to join" }).click();
  await expectApp(bob.getByText("Waiting for approval")).toBeVisible();
  await alice.reload();
  await alice.getByRole("button", { name: "Approve" }).click();
  await expectApp(alice.getByTestId("member-row").filter({ hasText: "Bob" })).toBeVisible();

  const carol = await (await memberContext(browser)).newPage();
  await signIn(carol, `prayer-carol-${run}@example.com`, "Carol");
  await carol.goto(new URL(inviteUrl).pathname);
  await carol.getByRole("button", { name: "Ask to join" }).click();
  await expectApp(carol.getByText("Waiting for approval")).toBeVisible();
  await alice.reload();
  await alice.getByRole("button", { name: "Approve" }).click();
  await expectApp(alice.getByTestId("member-row").filter({ hasText: "Carol" })).toBeVisible();

  await alice.getByRole("link", { name: "Meetings" }).click();
  await alice.getByRole("button", { name: "Plan a meeting" }).click();
  await alice.getByPlaceholder("Meeting title").fill(`Week ${run}`);
  await alice.locator('input[name="date"]').fill(today);
  await alice.getByRole("button", { name: "Create meeting" }).click();
  const meetingLink = alice.getByRole("link", { name: new RegExp(`Week ${run}`) });
  await expectApp(meetingLink).toBeVisible();
  await meetingLink.click();
  await expectApp(alice.getByRole("link", { name: "Prayer wall" })).toBeVisible();

  await alice.getByRole("link", { name: "Prayer wall" }).click();
  await alice.waitForURL(/\/prayers$/);
  await expectApp(alice.getByRole("heading", { name: "Prayer wall" })).toBeVisible();
  const wallPath = new URL(alice.url()).pathname;

  await alice.getByRole("button", { name: "Share a request" }).click();
  await alice.getByLabel("Your request").fill(aliceRequest);
  await alice.getByRole("button", { name: "Post to the wall" }).click();
  await expectApp(alice.getByTestId("wall-request").filter({ hasText: aliceRequest })).toBeVisible();

  await bob.goto(wallPath.replace("/prayers", ""));
  await bob.getByRole("button", { name: "Share a request" }).click();
  await bob.waitForURL(/\/prayers$/);
  await bob.getByLabel("Your request").fill(bobRequest);
  await bob.getByRole("button", { name: "Post to the wall" }).click();
  await expectApp(bob.getByTestId("wall-request").filter({ hasText: aliceRequest })).toBeVisible();
  await expectApp(alice.getByTestId("wall-request").filter({ hasText: bobRequest })).toBeVisible();

  await carol.goto(wallPath);
  await carol.getByRole("button", { name: "Share a request" }).click();
  await expectApp(alice.getByText("Waiting on Carol before prayers are assigned")).toBeVisible();
  await carol.getByRole("button", { name: "Not this week" }).click();

  await alice.getByRole("button", { name: "Assign prayers" }).click();
  await alice.getByRole("dialog").getByRole("button", { name: "Assign prayers" }).click();
  await expectApp(alice.getByText("You're praying for")).toBeVisible();
  await expectApp(alice.getByRole("blockquote")).toHaveText(bobRequest);
  await bob.reload();
  await expectApp(bob.getByRole("blockquote")).toHaveText(aliceRequest);
  await expectApp(bob.getByText("Someone is praying for this")).toBeVisible();

  await alice.getByRole("link", { name: "Prayers" }).click();
  await expectApp(alice.getByRole("heading", { name: "Prayers", exact: true })).toBeVisible();
  await expectApp(alice.getByText(bobRequest)).toBeVisible();
  await expect(alice.getByText("Bob", { exact: true })).toBeVisible();
});

test("Edit my request stays disabled while the submit is in flight", async ({ browser }) => {
  const run = Date.now();
  const request = `For patience ${run}`;
  const today = new Date().toLocaleDateString("en-CA");

  const alice = await (await memberContext(browser)).newPage();
  await signIn(alice, `prayer-race-${run}@example.com`, "Alice");
  await alice.getByRole("link", { name: "Create a group" }).click();
  await alice.getByLabel("Group name").fill(`Race ${run}`);
  await alice.getByRole("button", { name: "Create group" }).click();
  await expectApp(alice.getByRole("button", { name: `Race ${run}` })).toBeVisible();

  await alice.getByRole("link", { name: "Meetings" }).click();
  await alice.getByRole("button", { name: "Plan a meeting" }).click();
  await alice.getByPlaceholder("Meeting title").fill(`Week ${run}`);
  await alice.locator('input[name="date"]').fill(today);
  await alice.getByRole("button", { name: "Create meeting" }).click();
  const meetingLink = alice.getByRole("link", { name: new RegExp(`Week ${run}`) });
  await expectApp(meetingLink).toBeVisible();
  await meetingLink.click();
  await alice.getByRole("link", { name: "Prayer wall" }).click();
  await alice.waitForURL(/\/prayers$/);
  await expectApp(alice.getByRole("button", { name: "Share a request" })).toBeVisible();

  await alice.getByRole("button", { name: "Share a request" }).click();
  await alice.getByLabel("Your request").fill(request);

  await alice.route("**/*", async (route) => {
    const req = route.request();
    if (req.method() === "POST" && req.headers()["next-action"]) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    await route.continue();
  });

  await alice.getByRole("button", { name: "Post to the wall" }).click();

  const editButton = alice.getByRole("button", { name: "Edit my request" });
  await expect(editButton).toBeVisible();
  await expect(editButton).toBeDisabled();

  await expectApp(editButton).toBeEnabled();

  await editButton.click();
  await expect(alice.getByLabel("Your request")).toHaveValue(request);

  await alice.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(alice.getByLabel("Your request")).toHaveCount(0);
  await expect(editButton).toBeVisible();

  await alice.unrouteAll({ behavior: "wait" });
});

test("an edit's error is gone once the edit is cancelled", async ({ browser }) => {
  const run = Date.now();
  const page = await (await memberContext(browser)).newPage();
  await signIn(page, `prayers-cancel-${run}@example.com`, "Alice");
  await page.getByRole("link", { name: "Create a group" }).click();
  await page.getByLabel("Group name").fill(`Cancel ${run}`);
  await page.getByRole("button", { name: "Create group" }).click();
  await expectApp(page.getByRole("button", { name: `Cancel ${run}` })).toBeVisible();
  await page.getByRole("button", { name: "Plan a meeting" }).click();
  await page.getByPlaceholder("Meeting title").fill(`Week ${run}`);
  await page.locator('input[name="date"]').fill(new Date().toLocaleDateString("en-CA"));
  await page.getByRole("button", { name: "Create meeting" }).click();
  await page.getByRole("link", { name: new RegExp(`Week ${run}`) }).click();
  await page.getByRole("button", { name: "Share a request" }).click();

  const request = page.getByLabel("Your request");
  const edit = page.getByRole("button", { name: "Edit my request" });
  const save = page.getByRole("button", { name: "Save", exact: true });
  const refusal = page.getByText("Write your request first.");
  await expectApp(request).toBeVisible();
  await request.fill("For patience");
  await page.getByRole("button", { name: "Post to the wall" }).click();
  await edit.click();
  await request.fill("  ");
  await save.click();
  await expectApp(refusal).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await edit.click();
  await expect(request).toHaveValue("For patience");
  await expect(refusal).toHaveCount(0);

  await request.fill("  ");
  await save.click();
  await expectApp(refusal).toBeVisible();
});
