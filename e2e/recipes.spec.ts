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

  const name = page.getByPlaceholder("Recipe name");
  const item = page.getByPlaceholder("What someone brings");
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
