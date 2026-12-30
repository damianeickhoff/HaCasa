// Shared test setup: every test fails if the page throws (pageerror), whatever it checks itself.
import { test as base, expect } from "@playwright/test";

export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = []; page.on("pageerror", e => errors.push(e.message));
    await use(page);
    expect(errors, "page errors").toEqual([]);
  },
});
export { expect };

/** opens the mock home and waits until the panel has drawn its room bar */
export async function openHome(page) {
  await page.goto("/dev/index.html?nohint");
  await expect.poll(() => page.evaluate(() => !!document.querySelector("hacasa-nova")?.shadowRoot?.querySelector(".strip")), { timeout: 20000 }).toBe(true);
}
/** the mock home routes on the hash; the panel's own addresses start with /hacasa there */
export const go = (page, path) => page.evaluate(path => { location.hash = "#" + path.replace(/^\/hacasa/, ""); }, path);
