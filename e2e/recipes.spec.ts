import { expect, test } from "@playwright/test";
import { expectApp, memberContext, signIn } from "./helpers";

test("a refused save keeps the typed recipe name, adding and editing", async ({ browser }) => {
  const run = Date.now();
  const page = await (await memberContext(browser)).newPage();
  await signIn(page, `recipes-name-${run}@example.com`, "Alice");
  await page.getByRole("link", { name: "Create a group" }).click();
  await page.getByLabel("Group name").fill(`Recipes ${run}`);
  await page.getByRole("button", { name: "Create group" }).click();
  await expectApp(page.getByRole("button", { name: `Recipes ${run}` })).toBeVisible();

  const name = page.getByLabel("Recipe name");
  const item = page.getByLabel("Item 1", { exact: true });
  const save = page.getByRole("button", { name: "Save recipe" });
  const refusal = page.getByText("Add at least one item.");

  await page.goto("/recipes/new");
  await name.fill(`Chili ${run}`);
  await save.click();
  await expectApp(refusal).toBeVisible();
  await expect(name).toHaveValue(`Chili ${run}`);

  await item.fill("beans");
  await save.click();
  await page.getByRole("link", { name: new RegExp(`Chili ${run}`) }).click();
  await page.getByRole("link", { name: "Edit recipe" }).click();
  await expectApp(name).toHaveValue(`Chili ${run}`);

  await name.fill(`White chili ${run}`);
  await item.fill("");
  await save.click();
  await expectApp(refusal).toBeVisible();
  await expect(name).toHaveValue(`White chili ${run}`);

  await item.fill("white beans");
  await save.click();
  await expectApp(page.getByRole("heading", { name: `White chili ${run}` })).toBeVisible();
});

test("the item list grows as you type, and a recipe is deleted from its edit page", async ({ browser }) => {
  const run = Date.now();
  const page = await (await memberContext(browser)).newPage();
  await signIn(page, `recipes-items-${run}@example.com`, "Alice");
  await page.getByRole("link", { name: "Create a group" }).click();
  await page.getByLabel("Group name").fill(`Recipes ${run}`);
  await page.getByRole("button", { name: "Create group" }).click();
  await expectApp(page.getByRole("button", { name: `Recipes ${run}` })).toBeVisible();

  await page.getByRole("link", { name: "Recipes", exact: true }).click();
  await expectApp(page.getByText("No recipes yet")).toBeVisible();
  await page.getByRole("link", { name: "Add a recipe" }).click();

  const items = page.getByLabel(/^Item \d+$/);
  await page.getByLabel("Recipe name").fill(`Chili ${run}`);
  await page.getByLabel("Recipe name").press("Enter");
  await expect(items.nth(0)).toBeFocused();
  await page.keyboard.type("beans");
  await expect(items.nth(0)).toBeFocused();
  await expect(items).toHaveCount(2);
  await page.keyboard.press("Enter");
  await expect(items.nth(1)).toBeFocused();
  await page.keyboard.type("rice");
  await page.keyboard.press("Enter");
  await page.keyboard.type("onions");
  await expect(items).toHaveCount(4);
  await page.getByRole("button", { name: "Remove rice" }).click();
  await expect(items).toHaveCount(3);
  await page.getByRole("button", { name: "Save recipe" }).click();

  await page.getByRole("link", { name: new RegExp(`Chili ${run}`) }).click();
  await expectApp(page.getByText("2 items", { exact: true })).toBeVisible();
  await expect(page.getByText("beans", { exact: true })).toBeVisible();
  await expect(page.getByText("onions", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Edit recipe" }).click();
  await page.getByRole("button", { name: "Delete recipe" }).click();
  const sheet = page.getByRole("dialog");
  await expectApp(sheet.getByText("Meals already planned from it keep their own items.")).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Cancel" })).toBeFocused();
  await sheet.getByRole("button", { name: "Delete recipe" }).click();
  await expectApp(page.getByText("No recipes yet")).toBeVisible();
});

test("a recipe that can't be saved or deleted stays on screen", async ({ browser }) => {
  const run = Date.now();
  const context = await memberContext(browser, { serviceWorkers: "block" });
  const page = await context.newPage();
  await signIn(page, `recipes-offline-${run}@example.com`, "Alice");
  await page.getByRole("link", { name: "Create a group" }).click();
  await page.getByLabel("Group name").fill(`Recipes ${run}`);
  await page.getByRole("button", { name: "Create group" }).click();
  await expectApp(page.getByRole("button", { name: `Recipes ${run}` })).toBeVisible();

  const unreachable = page.getByText("Couldn't reach the server. Check your connection and try again.");
  await page.goto("/recipes/new");
  await page.getByLabel("Recipe name").fill(`Chili ${run}`);
  await page.getByLabel("Item 1", { exact: true }).fill("beans");
  await context.setOffline(true);
  await page.getByRole("button", { name: "Save recipe" }).click();
  await expect(unreachable).toBeVisible();
  await expect(page.getByLabel("Recipe name")).toHaveValue(`Chili ${run}`);
  await expect(page.getByLabel("Item 1", { exact: true })).toHaveValue("beans");
  await context.setOffline(false);
  await page.getByRole("button", { name: "Save recipe" }).click();

  await page.getByRole("link", { name: new RegExp(`Chili ${run}`) }).click();
  await page.getByRole("link", { name: "Edit recipe" }).click();
  await page.getByRole("button", { name: "Delete recipe" }).click();
  await context.setOffline(true);
  await page.getByRole("dialog").getByRole("button", { name: "Delete recipe" }).click();
  await expect(page.getByRole("dialog").getByText(await unreachable.first().innerText())).toBeVisible();
});
