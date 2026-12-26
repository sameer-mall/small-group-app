import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { LAUNCH_CACHE } from "../src/lib/launch-copy";
import {
  expectApp,
  expectWhileStalled,
  memberContext,
  renameMeeting,
  resetWhatsNewSeen,
  signIn,
  stallSessions,
} from "./helpers";

async function memberWithMeeting(page: Page, email: string, group: string, meeting: string) {
  await signIn(page, email, "Lena");
  await page.getByRole("link", { name: "Create a group" }).click();
  await page.getByLabel("Group name").fill(group);
  await page.getByRole("button", { name: "Create group" }).click();
  await expectApp(page.getByRole("heading", { name: group })).toBeVisible();
  await planMeeting(page, meeting);
}

async function planMeeting(page: Page, title: string) {
  await page.getByRole("button", { name: "Plan a meeting" }).click();
  await page.getByPlaceholder("Meeting title").fill(title);
  await page.locator('input[name="date"]').fill("2027-03-02");
  await page.getByRole("button", { name: "Create meeting" }).click();
  await expectApp(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();
}

function savedCopy(page: Page, pathname: string) {
  return page.evaluate(
    async ({ cacheName, key }) => {
      const copy = await (await caches.open(cacheName)).match(key);
      return copy ? copy.text() : null;
    },
    { cacheName: LAUNCH_CACHE, key: pathname },
  );
}

async function workerInControl(page: Page) {
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

test("a launch shows the screen from last time, then catches up", async ({ browser }) => {
  const run = Date.now();
  const page = await (await memberContext(browser)).newPage();
  await memberWithMeeting(page, `launch-${run}@example.com`, `Launch ${run}`, `Before ${run}`);
  await workerInControl(page);

  await page.reload();
  await expectApp(page.getByRole("link", { name: new RegExp(`Before ${run}`) })).toBeVisible();
  await expect.poll(() => savedCopy(page, "/")).toContain(`Before ${run}`);

  await renameMeeting(`Before ${run}`, `After ${run}`);
  const release = await stallSessions();
  try {
    await page.reload({ waitUntil: "commit" });
    await expectWhileStalled(page.getByRole("link", { name: new RegExp(`Before ${run}`) })).toBeVisible();
  } finally {
    await release();
  }

  await expectApp(page.getByRole("link", { name: new RegExp(`After ${run}`) })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(`Before ${run}`) })).toHaveCount(0);
  await expect.poll(() => savedCopy(page, "/")).toContain(`After ${run}`);
});

test("a popup dismissed since the screen was saved stays away", async ({ browser }) => {
  const run = Date.now();
  const email = `popup-${run}@example.com`;
  const page = await (await memberContext(browser)).newPage();
  await memberWithMeeting(page, email, `Popup ${run}`, `Before ${run}`);
  await workerInControl(page);

  await resetWhatsNewSeen(email);
  await page.reload();
  const dialog = page.getByRole("dialog", { name: "What's new" });
  await expectApp(dialog).toBeVisible();
  await expect.poll(() => savedCopy(page, "/")).toContain(`Before ${run}`);
  const dismissal = page.waitForResponse(
    (response) => response.request().method() === "POST" && !!response.request().headers()["next-action"],
  );
  await dialog.getByRole("button", { name: "Got it" }).click();
  await expect(dialog).toBeHidden();
  await dismissal;

  await renameMeeting(`Before ${run}`, `After ${run}`);
  const release = await stallSessions();
  try {
    await page.reload({ waitUntil: "commit" });
    await expectWhileStalled(page.getByRole("link", { name: new RegExp(`Before ${run}`) })).toBeVisible();
    await page.waitForTimeout(1000);
    await expect(dialog).toBeHidden();
  } finally {
    await release();
  }

  await expectApp(page.getByRole("link", { name: new RegExp(`After ${run}`) })).toBeVisible();
  await expect(dialog).toBeHidden();
});

test("leaving the app saves the screen as it stands", async ({ browser }) => {
  const run = Date.now();
  const page = await (await memberContext(browser)).newPage();
  await memberWithMeeting(page, `leave-${run}@example.com`, `Leave ${run}`, `First ${run}`);
  await workerInControl(page);

  await planMeeting(page, `Second ${run}`);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });

  await expect.poll(() => savedCopy(page, "/")).toContain(`Second ${run}`);
});

test("signing out forgets the saved screen", async ({ browser }) => {
  const run = Date.now();
  const page = await (await memberContext(browser)).newPage();
  await memberWithMeeting(page, `forget-${run}@example.com`, `Forget ${run}`, `Supper ${run}`);
  await workerInControl(page);
  await page.reload();
  await expect.poll(() => savedCopy(page, "/")).toContain(`Supper ${run}`);

  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL(/\/sign-in/);
  expect(await savedCopy(page, "/")).toBeNull();

  await page.goto("/");
  await page.waitForURL(/\/sign-in/);
  expect(await savedCopy(page, "/")).toBeNull();
});
