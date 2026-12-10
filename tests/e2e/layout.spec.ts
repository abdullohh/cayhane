import { expect, test } from "@playwright/test";

const PAGES = ["/", "/menu", "/booking", "/contacts", "/privacy"];

test.describe("every page, every viewport", () => {
  for (const path of PAGES) {
    test(`${path} renders without horizontal overflow or console errors`, async ({ page }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && !/hydrat|caret-color|Failed to load resource/i.test(m.text()) && errors.push(m.text()));
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("main")).toBeVisible();
      // scroll through so reveals/lazy content run, then measure
      for (let y = 0; y < 6; y++) await page.mouse.wheel(0, 900), await page.waitForTimeout(120);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, "horizontal overflow (px)").toBeLessThanOrEqual(1);
      expect(errors).toEqual([]);
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(400);
      await page.screenshot({ path: `test-results/screens/${info.project.name}${path.replace(/\//g, "_") || "_home"}.png` });
    });
  }

  test("touch targets in the mobile dock are at least 44px", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phones only");
    await page.goto("/menu");
    const boxes = await page.locator('nav[aria-label="Навигация"] a, nav[aria-label="Навигация"] button').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => Math.min(r.width, r.height)));
    expect(boxes.length).toBeGreaterThan(2);
    for (const b of boxes) expect(b).toBeGreaterThanOrEqual(44);
  });
});
