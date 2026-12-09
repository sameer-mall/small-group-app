import { expect, test, type Page } from "@playwright/test";
import { LAUNCH_CACHE } from "../src/lib/launch-copy";
import {
  expectApp,
  memberContext,
  renameMeeting,
  resetWhatsNewSeen,
  signIn,
  stallSessions,
} from "./helpers";

// A cold launch waits on a server function starting and the database waking.
// These check what a member sees meanwhile: the app's frame straight away
// (src/app/(app)/layout.tsx), and on the home screen the screen as it was
// last time (src/lib/launch-copy.ts). stallSessions() stands in for the
// sleeping database.

const skeleton = (page: Page) => page.getByRole("status", { name: "Loading" });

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

// The saved copy of a screen, as text; null when there is none.
function savedCopy(page: Page, pathname: string) {
  return page.evaluate(
    async ([cacheName, key]) => {
      const copy = await (await caches.open(cacheName)).match(key);
      return copy ? copy.text() : null;
    },
    [LAUNCH_CACHE, pathname],
  );
}

// The service worker claims the page once it has installed; only then do page
// loads go through it.
async function workerInControl(page: Page) {
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

test("the app's frame shows while the server is still working out who is asking", async ({ browser }) => {
  const run = Date.now();
  // No service worker: this is the launch with nothing saved.
  const page = await (await memberContext(browser, { serviceWorkers: "block" })).newPage();
  await memberWithMeeting(page, `frame-${run}@example.com`, `Frame ${run}`, `Supper ${run}`);

  const release = await stallSessions();
  try {
    await page.goto("/", { waitUntil: "commit" });
    await expect(page.getByRole("link", { name: "Recipes" })).toBeVisible({ timeout: 4000 });
    await expect(skeleton(page)).toBeVisible({ timeout: 4000 });
  } finally {
    await release();
  }

  await expectApp(page.getByRole("link", { name: new RegExp(`Supper ${run}`) })).toBeVisible();
  await expect(skeleton(page)).toHaveCount(0);
});

test("switching tabs keeps the screen up until the next one is ready", async ({ browser }) => {
  const run = Date.now();
  const page = await (await memberContext(browser)).newPage();
  await memberWithMeeting(page, `tabs-${run}@example.com`, `Tabs ${run}`, `Supper ${run}`);

  await page.evaluate(() => {
    const flag = window as unknown as { skeletonShown: boolean };
    flag.skeletonShown = false;
    new MutationObserver(() => {
      if (document.querySelector('[role="status"][aria-label="Loading"]')) flag.skeletonShown = true;
    }).observe(document.body, { childList: true, subtree: true });
  });
  await page.getByRole("link", { name: "Recipes" }).click();
  await expectApp(page.getByRole("heading", { name: "Recipes" })).toBeVisible();

  expect(await page.evaluate(() => (window as unknown as { skeletonShown: boolean }).skeletonShown)).toBe(false);
});

test("a launch shows the screen from last time, then catches up", async ({ browser }) => {
  const run = Date.now();
  const page = await (await memberContext(browser)).newPage();
  await memberWithMeeting(page, `launch-${run}@example.com`, `Launch ${run}`, `Before ${run}`);
  await workerInControl(page);

  // The first full load of the home screen through the service worker: saved.
  await page.reload();
  await expectApp(page.getByRole("link", { name: new RegExp(`Before ${run}`) })).toBeVisible();
  await expect.poll(() => savedCopy(page, "/")).toContain(`Before ${run}`);

  await renameMeeting(`Before ${run}`, `After ${run}`);
  const release = await stallSessions();
  try {
    await page.reload({ waitUntil: "commit" });
    // The server can't answer yet; the saved screen is up anyway.
    await expect(page.getByRole("link", { name: new RegExp(`Before ${run}`) })).toBeVisible({ timeout: 4000 });
  } finally {
    await release();
  }

  // Caught up in place, and the next launch starts from the newer screen.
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

  // The home screen is saved while What's new is still waiting to be read.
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
    await expect(page.getByRole("link", { name: new RegExp(`Before ${run}`) })).toBeVisible({ timeout: 4000 });
    // Long enough for the saved screen to come alive and open what it was
    // going to open.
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

  // Planned without a page load, so nothing has saved a copy with it yet.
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

  // Signed out, the home screen redirects: nothing to save.
  await page.goto("/");
  await page.waitForURL(/\/sign-in/);
  expect(await savedCopy(page, "/")).toBeNull();
});
