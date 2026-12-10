// Full-page screenshots of every public page at the review viewports.
// Usage: node scripts/screens.mjs <outDir> [baseUrl]
import { chromium } from "@playwright/test";

const out = process.argv[2] ?? "test-results/screens-now";
const base = process.argv[3] ?? "http://localhost:3000";
const VIEWPORTS = [[360, 800], [390, 844], [402, 820], [430, 932], [1440, 900], [1600, 900], [1906, 912]];
const PAGES = ["/", "/menu", "/booking", "/contacts"];

const browser = await chromium.launch({ channel: "chrome" });
for (const [width, height] of VIEWPORTS) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: width < 768, hasTouch: width < 768 });
  await ctx.addCookies([{ name: "cay_locale", value: "ru", url: base }, { name: "cay_branch", value: "almazar", url: base }]);
  const page = await ctx.newPage();
  for (const path of PAGES) {
    await page.goto(base + path, { waitUntil: "load" });
    // scroll through so reveals and lazy images run, then return to top
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += height / 2) { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(140); }
    await page.waitForTimeout(600);
    await page.waitForTimeout(1200);
    // html has overflow-x: clip, so scrollWidth hides problems — measure what actually sticks out
    const overflow = await page.evaluate(() => {
      const W = document.documentElement.clientWidth;
      let max = 0;
      for (const e of document.querySelectorAll("body *")) {
        if (e.closest(".overflow-x-auto,.overflow-hidden,.marquee,[role=dialog],[aria-hidden=true]")) continue;
        const r = e.getBoundingClientRect();
        if (r.width && r.right - W > max) max = Math.round(r.right - W);
      }
      return max;
    });
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(300);
    const name = `${out}/${width}${path === "/" ? "_home" : path.replace(/\//g, "_")}.png`;
    await page.screenshot({ path: name, fullPage: true });
    if (overflow > 1) console.log(`OVERFLOW ${overflow}px ${width} ${path}`);
  }
  await ctx.close();
}
await browser.close();
console.log("done", out);
