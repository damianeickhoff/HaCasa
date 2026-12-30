// The mock home (dev/index.html) loads and draws its rooms (the page-error check is in fixtures.js).
import { test, expect, openHome } from "./fixtures.js";

test("mock home loads without page errors", async ({ page }) => {
  await openHome(page);
  await page.waitForTimeout(2000);   // late renders (weather, events, templates) throw after the first paint too
});
