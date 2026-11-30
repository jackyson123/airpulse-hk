import { chromium } from "playwright";
import fs from "node:fs";

const URL = "https://airpulse-hk.vercel.app/";
const browser = await chromium.launch();
const results = [];

const views = [
  ["desktop", 1440, 900, 1, "/workspace/downloads/airpulse-hk-desktop.png"],
  ["mobile", 390, 844, 2, "/workspace/downloads/airpulse-hk-mobile.png"],
];

for (const [name, width, height, dsf, out] of views) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: dsf,
    isMobile: width < 600,
    hasTouch: width < 600,
    locale: "zh-HK",
    timezoneId: "Asia/Hong_Kong",
    permissions: ["geolocation"],
    geolocation: { latitude: 22.2793, longitude: 114.1628 },
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));

  const response = await page.goto(URL, { waitUntil: "networkidle", timeout: 90000 });
  await page.waitForTimeout(2500);

  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    markers: document.querySelectorAll('[data-testid="station-marker"]').length,
    rows: document.querySelectorAll('[data-testid="ranking-row"]').length,
    station: document.querySelector("#hero-station")?.textContent?.trim(),
    aqhi: document.querySelector("#live .num")?.textContent?.trim(),
    chart: document.querySelectorAll("svg.recharts-surface").length,
  }));

  await page.screenshot({ path: out });
  const stat = fs.statSync(out);
  results.push({ name, status: response?.status(), ...metrics, errors, screenshot: out, bytes: stat.size });
  await ctx.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
