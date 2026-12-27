import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import {
  expectApp,
  latestCode,
  memberContext,
  requestCode,
  signIn,
  waitPastAutoRefresh,
} from "./helpers";

const UNREACHABLE = "Couldn't reach the server. Check your connection and try again.";

const NO_SERVICE_WORKER = { serviceWorkers: "block" as const };

const BLOCKED_REGISTRATION = "Cannot read properties of undefined (reading 'waiting')";

function pageErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => {
    if (error.message !== BLOCKED_REGISTRATION) errors.push(error.message);
  });
  return errors;
}

test("sign-in recovers when the code check can't reach the server", async ({ browser }) => {
  const email = `offline-code-${Date.now()}@example.com`;
  const page = await (await memberContext(browser, NO_SERVICE_WORKER)).newPage();
  const errors = pageErrors(page);

  await requestCode(page, email);
  await page.route("**/api/auth/sign-in/email-otp", (route) => route.abort("failed"));
  await page.getByLabel("Sign-in code").fill(latestCode(email));
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  await expect(page.getByText(UNREACHABLE)).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Send a new code" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Use a different email" })).toBeEnabled();

  await page.unroute("**/api/auth/sign-in/email-otp");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL((url) => url.pathname !== "/sign-in");
  expect(errors).toEqual([]);
});

test("sending a code says when it can't reach the server", async ({ browser }) => {
  const page = await (await memberContext(browser, NO_SERVICE_WORKER)).newPage();
  const errors = pageErrors(page);

  await page.route("**/api/auth/email-otp/send-verification-otp", (route) =>
    route.abort("failed"),
  );
  await page.goto("/sign-in");
  await page.getByLabel("Email address").fill(`offline-send-${Date.now()}@example.com`);
  await page.getByRole("button", { name: "Email me a code" }).click();

  await expect(page.getByText(UNREACHABLE)).toBeVisible();
  await expect(page.getByRole("button", { name: "Email me a code" })).toBeEnabled();
  await expect(page.getByLabel("Sign-in code")).toBeHidden();
  expect(errors).toEqual([]);
});

test("Google sign-in says when it can't reach the server", async ({ browser }) => {
  const page = await (await memberContext(browser, NO_SERVICE_WORKER)).newPage();
  const errors = pageErrors(page);

  await page.route("**/api/auth/sign-in/social", (route) => route.abort("failed"));
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Continue with Google" }).click();

  await expect(page.getByText(UNREACHABLE)).toBeVisible();
  expect(errors).toEqual([]);
});

test("welcome stays put until the name is saved", async ({ browser }) => {
  const email = `offline-welcome-${Date.now()}@example.com`;
  const page = await (await memberContext(browser, NO_SERVICE_WORKER)).newPage();
  const errors = pageErrors(page);

  await requestCode(page, email);
  await page.getByLabel("Sign-in code").fill(latestCode(email));
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL((url) => url.pathname === "/welcome");
  await page.getByLabel("Display name").fill("Wren");

  await page.route("**/api/auth/update-user", (route) => route.abort("failed"));
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText(UNREACHABLE)).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue" })).toBeEnabled();
  expect(new URL(page.url()).pathname).toBe("/welcome");

  await page.unroute("**/api/auth/update-user");
  await page.route("**/api/auth/update-user", (route) =>
    route.fulfill({ status: 500, json: { message: "Internal Server Error" } }),
  );
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Couldn't save your name. Try again.")).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/welcome");

  await page.unroute("**/api/auth/update-user");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL((url) => url.pathname !== "/welcome");
  expect(errors).toEqual([]);
});

test("sign out says when it can't reach the server", async ({ browser }) => {
  const page = await (await memberContext(browser, NO_SERVICE_WORKER)).newPage();
  const errors = pageErrors(page);
  await signIn(page, `offline-signout-${Date.now()}@example.com`, "Ash");

  await page.route("**/api/auth/sign-out", (route) => route.abort("failed"));
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByText(UNREACHABLE)).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/");

  await page.unroute("**/api/auth/sign-out");
  await page.route("**/api/auth/sign-out", (route) =>
    route.fulfill({ status: 500, json: { message: "Internal Server Error" } }),
  );
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByText("Couldn't sign you out. Try again.")).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/");

  await page.unroute("**/api/auth/sign-out");
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL((url) => url.pathname === "/sign-in");
  expect(errors).toEqual([]);
});

test("switching groups says when it can't reach the server", async ({ browser }) => {
  const run = Date.now();
  const page = await (await memberContext(browser, NO_SERVICE_WORKER)).newPage();
  const errors = pageErrors(page);
  await signIn(page, `offline-switch-${run}@example.com`, "Rue");

  await page.getByRole("link", { name: "Create a group" }).click();
  await page.getByLabel("Group name").fill(`Tuesday ${run}`);
  await page.getByRole("button", { name: "Create group" }).click();
  await expectApp(page.getByRole("button", { name: `Tuesday ${run}` })).toBeVisible();
  await page.getByRole("button", { name: `Tuesday ${run}` }).click();
  await page.getByRole("menuitem", { name: "Create a group" }).click();
  await page.getByLabel("Group name").fill(`Thursday ${run}`);
  await page.getByRole("button", { name: "Create group" }).click();
  await expectApp(page.getByRole("button", { name: `Thursday ${run}` })).toBeVisible();

  await page.route("**/api/auth/organization/set-active", (route) => route.abort("failed"));
  await page.getByRole("button", { name: `Thursday ${run}` }).click();
  await page.getByRole("menuitem", { name: `Tuesday ${run}` }).click();
  await expect(page.getByRole("menu")).toBeHidden();
  await expect(page.getByText(UNREACHABLE)).toBeVisible();
  await expect(page.getByRole("button", { name: `Thursday ${run}` })).toBeVisible();

  await page.unroute("**/api/auth/organization/set-active");
  await page.getByRole("button", { name: `Thursday ${run}` }).click();
  await page.getByRole("menuitem", { name: `Tuesday ${run}` }).click();
  await expectApp(page.getByRole("button", { name: `Tuesday ${run}` })).toBeVisible();
  await expect(page.getByText(UNREACHABLE)).toBeHidden();
  expect(errors).toEqual([]);
});

test("losing the connection on a meeting keeps the page and the unsaved note", async ({ browser }) => {
  const run = Date.now();
  const context = await memberContext(browser, NO_SERVICE_WORKER);
  const page = await context.newPage();
  const errors = pageErrors(page);
  await signIn(page, `offline-meeting-${run}@example.com`, "Fern");

  await page.getByRole("link", { name: "Create a group" }).click();
  await page.getByLabel("Group name").fill(`Offline ${run}`);
  await page.getByRole("button", { name: "Create group" }).click();
  await expectApp(page.getByRole("button", { name: `Offline ${run}` })).toBeVisible();
  await page.goto("/recipes/new");
  await page.getByPlaceholder("Recipe name").fill(`Chili ${run}`);
  await page.getByPlaceholder("What someone brings").fill("beans");
  await page.getByRole("button", { name: "Save recipe" }).click();
  await expectApp(page.getByText(`Chili ${run}`)).toBeVisible();
  await page.goto("/");
  await page.getByRole("button", { name: "Plan a meeting" }).click();
  await page.getByPlaceholder("Meeting title").fill(`Week ${run}`);
  await page.locator('input[name="date"]').fill(new Date().toLocaleDateString("en-CA"));
  await page.getByRole("button", { name: "Create meeting" }).click();
  await page.getByRole("link", { name: new RegExp(`Week ${run}`) }).click();
  await page.getByRole("button", { name: "Pick a recipe" }).click();
  await page.getByRole("button", { name: new RegExp(`Chili ${run}`) }).click();

  const note = page.getByLabel("Note", { exact: true });
  const claim = page.getByRole("button", { name: "Claim" });
  const release = page.getByRole("button", { name: "Release" });
  const extra = page.getByLabel("Bringing something else?");
  const unreachable = page.getByText(UNREACHABLE);
  await expectApp(claim).toBeVisible();
  await note.fill("Saved words");
  await expectApp(page.getByText("Saved just now")).toBeVisible();

  await context.setOffline(true);
  await note.fill("Saved words and unsaved ones");
  await claim.click();
  await expect(unreachable).toHaveCount(1);
  await expect(claim).toBeVisible();
  await expect(page.getByText("Not saved yet")).toBeVisible();
  await extra.fill("brownies");
  await page.getByRole("button", { name: "Add item" }).click();
  await expect(unreachable).toHaveCount(2);
  await expect(extra).toHaveValue("brownies");
  await waitPastAutoRefresh(page);
  await expect(note).toHaveValue("Saved words and unsaved ones");

  await context.setOffline(false);
  await expectApp(page.getByText("Saved just now")).toBeVisible();
  await claim.click();
  await expectApp(release).toBeVisible();
  await page.getByRole("button", { name: "Add item" }).click();
  await expectApp(page.getByText("brownies", { exact: true })).toBeVisible();
  await expect(unreachable).toHaveCount(0);

  await context.setOffline(true);
  await note.fill("Still here");
  await release.click();
  await expect(unreachable).toHaveCount(1);
  await expect(release).toBeVisible();
  await page.getByRole("button", { name: "Remove brownies" }).click();
  await expect(unreachable).toHaveCount(2);
  await page.getByRole("button", { name: "Meeting actions" }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("dialog").getByText(UNREACHABLE)).toBeVisible();

  await context.setOffline(false);
  await expectApp(page.getByText("Saved just now")).toBeVisible();
  await page.reload();
  await expectApp(note).toHaveValue("Still here");
  expect(errors).toEqual([]);
});

test("a prayer request that can't be posted stays typed", async ({ browser }) => {
  const run = Date.now();
  const context = await memberContext(browser, NO_SERVICE_WORKER);
  const page = await context.newPage();
  const errors = pageErrors(page);
  await signIn(page, `offline-prayer-${run}@example.com`, "Fern");

  await page.getByRole("link", { name: "Create a group" }).click();
  await page.getByLabel("Group name").fill(`Prayers ${run}`);
  await page.getByRole("button", { name: "Create group" }).click();
  await expectApp(page.getByRole("button", { name: `Prayers ${run}` })).toBeVisible();
  await page.getByRole("button", { name: "Plan a meeting" }).click();
  await page.getByPlaceholder("Meeting title").fill(`Week ${run}`);
  await page.locator('input[name="date"]').fill(new Date().toLocaleDateString("en-CA"));
  await page.getByRole("button", { name: "Create meeting" }).click();
  await page.getByRole("link", { name: new RegExp(`Week ${run}`) }).click();
  await expectApp(page.getByRole("button", { name: "Share a request" })).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Share a request" }).click();
  await expect(page.getByText(UNREACHABLE)).toBeVisible();
  await context.setOffline(false);
  await page.getByRole("link", { name: "Prayer wall" }).click();
  await page.waitForURL(/\/prayers$/);

  const request = page.getByLabel("Your request");
  const post = page.getByRole("button", { name: "Post to the wall" });
  const join = page.getByRole("button", { name: "Share a request" });
  const leave = page.getByRole("button", { name: "Not this week" });
  const unreachable = page.getByText(UNREACHABLE);
  await expectApp(join).toBeVisible();

  await context.setOffline(true);
  await join.click();
  await expect(unreachable).toBeVisible();
  await context.setOffline(false);
  await join.click();
  await expectApp(leave).toBeVisible();

  await request.fill("  ");
  await post.click();
  await expectApp(page.getByText("Write your request first.")).toBeVisible();
  await expect(request).toHaveValue("  ");

  await request.fill("For my dad's surgery");
  await context.setOffline(true);
  await post.click();
  await expect(unreachable).toBeVisible();
  await expect(request).toHaveValue("For my dad's surgery");
  await leave.click();
  await expect(request).toHaveValue("For my dad's surgery");

  await context.setOffline(false);
  await post.click();
  const posted = page.getByTestId("wall-request").filter({ hasText: "For my dad's surgery" });
  await expectApp(posted).toBeVisible();

  const edit = page.getByRole("button", { name: "Edit my request" });
  const save = page.getByRole("button", { name: "Save", exact: true });
  const remove = page.getByRole("button", { name: "Delete my request" });
  await edit.click();
  await expect(request).toHaveValue("For my dad's surgery");
  await request.fill("For my dad's recovery");
  await context.setOffline(true);
  await save.click();
  await expect(unreachable).toBeVisible();
  await expect(request).toHaveValue("For my dad's recovery");
  await remove.click();
  await expect(request).toHaveValue("For my dad's recovery");
  await expect(posted).toBeVisible();

  await context.setOffline(false);
  await remove.click();
  await expectApp(leave).toBeVisible();
  await expect(posted).toHaveCount(0);
  await expect(request).toHaveValue("");
  expect(errors).toEqual([]);
});
