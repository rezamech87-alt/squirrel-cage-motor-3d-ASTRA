import { Page, expect, test } from "@playwright/test";
/* eslint-disable @typescript-eslint/no-explicit-any */
const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => {
  const list: string[] = []; errors.set(page, list);
  page.on("pageerror", (e) => list.push(e.message)); page.on("console", (m) => { if (m.type() === "error") list.push(m.text()); });
  await page.goto("/?debug"); await page.waitForFunction(() => (window as any).__ema);
  await page.evaluate(() => (window as any).__ema.set({ quality: "low" }));
});
test.afterEach(async ({ page }) => { expect(errors.get(page)).toEqual([]); });
const status = (page: Page) => page.locator("header .status");

for (const type of ["cage", "slipring"]) test(`every view and pole number renders: ${type}`, async ({ page }) => {
  await page.locator("header select").first().selectOption(type);
  const view = page.getByLabel("View", { exact: true });
  for (const v of await view.locator("option").evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value))) { await view.selectOption(v); await page.waitForTimeout(150); }
  await view.selectOption("field");
  for (const p of [2, 4, 6, 8, 10, 12]) { await page.evaluate((q) => (window as any).__ema.engine && (document.querySelectorAll('[aria-label="Number of poles"] button')[[2, 4, 6, 8, 10, 12].indexOf(q)] as HTMLElement).click(), p); await page.waitForTimeout(150); }
});
test("starts, stops, stalls and explains it", async ({ page }) => {
  await expect(status(page)).toHaveText("Running");
  await page.getByRole("button", { name: "Stop", exact: true }).click(); await expect(status(page)).toHaveText("Coasting down");
  await page.getByRole("button", { name: "Start", exact: true }).click(); await expect(status(page)).toHaveText("Running", { timeout: 40000 });
  await page.getByRole("button", { name: "Torque and current" }).click();
  await page.getByRole("button", { name: "Stall it" }).click(); await expect(status(page)).toHaveText("Stalled", { timeout: 40000 });
  await expect(page.getByText("The load is stronger than the motor")).toBeVisible();
});
test("negative slip feeds power back in advanced mode", async ({ page }) => {
  await page.getByRole("button", { name: "Advanced" }).click(); await page.getByRole("button", { name: "Torque and current" }).click();
  await page.getByRole("button", { name: "Generate" }).click(); await expect(status(page)).toHaveText("Generating", { timeout: 30000 });
  await expect(page.getByText("fed back")).toBeVisible();
});
test("parts can be selected, isolated, hidden and come back with another motor", async ({ page }) => {
  await page.getByRole("tab", { name: "Parts" }).click(); await page.getByRole("button", { name: "Rotor bars", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Rotor bars" })).toBeVisible();
  await page.getByRole("button", { name: "Show only this" }).click();
  expect(await page.evaluate(() => (window as any).__ema.ui().only)).toEqual(["rotorBars"]);
  await page.locator("header select").first().selectOption("slipring");
  expect(await page.evaluate(() => (window as any).__ema.ui().only)).toBeNull();
  await page.getByRole("button", { name: "Slip rings", exact: true }).click(); await expect(page.getByRole("heading", { name: "Slip rings" })).toBeVisible();
});
test("a click in the 3D picture selects a part", async ({ page }) => {
  await page.waitForTimeout(800); const b = (await page.locator(".stage canvas").boundingBox())!;
  await page.mouse.click(b.x + b.width * 0.5, b.y + b.height * 0.5); await expect.poll(() => page.evaluate(() => (window as any).__ema.ui().selected)).toBeTruthy();
});
test("speed calculator", async ({ page }) => {
  await page.getByRole("button", { name: "Speed and poles" }).click();
  for (const [p, n] of [["2", "3,000"], ["4", "1,500"], ["6", "1,000"], ["8", "750"]]) { await page.getByLabel("Number of poles in the calculator").getByRole("button", { name: p, exact: true }).click(); await expect(page.getByTestId("ns")).toHaveText(n); }
});
for (const width of [1280, 390]) test(`all pages and lessons in German at ${width} px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 }); await page.getByRole("button", { name: "DE", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  for (let i = 0; i < 7; i++) {
    await page.locator(".nav button").nth(i).click(); await page.waitForTimeout(150);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    if (i === 1) for (let k = 0; k < 6; k++) { await page.getByRole("button", { name: "Nächste Lektion" }).click(); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); }
  }
});
