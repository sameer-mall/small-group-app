import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { expectApp, memberContext, signIn } from "./helpers";

const day = (offset: number) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toLocaleDateString("en-CA");
};

async function plan(page: Page, title: string, date: string, study?: string) {
  await page.getByRole("button", { name: "Plan a meeting" }).click();
  await page.getByPlaceholder("Meeting title").fill(title);
  await page.locator('input[name="date"]').fill(date);
  if (study) await page.getByLabel("Study", { exact: true }).selectOption({ label: study });
  await page.getByRole("button", { name: "Create meeting" }).click();
  await expectApp(page.getByRole("dialog")).toBeHidden();
}

async function startStudy(page: Page, title: string) {
  await page.getByRole("dialog").getByLabel("Study name").fill(title);
  await page.getByRole("dialog").getByRole("button", { name: "Start study" }).click();
  await expectApp(page.getByRole("dialog")).toBeHidden();
}

test("a group moves through studies without anyone joining again", async ({ browser }) => {
  const run = Date.now();
  const group = `Studies ${run}`;

  const alice = await (await memberContext(browser)).newPage();
  await signIn(alice, `studies-alice-${run}@example.com`, "Alice");
  await alice.getByRole("link", { name: "Create a group" }).click();
  await alice.getByLabel("Group name").fill(group);
  await alice.getByRole("button", { name: "Create group" }).click();
  await expectApp(alice.getByRole("heading", { name: "Between studies" })).toBeVisible();

  await alice.getByRole("button", { name: "Start a new study" }).click();
  await startStudy(alice, "Romans");
  await expectApp(alice.getByRole("heading", { name: "Romans" })).toBeVisible();
  await plan(alice, "Romans week 1", day(-7));
  await plan(alice, "Romans week 2", day(7));
  await plan(alice, "Cookout", day(3), "No study (social, service night)");
  await plan(alice, "Old social", day(-3), "No study (social, service night)");
  await expectApp(alice.getByText("Current study · 2 meetings")).toBeVisible();
  await expect(alice.getByRole("link", { name: /Cookout/ })).toBeVisible();
  await expect(alice.getByRole("link", { name: /Old social/ })).toBeHidden();

  await alice.getByRole("link", { name: "Group", exact: true }).click();
  const inviteUrl = await alice.getByTestId("invite-url").innerText();
  const bob = await (await memberContext(browser)).newPage();
  await signIn(bob, `studies-bob-${run}@example.com`, "Bob");
  await bob.goto(new URL(inviteUrl).pathname);
  await bob.getByRole("button", { name: "Ask to join" }).click();
  await expectApp(bob.getByText("Waiting for approval")).toBeVisible();
  await alice.reload();
  await alice.getByRole("button", { name: "Approve" }).click();
  await expectApp(alice.getByTestId("member-row").filter({ hasText: "Bob" })).toBeVisible();

  await alice.getByRole("link", { name: "Meetings", exact: true }).click();
  await alice.getByRole("button", { name: group }).click();
  await alice.getByRole("menuitem", { name: "Start a new study" }).click();
  await expect(alice.getByText("Romans and its meetings move to past studies.")).toBeVisible();
  await expect(alice.getByRole("dialog")).toBeFocused();
  await expect(alice.getByText("You can move an upcoming meeting by editing it.")).toBeVisible();
  await startStudy(alice, "James");
  await expectApp(alice.getByRole("heading", { name: "James" })).toBeVisible();
  await expect(alice.getByRole("link", { name: /Romans week/ })).toHaveCount(0);
  await expect(alice.getByRole("link", { name: /Cookout/ })).toBeVisible();

  await alice.getByRole("button", { name: group }).click();
  await alice.getByRole("menuitem", { name: "Romans" }).click();
  await expectApp(alice.getByText(/^Finished · 2 meetings/)).toBeVisible();
  await alice.getByRole("link", { name: /Romans week 2/ }).click();
  await alice.getByRole("button", { name: "Meeting actions" }).click();
  await alice.getByRole("menuitem", { name: "Edit" }).click();
  await expect(alice.getByLabel("Study", { exact: true }).locator("option:checked")).toHaveText("Romans");
  await expect(alice.getByRole("dialog")).toBeFocused();
  await alice.getByLabel("Study", { exact: true }).selectOption({ label: "James" });
  await alice.getByRole("button", { name: "Save changes" }).click();
  await expectApp(alice.getByRole("dialog")).toBeHidden();
  await alice.getByRole("link", { name: "Back to Study", exact: true }).click();
  await expectApp(alice.getByText(/^Finished · 1 meeting/)).toBeVisible();

  await alice.getByRole("link", { name: "Meetings", exact: true }).click();
  await expectApp(alice.getByRole("link", { name: /Romans week 2/ })).toBeVisible();
  await expect(alice.getByText("Finish this study")).toHaveCount(0);
  await alice.getByRole("button", { name: group }).click();
  await alice.getByRole("menuitem", { name: "All studies" }).click();
  await expectApp(alice.getByRole("heading", { name: "Studies", exact: true })).toBeVisible();
  await expect(alice.getByRole("link", { name: /Old social/ })).toBeVisible();
  await alice.getByRole("button", { name: "Study actions" }).click();
  await alice.getByRole("menuitem", { name: "Rename" }).click();
  await alice.getByRole("dialog").getByLabel("Study name").fill("The Letter of James");
  await alice.getByRole("button", { name: "Save", exact: true }).click();
  await expectApp(alice.getByRole("link", { name: /The Letter of James/ })).toBeVisible();
  await alice.getByRole("button", { name: "Study actions" }).click();
  await alice.getByRole("menuitem", { name: "Finish this study" }).click();
  await expect(alice.getByRole("heading", { name: "Finish The Letter of James?" })).toBeVisible();
  await alice.getByRole("button", { name: "Finish study" }).click();
  await expectApp(alice.getByText("Between studies")).toBeVisible();
  await expectApp(alice.getByRole("link", { name: /The Letter of James/ })).toHaveAttribute("href", /^\/studies\//);

  await bob.goto("/");
  await expectApp(bob.getByText("The Letter of James is finished. An admin can start the next one.")).toBeVisible();
  await expect(bob.getByRole("button", { name: "Start a new study" })).toHaveCount(0);
  await bob.getByRole("button", { name: group }).click();
  await expect(bob.getByRole("menuitem", { name: "Start a new study" })).toHaveCount(0);
  await bob.getByRole("menuitem", { name: "All studies" }).click();
  await expectApp(bob.getByRole("link", { name: /Romans/ })).toBeVisible();
  await expect(bob.getByRole("button", { name: "Study actions" })).toHaveCount(0);
});

test("an admin renames the group in Settings", async ({ browser }) => {
  const run = Date.now();
  const page = await (await memberContext(browser)).newPage();
  await signIn(page, `rename-group-${run}@example.com`, "Rae");
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expectApp(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();
  await expect(page.getByText("This group")).toHaveCount(0);

  await page.getByRole("link", { name: "Meetings", exact: true }).click();
  await page.getByRole("link", { name: "Create a group" }).click();
  await page.getByLabel("Group name").fill(`Tuesday ${run}`);
  await page.getByRole("button", { name: "Create group" }).click();
  await expectApp(page.getByRole("button", { name: `Tuesday ${run}` })).toBeVisible();

  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expectApp(page.getByText("1 member · you're an admin")).toBeVisible();
  await page.getByRole("button", { name: "Rename group" }).click();
  await page.getByRole("dialog").getByLabel("Group name").fill(`Wednesday night ${run}`);
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expectApp(page.getByRole("dialog")).toBeHidden();
  await expectApp(page.getByText(`Wednesday night ${run}`)).toBeVisible();
  await page.getByRole("link", { name: "Meetings", exact: true }).click();
  await expectApp(page.getByRole("button", { name: `Wednesday night ${run}` })).toBeVisible();
});

test("planning into a study that just finished says what to do next", async ({ browser }) => {
  const run = Date.now();
  const context = await memberContext(browser);
  const page = await context.newPage();
  await signIn(page, `study-finished-${run}@example.com`, "Fay");
  await page.getByRole("link", { name: "Create a group" }).click();
  await page.getByLabel("Group name").fill(`Finished ${run}`);
  await page.getByRole("button", { name: "Create group" }).click();
  await page.getByRole("button", { name: "Start a new study" }).click();
  await startStudy(page, "Romans");
  await page.getByRole("button", { name: "Plan a meeting" }).click();
  await page.getByPlaceholder("Meeting title").fill("Romans week 1");
  await page.locator('input[name="date"]').fill(day(7));

  const other = await context.newPage();
  await other.goto("/studies");
  await other.getByRole("button", { name: "Study actions" }).click();
  await other.getByRole("menuitem", { name: "Finish this study" }).click();
  await other.getByRole("button", { name: "Finish study" }).click();
  await expectApp(other.getByText("Between studies")).toBeVisible();

  await page.getByRole("button", { name: "Create meeting" }).click();
  await expectApp(
    page.getByText("That study just finished, so this meeting wasn't saved. Try again to plan it without that study."),
  ).toBeVisible();
  await expectApp(page.getByLabel("Study", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Create meeting" }).click();
  await expectApp(page.getByRole("dialog")).toBeHidden();
  await expectApp(page.getByRole("link", { name: /Romans week 1/ })).toBeVisible();
});

test("a study that can't be saved stays typed", async ({ browser }) => {
  const run = Date.now();
  const context = await memberContext(browser, { serviceWorkers: "block" });
  const page = await context.newPage();
  await signIn(page, `studies-offline-${run}@example.com`, "Alice");
  await page.getByRole("link", { name: "Create a group" }).click();
  await page.getByLabel("Group name").fill(`Studies ${run}`);
  await page.getByRole("button", { name: "Create group" }).click();
  await expectApp(page.getByRole("button", { name: `Studies ${run}` })).toBeVisible();

  const sheet = page.getByRole("dialog");
  const unreachable = sheet.getByText("Couldn't reach the server. Check your connection and try again.");
  await page.goto("/studies");
  await page.getByRole("button", { name: "Start a new study" }).click();
  await sheet.getByLabel("Study name").fill("Ruth");
  await context.setOffline(true);
  await sheet.getByRole("button", { name: "Start study" }).click();
  await expect(unreachable).toBeVisible();
  await expect(sheet.getByLabel("Study name")).toHaveValue("Ruth");
  await context.setOffline(false);
  await sheet.getByRole("button", { name: "Start study" }).click();
  await expectApp(sheet).toBeHidden();

  const actions = page.getByRole("button", { name: "Study actions" });
  await actions.click();
  await page.getByRole("menuitem", { name: "Finish this study" }).click();
  await context.setOffline(true);
  await sheet.getByRole("button", { name: "Finish study" }).click();
  await expect(unreachable).toBeVisible();
});
