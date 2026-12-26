import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { expectApp, memberContext, signIn } from "./helpers";

async function probeTopEdge(page: Page) {
  return page.evaluate(() => {
    const strip = document.querySelector<HTMLElement>("[data-top-edge]");
    if (!strip) throw new Error("the page has no top edge strip");
    strip.style.pointerEvents = "auto";
    const hit = document.elementFromPoint(window.innerWidth / 2, 4);
    strip.style.removeProperty("pointer-events");
    const style = getComputedStyle(strip);
    const rect = strip.getBoundingClientRect();
    return {
      isTopmost: hit === strip,
      position: style.position,
      widthRatio: rect.width / window.innerWidth,
      height: rect.height,
      bottom: rect.bottom,
      background: style.backgroundColor,
      pageBackground: getComputedStyle(document.body).backgroundColor,
      opacity: style.opacity,
      backdropFilter: style.backdropFilter,
      pointerEvents: style.pointerEvents,
      ariaHidden: strip.getAttribute("aria-hidden"),
    };
  });
}

test("a solid strip covers the top edge, so iOS skips its blur", async ({ browser }) => {
  const run = Date.now();
  const page = await (await memberContext(browser)).newPage();
  await page.goto("/sign-in");

  const probe = await probeTopEdge(page);
  expect(probe.isTopmost).toBe(true);
  expect(probe.position).toBe("fixed");
  expect(probe.widthRatio).toBeGreaterThanOrEqual(0.9);
  expect(probe.height).toBeGreaterThan(10);
  expect(probe.background).toBe(probe.pageBackground);
  expect(probe.background).not.toMatch(/rgba|transparent/);
  expect(probe.opacity).toBe("1");
  expect(probe.backdropFilter).toBe("none");
  expect(probe.pointerEvents).toBe("none");
  expect(probe.ariaHidden).toBe("true");

  await signIn(page, `top-edge-${run}@example.com`, "Sam");
  await page.getByRole("link", { name: "Create a group" }).click();
  const back = page.getByRole("link", { name: "Back to Meetings" });
  await expectApp(back).toBeVisible();
  const pill = await back.boundingBox();
  const onAppScreen = await probeTopEdge(page);
  expect(onAppScreen.isTopmost).toBe(true);
  expect(pill?.y).toBeGreaterThanOrEqual(onAppScreen.bottom);
});
