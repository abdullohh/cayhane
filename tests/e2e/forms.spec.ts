import { expect, test } from "@playwright/test";
import { ORIGIN } from "./origin";

const randomIp = () => `10.8.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
const tomorrow = () => new Date(Date.now() + 5 * 3600e3 + 864e5).toISOString().slice(0, 10);

test.describe("booking", () => {
  test.beforeEach(async ({ context, page }) => {
    await page.setExtraHTTPHeaders({ "x-forwarded-for": randomIp() });
    await context.addCookies([{ name: "cay_locale", value: "ru", url: ORIGIN }, { name: "cay_branch", value: "almazar", url: ORIGIN }]);
  });

  test("shows validation, then confirms only after the server stores the booking", async ({ page }, info) => {
    await page.goto("/booking");
    await page.getByRole("button", { name: /Забронировать стол/ }).click();
    await expect(page.getByText("Нужно ваше согласие")).toBeVisible();
    await expect(page.getByTestId("booking-code")).toHaveCount(0);

    await page.getByRole("radio", { name: /Завтра/ }).click();
    const slots = page.locator('[role=radiogroup][aria-label="Время"] [role=radio]');
    await slots.nth(4).click();
    await page.getByPlaceholder("Как к вам обращаться").fill(`E2E ${info.project.name}`);
    await page.locator("input[type=tel]").fill("901234567");
    await expect(page.locator("input[type=tel]")).toHaveValue("+998 90 123-45-67");
    await page.locator("input.check").check();
    const res = page.waitForResponse("**/api/reservations");
    await page.getByRole("button", { name: /Забронировать стол/ }).click();
    expect((await res).status()).toBe(201);
    await expect(page.getByTestId("booking-code")).toHaveText(/^CH-[A-Z0-9]{6}$/);
  });

  test("API rejects a second booking of the same table within two hours", async ({ request }, info) => {
    const time = ["12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00"][["m360", "m375", "m390", "m402", "m430", "tablet", "desktop"].indexOf(info.project.name)];
    const body = { branchId: 1, date: tomorrow(), time, guests: 2, tableId: 1, name: "API test", phone: "+998901112233", consent: true };
    const headers = { "x-forwarded-for": `10.9.${Math.floor(Math.random() * 250)}.1` };
    const first = await request.post("/api/reservations", { data: body, headers });
    const second = await request.post("/api/reservations", { data: body, headers });
    expect([201, 409]).toContain(first.status()); // 409 if a previous run already holds it
    expect(second.status()).toBe(409);
    const bad = await request.post("/api/reservations", { data: { ...body, phone: "12", tableId: undefined }, headers });
    expect(bad.status()).toBe(422);
  });
});

test.describe("feedback", () => {
  test("validates and submits", async ({ page }) => {
    await page.setExtraHTTPHeaders({ "x-forwarded-for": randomIp() });
    await page.context().addCookies([{ name: "cay_locale", value: "ru", url: ORIGIN }]);
    await page.goto("/contacts");
    const form = page.locator("form").filter({ hasText: "Тема обращения" });
    await form.getByRole("button", { name: /Отправить/ }).click();
    await expect(form.getByText("Нужно ваше согласие")).toBeVisible();
    await form.locator("select").selectOption("BOOKING");
    await form.locator('input[autocomplete="name"]').fill("E2E Гость");
    await form.locator('input[type="email"]').fill("guest@example.com");
    await form.locator("textarea").fill("Проверка формы обратной связи");
    await form.locator("input.check").check();
    const res = page.waitForResponse("**/api/feedback");
    await form.getByRole("button", { name: /Отправить/ }).click();
    expect((await res).status()).toBe(201);
    await expect(page.getByText("Спасибо! Сообщение отправлено.")).toBeVisible();
  });
});
