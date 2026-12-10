import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";

// Runs against an already running app (npm run dev / npm start). Uses the system Chrome — no browser download.
const phone = (width: number, height: number) => ({ ...devices["Pixel 7"], viewport: { width, height }, channel: "chrome" as const });

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    // distinct client IP per run so the per-IP rate limiter does not throttle the suite
    extraHTTPHeaders: { "x-forwarded-for": `10.77.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` },
    trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "m360", use: phone(360, 800) },
    { name: "m375", use: phone(375, 812) },
    { name: "m390", use: phone(390, 844) },
    { name: "m402", use: phone(402, 874) },
    { name: "m430", use: phone(430, 932) },
    { name: "tablet", use: { viewport: { width: 768, height: 1024 }, channel: "chrome", hasTouch: true } },
    { name: "desktop", use: { viewport: { width: 1440, height: 900 }, channel: "chrome" } },
  ],
});
