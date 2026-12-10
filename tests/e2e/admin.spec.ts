import { expect, test, type Page } from "@playwright/test";

// Admin flows are viewport-independent: run them once.
test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "desktop only"));

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.fill("input[name=email]", process.env.ADMIN_EMAIL!);
  await page.fill("input[name=password]", process.env.ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "Войти" }).click();
  await page.waitForURL(/\/admin$/);
}

test("admin is closed to anonymous visitors, pages and APIs alike", async ({ page, request }) => {
  await page.goto("/admin/reservations");
  await expect(page).toHaveURL(/\/admin\/login$/);
  const forged = await request.get("/admin", { headers: { cookie: "cay_admin=eyJ1aWQiOjEsImV4cCI6OTk5OTk5OTk5OX0.forged" }, maxRedirects: 0 });
  expect(forged.status()).toBe(307);
});

test("wrong password is refused without clearing the e-mail", async ({ page }) => {
  await page.goto("/admin/login");
  await page.fill("input[name=email]", process.env.ADMIN_EMAIL!);
  await page.fill("input[name=password]", "definitely-wrong");
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page.getByText("Неверный e-mail или пароль")).toBeVisible();
  await expect(page.locator("input[name=email]")).toHaveValue(process.env.ADMIN_EMAIL!);
});

test("price change in admin shows on the public menu", async ({ page }) => {
  await login(page);
  await page.goto("/admin/products?q=Цезарь");
  const row = page.locator("li").filter({ hasText: "Цезарь" }).first();
  const price = row.locator("input[name=price]");
  const original = await price.inputValue();
  await price.fill("51000");
  await row.getByRole("button", { name: "Сохранить цену и наличие" }).click();
  await page.waitForTimeout(800);
  await page.goto("/menu");
  await expect(page.locator("#cat-salads")).toContainText("51 000");
  // restore
  await page.goto("/admin/products?q=Цезарь");
  await page.locator("li").filter({ hasText: "Цезарь" }).first().locator("input[name=price]").fill(original);
  await page.locator("li").filter({ hasText: "Цезарь" }).first().getByRole("button", { name: "Сохранить цену и наличие" }).click();
  await page.waitForTimeout(800);
});

test("reservation can be confirmed and filtered by status", async ({ page }) => {
  await login(page);
  await page.goto("/admin/reservations?status=PENDING");
  const first = page.locator("li").filter({ has: page.getByRole("button", { name: "Подтвердить" }) }).first();
  const code = (await first.textContent())!.match(/CH-[A-Z0-9]{6}/)![0];
  await first.getByRole("button", { name: "Подтвердить" }).click();
  await page.goto("/admin/reservations?status=CONFIRMED");
  await expect(page.getByText(code)).toBeVisible();
});

test("product editor saves translations and validates required fields", async ({ page }) => {
  await login(page);
  await page.goto("/admin/products/new");
  await page.fill("input[name=price]", "12000");
  await page.getByRole("button", { name: "Сохранить" }).click();
  await expect(page.locator("input[name=nameRu]:invalid")).toHaveCount(1); // required RU name blocks submit
  await page.fill("input[name=nameRu]", "E2E тестовое блюдо");
  await page.fill("input[name=nameEn]", "E2E test dish");
  await page.getByRole("button", { name: "Сохранить" }).click();
  await page.waitForURL(/\/admin\/products\/\d+\?created=1/);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Удалить блюдо" }).click();
  await page.waitForURL(/\/admin\/products$/);
  await expect(page.getByText("E2E тестовое блюдо")).toHaveCount(0);
});
