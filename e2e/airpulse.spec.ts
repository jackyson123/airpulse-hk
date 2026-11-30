import { expect, test } from "@playwright/test";

function collectErrors(page: import("@playwright/test").Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(String(error)));
  return errors;
}

test.describe("AirPulse HK dashboard", () => {
  test("loads live EPD + HKO data with no console errors", async ({ page }) => {
    const errors = collectErrors(page);
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);

    await expect(page.getByRole("heading", { name: "AirPulse HK" })).toBeVisible();
    await expect(page.locator("#hero-station")).toHaveText("中西區");
    await expect(page.getByText("現時空氣質素健康指數")).toBeVisible();

    const aqhi = await page.locator("#live .num").first().innerText();
    expect(Number(aqhi)).toBeGreaterThan(0);
    expect(Number(aqhi)).toBeLessThan(16);

    await expect(page.locator('[data-testid="station-marker"]')).toHaveCount(18);
    await expect(page.locator('[data-testid="ranking-row"]')).toHaveCount(18);
    await expect(page.locator("svg.recharts-surface")).toHaveCount(1);
    await expect(page.locator("#live").getByText("你附近")).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("switches station from the selector and updates the hero", async ({ page }) => {
    await page.goto("/");
    await page.selectOption("#station-select", "causeway-bay");
    await expect(page.locator("#hero-station")).toHaveText("銅鑼灣");
    await expect(page.locator("#live").getByText("路邊監測站")).toBeVisible();
    await expect(page.locator("#trend")).toContainText("銅鑼灣 24 小時走勢");
  });

  test("clicking a map marker selects that station", async ({ page }) => {
    await page.goto("/");
    const marker = page.locator('[data-station-id="mong-kok"]');
    await marker.scrollIntoViewIfNeeded();
    await marker.click({ force: true });
    await expect(page.locator("#hero-station")).toHaveText("旺角");
  });

  test("ranking filter narrows to the three roadside stations", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("rank-filter-roadside").click();
    await expect(page.getByTestId("ranking-row")).toHaveCount(3);
    await page.getByTestId("rank-filter-general").click();
    await expect(page.getByTestId("ranking-row")).toHaveCount(15);
    await page.getByTestId("rank-filter-all").click();
    await expect(page.getByTestId("ranking-row")).toHaveCount(18);
  });

  test("health advice tabs switch audience and combine UV", async ({ page }) => {
    await page.goto("/");
    const panel = page.getByRole("tabpanel");
    await expect(panel).toContainText("AQHI");

    await page.getByTestId("advice-tab-sensitive").click();
    await expect(page.getByTestId("advice-tab-sensitive")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tabpanel")).toContainText("兒童");

    await page.getByTestId("advice-tab-exercise").click();
    await expect(page.getByRole("tabpanel")).toContainText("運動");
  });

  test("saves the favourite station on this device", async ({ page }) => {
    await page.goto("/");
    await page.selectOption("#station-select", "sha-tin");
    await page.getByRole("button", { name: "設為常用監測站" }).click();
    await expect(page.getByRole("button", { name: "取消常用監測站" })).toBeVisible();

    const saved = await page.evaluate(() => window.localStorage.getItem("airpulse.favorite.v1"));
    expect(saved).toBe("sha-tin");

    await page.reload();
    await expect(page.locator("#hero-station")).toHaveText("沙田");
    await expect(page.locator("#live").getByText("常用站")).toBeVisible();
  });

  test("chart comparison modes can be switched", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("chart-mode-generalAvg")).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("chart-mode-roadsideAvg").click();
    await expect(page.getByTestId("chart-mode-roadsideAvg")).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#trend")).toContainText("路邊站平均");
    await page.getByTestId("chart-mode-none").click();
    await expect(page.getByTestId("chart-mode-none")).toHaveAttribute("aria-pressed", "true");
  });

  test("has no horizontal overflow at this viewport", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('[data-testid="station-marker"]')).toHaveCount(18);
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);
  });

  test("serves live station payload from the API route", async ({ request }) => {
    const response = await request.get("/api/airpulse");
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toContain("no-store");
    const json = await response.json();
    expect(json.ok).toBe(true);
    expect(json.readings).toHaveLength(18);
    expect(Object.keys(json.history)).toHaveLength(18);
    expect(json.sources.aqhi.status).toBe("ok");
    expect(json.sources.history.status).toBe("ok");
    expect(json.sources.hko.status).toBe("ok");
  });
});
