import { Page, expect, test } from "@playwright/test";
import fs from "node:fs";
/* eslint-disable @typescript-eslint/no-explicit-any */
const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => {
  const list: string[] = []; errors.set(page, list);
  page.on("pageerror", (e) => list.push(e.message)); page.on("console", (m) => { if (m.type() === "error") list.push(m.text()); });
  await open(page);
});
test.afterEach(async ({ page }) => { expect(errors.get(page)).toEqual([]); });
async function open(page: Page) { await page.goto("/?debug"); await page.waitForFunction(() => (window as any).__ema); await page.evaluate(() => (window as any).__ema.set({ quality: "low" })); }
const PAGES = ["motor", "electricity", "field", "speed", "curve", "circuit", "starting", "vfd", "mv", "cooling", "insulation", "bearings", "protection", "design", "energy", "nameplate", "selection", "retrofit", "calculators", "faults", "monitoring", "testbench", "academy", "about"];
const status = (page: Page) => page.locator("header .status"), state = <T>(page: Page, f: string) => page.evaluate((c) => new Function("e", "u", "return " + c)((window as any).__ema.engine, (window as any).__ema.ui()), f) as Promise<T>;
const goTo = async (page: Page, p: string) => { await page.evaluate((x) => (window as any).__ema.go(x), p); await expect(page.locator("main")).not.toContainText("Loading"); };
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

for (const v of ["A", "B", "C", "D", "E", "F", "G"]) test(`motor ${v}: every view draws`, async ({ page }) => {
  await page.getByLabel("Motor type").selectOption(v); const view = page.getByLabel("View", { exact: true }).first();
  const all = await view.locator("option:not([disabled])").evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value)); expect(all.length).toBeGreaterThan(10);
  for (const k of all) { await view.selectOption(k); await page.waitForTimeout(120); }
  expect(await state(page, "Number.isFinite(e.op.t) && e.n > 0")).toBe(true);
});
for (const p of PAGES) test(`every control works: ${p}`, async ({ page }) => {
  await goTo(page, p); await page.waitForTimeout(200);
  const r = await page.evaluate(async (target) => {
    const A = (window as any).__ema, seen = new Set<string>(), bad: string[] = []; let used = 0; window.print = () => {}; window.confirm = () => false; HTMLAnchorElement.prototype.click = function () {};
    const wait = () => new Promise((f) => setTimeout(f, 12)), put = (el: any, v: string, type: string) => { const proto = el instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement; Object.getOwnPropertyDescriptor(proto.prototype, "value")!.set!.call(el, v); el.dispatchEvent(new Event(type, { bubbles: true })); };
    const name = (e: any) => e.tagName + "|" + (e.getAttribute("aria-label") || e.id || e.closest("label")?.textContent || e.textContent || "").trim().slice(0, 60) + "|" + (e.type ?? "");
    const check = (what: string) => { const t = (document.querySelector(".app") as HTMLElement | null)?.innerText; if (t === undefined) bad.push(what + ": page is gone"); else { const m = t.match(/.{0,30}\b(NaN|Infinity|undefined|∞)\b.{0,10}|\[object.{10}/); if (m) bad.push(what + ": " + m[0]); } };
    check("start");
    for (let round = 0; round < 260; round++) {
      if (A.ui().page !== target) { A.go(target); await new Promise((f) => setTimeout(f, 60)); }
      const el = [...document.querySelectorAll<any>("main button, main select, main input, main textarea")].find((x) => !x.disabled && x.type !== "file" && !seen.has(name(x))); if (!el) break;
      const n = name(el); seen.add(n); used++;
      if (el.tagName === "SELECT") for (const o of [...el.options].filter((o: any) => !o.disabled).slice(0, 12)) { if (!el.isConnected) break; put(el, o.value, "change"); await wait(); check(n + "=" + o.value); }
      else if (el.type === "range" || el.type === "number") for (const v of [el.min, el.max, ...(el.type === "number" ? ["", "-5", "0"] : [])]) { if (v === undefined || !el.isConnected) continue; put(el, v, "input"); await wait(); check(n + "=" + v); }
      else if (el.tagName === "INPUT" && el.type !== "checkbox" && el.type !== "radio") { put(el, "x", "input"); await wait(); check(n); put(el, "", "input"); }
      else { el.click(); await wait(); check(n); }
    }
    return { used, bad };
  }, p);
  expect(r.bad).toEqual([]); if (p !== "about") expect(r.used).toBeGreaterThan(2); expect(await overflow(page)).toBeLessThanOrEqual(0);
});
for (const width of [1440, 390]) for (const lang of ["EN", "DE"]) test(`all pages in ${lang} at ${width} px without sideways scrolling, with author credit`, async ({ page }) => {
  await page.setViewportSize({ width, height: 860 }); await page.getByRole("button", { name: lang, exact: true }).click(); await expect(page.locator("html")).toHaveAttribute("lang", lang.toLowerCase());
  for (const p of PAGES) { await page.evaluate((x) => (window as any).__ema.go(x), p); await page.waitForTimeout(180); expect(await overflow(page), p).toBeLessThanOrEqual(0); await expect(page.locator("footer .credit")).toHaveText(lang === "EN" ? "Developed by Reza Mardani" : "Entwickelt von Reza Mardani"); }
});
test("starts, stops, pauses and resets", async ({ page }) => {
  await expect(status(page)).toHaveText("Running");
  await page.getByRole("button", { name: "Stop", exact: true }).click(); await expect(status(page)).toHaveText("Coasting down");
  await page.getByRole("button", { name: "Start", exact: true }).click(); await expect(status(page)).toHaveText("Running", { timeout: 40_000 });
  await page.getByRole("button", { name: "Pause", exact: true }).click(); await page.waitForTimeout(150); const t = await state<number>(page, "e.time"); await page.waitForTimeout(500); expect(await state<number>(page, "e.time")).toBe(t);
  await page.getByRole("button", { name: "Continue", exact: true }).click(); await expect.poll(() => state<number>(page, "e.time")).toBeGreaterThan(t);
  await page.getByRole("button", { name: "Reset simulation" }).click(); await expect(status(page)).toHaveText("Off"); expect(await state(page, "[e.n, e.cfg.fault]")).toEqual([0, null]);
});
test("slow motion changes the picture, not the motor", async ({ page }) => { const n = await state<number>(page, "e.n"); await page.getByLabel("Slow motion").selectOption("400"); await page.waitForTimeout(300); expect(Math.abs((await state<number>(page, "e.n")) - n)).toBeLessThan(2); await expect(page.locator(".stage .hint")).toContainText("1:400"); });
test("search opens a page, a part and a lesson", async ({ page }) => {
  const s = page.getByRole("combobox", { name: "Search pages, parts and lessons" });
  await s.fill("nameplate"); await page.getByRole("option", { name: /Nameplate.*Page/ }).click(); expect(await state(page, "u.page")).toBe("nameplate");
  await s.fill("rotor bars"); await s.press("Enter"); expect(await state(page, "[u.page, u.selected]")).toEqual(["motor", "rotorBars"]);
  await s.fill("Schlupf"); await page.getByRole("option", { name: /Rotor slip/ }).click(); await expect(page.getByRole("heading", { level: 1 })).toContainText("Rotor slip");
});
test("all 31 lessons open; the quiz explains and progress is kept", async ({ page }) => {
  await goTo(page, "academy");
  for (let i = 1; i <= 31; i++) { await expect(page.getByRole("heading", { level: 1 })).toContainText(`${i}. `); if (i < 31) await page.getByRole("button", { name: "Next lesson" }).click(); }
  await page.locator("#lesson").selectOption("0"); await page.getByRole("button", { name: "The rotor", exact: true }).click(); await expect(page.getByText("Not quite.")).toBeVisible();
  await page.getByRole("button", { name: "The stator", exact: true }).click(); await page.getByRole("button", { name: "It doubles", exact: true }).click(); await expect(page.getByText("1 of 31 lessons completed")).toBeVisible();
  await open(page); await goTo(page, "academy"); await expect(page.getByText("1 of 31 lessons completed")).toBeVisible();
});
test("state can be saved and loaded; a damaged file is refused", async ({ page }) => {
  await page.evaluate(() => (window as any).__ema.configure({ level: 0.55, load: "conveyor" })); await goTo(page, "about");
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save state" }).click()]), text = fs.readFileSync((await d.path())!, "utf8"); expect(JSON.parse(text).schema).toBe("motor-simulator/1.0");
  await page.evaluate(() => (window as any).__ema.configure({ level: 0.2, load: "fan" }));
  await page.getByLabel("Load state").setInputFiles({ name: "s.json", mimeType: "application/json", buffer: Buffer.from(text) }); await expect.poll(() => state(page, "[e.cfg.level, e.cfg.load]")).toEqual([0.55, "conveyor"]);
  await page.getByLabel("Load state").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from('{"schema":"x"}') }); await expect(page.getByText("File refused, nothing was changed.")).toBeVisible(); expect(await state(page, "e.cfg.level")).toBe(0.55);
});
test("a click in the 3D picture selects a part", async ({ page }) => {
  await page.waitForTimeout(800); const b = (await page.locator(".stage canvas").boundingBox())!;
  await page.mouse.click(b.x + b.width * 0.5, b.y + b.height * 0.5); await expect.poll(() => state(page, "u.selected")).toBeTruthy();
});
test("notice is shown", async ({ page }) => { await expect(page.locator("footer")).toContainText("Educational simulator — not for actual motor design, equipment selection, electrical installation, commissioning or safety-system design."); });
