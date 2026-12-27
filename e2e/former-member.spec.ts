import { expect, test } from "@playwright/test";
import { expectApp, memberContext, signIn } from "./helpers";

test("old links show the not-found page to someone who left the group", async ({ browser }) => {
  const run = Date.now();
  const group = `Leavers ${run}`;
  const study = `Romans ${run}`;
  const meeting = `Week ${run}`;
  const recipe = `Chili ${run}`;

  const alice = await (await memberContext(browser)).newPage();
  await signIn(alice, `leavers-alice-${run}@example.com`, "Alice");
  await alice.getByRole("link", { name: "Create a group" }).click();
  await alice.getByLabel("Group name").fill(group);
  await alice.getByRole("button", { name: "Create group" }).click();
  await alice.getByRole("button", { name: "Start a new study" }).click();
  await alice.getByRole("dialog").getByLabel("Study name").fill(study);
  await alice.getByRole("dialog").getByRole("button", { name: "Start study" }).click();
  await expectApp(alice.getByRole("heading", { name: study })).toBeVisible();
  await alice.getByRole("button", { name: "Plan a meeting" }).click();
  await alice.getByPlaceholder("Meeting title").fill(meeting);
  await alice.locator('input[name="date"]').fill(new Date().toLocaleDateString("en-CA"));
  await alice.getByRole("button", { name: "Create meeting" }).click();
  await alice.getByRole("link", { name: new RegExp(meeting) }).click();
  await alice.waitForURL(/\/meetings\/[^/]+$/);
  const meetingPath = new URL(alice.url()).pathname;

  await alice.goto("/recipes/new");
  await alice.getByPlaceholder("Recipe name").fill(recipe);
  await alice.getByPlaceholder("What someone brings").fill("beans");
  await alice.getByRole("button", { name: "Save recipe" }).click();
  await alice.getByRole("link", { name: new RegExp(recipe) }).click();
  await expectApp(alice.getByRole("heading", { name: recipe })).toBeVisible();
  const recipePath = new URL(alice.url()).pathname;

  await alice.goto("/studies");
  await alice.getByRole("button", { name: "Study actions" }).click();
  await alice.getByRole("menuitem", { name: "Finish this study" }).click();
  await alice.getByRole("dialog").getByRole("button", { name: "Finish study" }).click();
  await alice.getByRole("link", { name: new RegExp(study) }).click();
  await alice.waitForURL(/\/studies\/[^/]+$/);
  const studyPath = new URL(alice.url()).pathname;

  await alice.goto("/group");
  const inviteUrl = `http://${await alice.getByText(/\/join\//).innerText()}`;
  const bobContext = await memberContext(browser);
  const bob = await bobContext.newPage();
  await signIn(bob, `leavers-bob-${run}@example.com`, "Bob");
  await bob.goto(new URL(inviteUrl).pathname);
  await bob.getByRole("button", { name: "Ask to join" }).click();
  await expectApp(bob.getByText("Waiting for approval")).toBeVisible();
  await alice.reload();
  await alice.getByRole("button", { name: "Approve" }).click();
  await expectApp(alice.getByRole("button", { name: "Manage Bob" })).toBeVisible();

  const oldLinks = [
    meetingPath,
    `${meetingPath}/prayers`,
    studyPath,
    recipePath,
    `${recipePath}/edit`,
  ];
  for (const link of oldLinks) {
    expect((await bob.goto(link))?.status(), link).toBe(200);
  }

  const leaving = await bobContext.newPage();
  await leaving.goto("/group");
  await leaving.getByRole("button", { name: "Group actions" }).click();
  await leaving.getByRole("menuitem", { name: "Leave group" }).click();
  await leaving.getByRole("dialog").getByRole("button", { name: "Leave group" }).click();
  await leaving.waitForURL((url) => url.pathname === "/");

  await bob.getByRole("button", { name: "Save recipe" }).click();
  await expectApp(bob.getByText("Only group members can do that.")).toBeVisible();

  for (const link of oldLinks) {
    const response = await bob.goto(link);
    expect(response?.status(), link).toBe(404);
    await expectApp(bob.getByText("This page could not be found.")).toBeVisible();
    const html = await bob.content();
    for (const secret of [group, study, meeting, recipe, "Alice"]) {
      expect(html, link).not.toContain(secret);
    }
  }
});
