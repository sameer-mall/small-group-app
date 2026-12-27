import { expect, test } from "@playwright/test";
import { expectApp, memberContext, signIn } from "./helpers";

const UNREACHABLE = "Couldn't reach the server. Check your connection and try again.";

test("a meeting that can't be saved stays typed, and a double tap adds an item once", async ({ browser }) => {
  const run = Date.now();
  const context = await memberContext(browser, { serviceWorkers: "block" });
  const page = await context.newPage();
  await signIn(page, `meeting-saves-${run}@example.com`, "Alice");
  await page.getByRole("link", { name: "Create a group" }).click();
  await page.getByLabel("Group name").fill(`Saves ${run}`);
  await page.getByRole("button", { name: "Create group" }).click();
  await expectApp(page.getByRole("button", { name: `Saves ${run}` })).toBeVisible();
  for (const recipe of ["Tacos", "Chili"]) {
    await page.goto("/recipes/new");
    await page.locator('input[name="name"]').fill(recipe);
    await page.locator('input[name="item"]').first().fill("beans");
    await page.getByRole("button", { name: "Save recipe" }).click();
    await expectApp(page.getByRole("link", { name: recipe })).toBeVisible();
  }

  await page.goto("/");
  await page.getByRole("button", { name: "Plan a meeting" }).click();
  const title = page.getByPlaceholder("Meeting title");
  await title.fill(`Week ${run}`);
  await page.locator('input[name="date"]').fill(new Date().toLocaleDateString("en-CA"));
  await context.setOffline(true);
  await page.getByRole("button", { name: "Create meeting" }).click();
  await expect(page.getByRole("dialog").getByText(UNREACHABLE)).toBeVisible();
  await expect(title).toHaveValue(`Week ${run}`);
  await context.setOffline(false);
  await page.getByRole("button", { name: "Create meeting" }).click();
  await page.getByRole("link", { name: new RegExp(`Week ${run}`) }).click();

  await page.getByRole("button", { name: "Pick a recipe" }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Tacos/ }).click();
  const change = page.getByRole("button", { name: "Change recipe" });
  const sheet = page.getByRole("dialog");
  await change.click();
  await expect(sheet.getByText("This clears")).toHaveCount(0);
  await sheet.getByRole("button", { name: "Cancel" }).click();

  await page.getByLabel("Add an item").fill("napkins");
  await page.getByRole("button", { name: "Add item" }).dblclick();
  await expectApp(page.getByLabel("Add an item")).toHaveValue("");
  await expect(page.getByText("napkins", { exact: true })).toHaveCount(1);
  await page.reload();
  await expectApp(page.getByText("napkins", { exact: true })).toHaveCount(1);

  await change.click();
  await expect(sheet.getByText("This clears the current items, including the ones people added.")).toBeVisible();
});
