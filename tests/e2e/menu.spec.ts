import { expect, test } from "@playwright/test";
import { ORIGIN } from "./origin";

test.describe("menu", () => {
  test.beforeEach(async ({ context }) => {
    await context.addCookies([{ name: "cay_locale", value: "ru", url: ORIGIN }]);
  });

  test("lists every category from the database with prices", async ({ page }) => {
    await page.goto("/menu");
    await expect(page.locator("section[id^=cat-]")).toHaveCount(7);
    await expect(page.locator("#cat-salads")).toContainText("Цезарь");
    await expect(page.locator("#cat-salads")).toContainText("50 000");
  });

  test("category navigation scrolls to the chapter and marks it active", async ({ page, viewport }) => {
    const isMobile = viewport!.width < 1024;
    await page.goto("/menu");
    if (isMobile) {
      await page.getByRole("tab", { name: "Мороженое" }).click();
      await expect(page.getByRole("tab", { name: "Мороженое" })).toHaveAttribute("aria-selected", "true");
    } else {
      await page.locator("aside").getByRole("button", { name: /Мороженое/ }).click();
    }
    await expect(page.locator("#h-ice-cream")).toBeInViewport();
  });

  test("dish sheet opens, moves to the next dish, deep-links and closes", async ({ page }) => {
    await page.goto("/menu");
    await page.locator("#cat-salads").getByRole("button", { name: /Цезарь/ }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Цезарь" })).toBeVisible();
    await expect(page).toHaveURL(/\?dish=\d+/);
    const url = page.url();
    await dialog.getByRole("button", { name: /Следующее/ }).click();
    await expect(dialog.getByRole("heading")).not.toHaveText("Цезарь");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await page.goto(url);
    await expect(page.getByRole("dialog").getByRole("heading", { name: "Цезарь" })).toBeVisible();
  });

  test("photo enlarges full screen", async ({ page }) => {
    await page.goto("/menu");
    await page.locator("#cat-salads").getByRole("button", { name: /Цезарь/ }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Увеличить фото" }).click();
    await expect(page.locator(".object-contain")).toBeVisible();
  });

  test("search finds dishes and shows an empty state", async ({ page }) => {
    await page.goto("/menu");
    const search = page.getByPlaceholder("Найти блюдо").locator("visible=true");
    await search.fill("бургер");
    await expect(page.getByRole("button", { name: /Дабл Бургер/ })).toBeVisible();
    await search.fill("zzzz");
    await expect(page.getByText("Ничего не нашлось")).toBeVisible();
  });
});
