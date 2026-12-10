import { expect, test } from "@playwright/test";
import { ORIGIN } from "./origin";

test.describe("language and branch", () => {
  test("language switch changes real content and persists across pages", async ({ page, viewport }) => {
    const isMobile = viewport!.width < 1024;
    await page.goto("/");
    if (isMobile) {
      await page.getByRole("button", { name: /Ещё|Yana|More/ }).click();
      await page.getByRole("button", { name: /Язык|Til|Language/ }).click();
      await page.getByRole("navigation", { name: "Навигация" }).getByRole("button", { name: /O'zbekcha/ }).click();
    } else {
      // desktop: a segmented control (РУ | UZ | EN) — one click, no menu
      await page.getByRole("banner").getByRole("group", { name: /Язык|Til|Language/ }).getByRole("button", { name: "O'zbekcha" }).click();
    }
    await expect(page.locator("html")).toHaveAttribute("lang", "uz");
    await page.goto("/menu");
    await expect(page.locator("#h-salads")).toHaveText(/Salatlar/i);
    await page.goto("/booking");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/band/i);
    // back to Russian for the other tests
    await page.context().addCookies([{ name: "cay_locale", value: "ru", url: ORIGIN }]);
  });

  test("branch switch updates address and hours", async ({ page, viewport }) => {
    const isMobile = viewport!.width < 1024;
    await page.context().addCookies([{ name: "cay_locale", value: "ru", url: ORIGIN }]);
    await page.goto("/contacts");
    if (isMobile) {
      await page.getByRole("button", { name: "Ещё" }).click();
      await page.getByRole("button", { name: /Филиал/ }).click();
      await page.getByRole("navigation", { name: "Навигация" }).getByRole("button", { name: /24\/7/ }).click();
    } else {
      await page.getByRole("button", { name: "Филиал" }).click();
      await page.getByRole("banner").getByRole("button", { name: /24\/7/ }).click();
    }
    await expect(page.locator("h2").first()).toHaveText("24/7");
    await expect(page.locator("main")).toContainText("11:00 – 23:00");
    await page.context().addCookies([{ name: "cay_branch", value: "almazar", url: ORIGIN }]);
  });
});
