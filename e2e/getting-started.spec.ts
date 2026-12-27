import { expect, test } from "@playwright/test";
import { expectApp, latestCode, memberContext, requestCode, signIn } from "./helpers";

const UNREACHABLE = "Couldn't reach the server. Check your connection and try again.";

test("a code pasted with a space or a dash keeps all six digits", async ({ browser }) => {
  const email = `paste-${Date.now()}@example.com`;
  const context = await memberContext(browser, { permissions: ["clipboard-read", "clipboard-write"] });
  const page = await context.newPage();
  await requestCode(page, email);
  const code = page.getByLabel("Sign-in code");

  for (const pasted of ["123-456", " 123456"]) {
    await code.fill("");
    await page.evaluate((text) => navigator.clipboard.writeText(text), pasted);
    await code.press("ControlOrMeta+v");
    await expect(code).toHaveValue("123456");
  }

  const sent = latestCode(email);
  await code.fill("");
  await page.evaluate((text) => navigator.clipboard.writeText(text), `${sent.slice(0, 3)} ${sent.slice(3)}`);
  await code.press("ControlOrMeta+v");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL((url) => url.pathname === "/welcome");
  await expect(page.getByLabel("Display name")).toHaveAttribute("maxlength", "60");
});

test("tapping before the page is ready keeps the typed email", async ({ browser }) => {
  const page = await (await memberContext(browser, { serviceWorkers: "block" })).newPage();
  const { promise: released, resolve: releaseScripts } = Promise.withResolvers<undefined>();
  await page.route(/\.js(\?|$)/, async (route) => {
    await released;
    await route.continue();
  });
  await page.goto("/sign-in", { waitUntil: "commit" });
  const email = page.getByLabel("Email address");
  const send = page.getByRole("button", { name: "Email me a code" });
  await email.fill(`early-${Date.now()}@example.com`);
  await send.click({ force: true });
  await email.press("Enter");
  await expect(email).toHaveValue(/^early-/);
  releaseScripts(undefined);
  await expect(send).toBeEnabled();
  await expect(email).toHaveValue(/^early-/);
  await send.click();
  await expectApp(page.getByLabel("Sign-in code")).toBeVisible();
});

test("creating a group explains a blank name, survives a lost connection, and saves once", async ({ browser }) => {
  const run = Date.now();
  const context = await memberContext(browser, { serviceWorkers: "block" });
  const page = await context.newPage();
  await signIn(page, `create-group-${run}@example.com`, "Alice");
  await page.getByRole("link", { name: "Create a group" }).click();
  const name = page.getByLabel("Group name");
  const create = page.getByRole("button", { name: "Create group" });

  await name.fill("   ");
  await create.click();
  await expectApp(page.getByText("Give your group a name.")).toBeVisible();

  await name.fill(`Tuesday ${run}`);
  await context.setOffline(true);
  await create.click();
  await expect(page.getByText(UNREACHABLE)).toBeVisible();
  await expect(name).toHaveValue(`Tuesday ${run}`);

  await context.setOffline(false);
  await create.dblclick();
  await expectApp(page.getByRole("button", { name: `Tuesday ${run}` })).toBeVisible();
  await page.getByRole("button", { name: `Tuesday ${run}` }).click();
  await expect(page.getByRole("menu").getByText(`Tuesday ${run}`)).toHaveCount(1);
});

test("asking to join survives a lost connection", async ({ browser }) => {
  const run = Date.now();
  const alice = await (await memberContext(browser)).newPage();
  await signIn(alice, `join-host-${run}@example.com`, "Alice");
  await alice.getByRole("link", { name: "Create a group" }).click();
  await alice.getByLabel("Group name").fill(`Join ${run}`);
  await alice.getByRole("button", { name: "Create group" }).click();
  await expectApp(alice.getByRole("button", { name: `Join ${run}` })).toBeVisible();
  await alice.getByRole("link", { name: "Group" }).click();
  const invite = await alice.getByText(/\/join\//).innerText();

  const context = await memberContext(browser, { serviceWorkers: "block" });
  const bob = await context.newPage();
  await signIn(bob, `join-guest-${run}@example.com`, "Bob");
  await bob.goto(invite.slice(invite.indexOf("/join/")));
  const ask = bob.getByRole("button", { name: "Ask to join" });
  await context.setOffline(true);
  await ask.click();
  await expect(bob.getByText(UNREACHABLE)).toBeVisible();
  await context.setOffline(false);
  await ask.click();
  await expectApp(bob.getByText("Waiting for approval")).toBeVisible();
});
