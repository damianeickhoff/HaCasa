// Every room and overview page of the mock home opens without a page error (the check is in fixtures.js).
import { test, expect, openHome, go } from "./fixtures.js";

const panel = page => ({ eval: fn => page.evaluate(fn) });

test("every room opens", async ({ page }) => {
  await openHome(page);
  const rooms = await page.evaluate(() => document.querySelector("hacasa-nova").rooms.map(r => ({ slug: r.slug, name: r.name })));
  expect(rooms.length).toBeGreaterThan(1);
  for (const r of rooms) {
    await go(page, "/" + r.slug);
    // the room's tab in the room bar is the active one
    await expect.poll(() => page.evaluate(() => document.querySelector("hacasa-nova").shadowRoot.querySelector(".links a.active")?.textContent.trim())).toBe(r.name);
  }
  await go(page, "/");
});

test("every overview page and the settings open", async ({ page }) => {
  await openHome(page);
  for (const key of ["sensoren", "energie", "beveiliging", "automatiseringen", "systeem"]) {
    await go(page, await page.evaluate(k => document.querySelector("hacasa-nova").pagePath(k), key));
    await expect.poll(() => page.evaluate(() => document.querySelector("hacasa-nova").page)).toBe(key);
  }
  await go(page, await page.evaluate(() => document.querySelector("hacasa-nova").pagePath("instellingen")));
  await expect.poll(() => page.evaluate(() => document.querySelector("hacasa-nova").settings)).toBe(true);
  await go(page, "/");
  await expect.poll(() => page.evaluate(() => { const el = document.querySelector("hacasa-nova"); return [el.page, el.settings]; })).toEqual([null, false]);
});
