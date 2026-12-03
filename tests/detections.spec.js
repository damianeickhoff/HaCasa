import { test, expect } from "@playwright/test";

async function setup(page) {
  await page.goto("/tests/detections.html");
  await page.waitForFunction(() => window.panel?.home);
  await page.evaluate(() => {
    const panel = window.panel, entities = { ...panel.hass.entities }, states = { ...panel.hass.states };
    for (const [suffix, type, state] of [["one", "person", "on"], ["two", "vehicle", "on"], ["three", "animal", "off"]]) {
      const id = "binary_sensor.synthetic_" + suffix;
      entities[id] = { entity_id: id, device_id: "synthetic_camera", platform: "unifiprotect", translation_key: type + "_detected" };
      states[id] = { entity_id: id, state, last_changed: "2026-01-01T10:00:00Z", attributes: { friendly_name: "Synthetic " + suffix } };
    }
    const id = "binary_sensor.synthetic_feature";
    entities[id] = { entity_id: id, device_id: "synthetic_camera", platform: "unifiprotect", translation_key: "detections_animal", entity_category: "diagnostic" };
    states[id] = { entity_id: id, state: "on", attributes: { friendly_name: "Animal detection enabled" } };
    panel.hass = { ...panel.hass, entities, states, devices: { ...panel.hass.devices, synthetic_camera: { id: "synthetic_camera", area_id: "living_room" } } };
    panel.userConfig = { ...panel.userConfig, home: { detectionTypes: ["person", "vehicle", "animal"] } };
    panel.applyConfig();
  });
}

for (const width of [390, 1280]) {
  test(`typed detections drive room and home banners and rotating status at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await setup(page);
    await expect(page.locator(".banner.show")).toContainText("Personen, Voertuigen in Living room");
    await expect(page.locator(".banner.show")).not.toContainText("Dieren");
    await page.evaluate(() => { window.panel.route = { path: "/" + window.panel.rooms.find(room => room.id === "living_room").slug, prefix: "" }; });
    await expect(page.locator(".title .ticker")).toContainText("Personen");
    await expect(page.locator(".title .ticker")).toContainText("Voertuigen");
    await page.evaluate(() => window.setState("on", "binary_sensor.synthetic_three"));
    await expect(page.locator(".banner.show")).toContainText("Dieren");
    await page.locator(".banner.show").screenshot({ path: testInfo.outputPath(`detections-banner-${width}.png`) });
    await page.evaluate(() => window.setState("unavailable", "binary_sensor.synthetic_one"));
    await expect(page.locator(".banner.show")).not.toContainText("Personen");
    await page.evaluate(() => { window.panel.userConfig = { ...window.panel.userConfig, pages: { living_room: { detectionTypes: ["animal"] } } }; window.panel.applyConfig(); });
    await expect(page.locator(".banner.show")).toHaveText("Dieren in Living room");
    await expect(page.locator(".title .ticker")).not.toContainText("Voertuigen");
    const widthData = await page.locator(".banner.show").evaluate(element => ({ scroll: element.scrollWidth, client: element.clientWidth }));
    expect(widthData.scroll).toBeLessThanOrEqual(widthData.client + 1);
  });
}

test("room selections save an empty filter and restore global defaults", async ({ page }) => {
  await setup(page);
  await page.evaluate(() => window.panel.openPopup({ type: "page", key: "living_room" }));
  for (const label of ["Personen", "Voertuigen", "Dieren"]) await page.locator(".detection-types").getByRole("button", { name: label, exact: true }).click();
  await page.getByRole("button", { name: "Opslaan", exact: true }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("mock:hacasa_nova_dev"))?.pages.living_room.detectionTypes)).toEqual([]);
  await expect(page.locator(".banner.show")).toHaveCount(0);
  await page.evaluate(() => window.panel.openPopup({ type: "page", key: "living_room" }));
  await page.getByRole("button", { name: "Standaard detectietypes herstellen", exact: true }).click();
  await page.getByRole("button", { name: "Opslaan", exact: true }).click();
  await expect(page.locator(".banner.show")).toContainText("Personen");
});

test("global settings offer filters and explicit type mapping without UniFi-only dependencies", async ({ page }, testInfo) => {
  await setup(page);
  await page.evaluate(() => { window.panel.route = { path: "/-/settings", prefix: "" }; window.panel.stab = "meldingen"; });
  const filters = page.locator(".detection-types");
  await expect(filters.getByRole("button", { name: "Personen", exact: true })).toHaveAttribute("aria-pressed", "true");
  await filters.getByRole("button", { name: "Voertuigen", exact: true }).click();
  await filters.screenshot({ path: testInfo.outputPath("detections-settings.png") });
  await page.getByRole("combobox", { name: "binary_sensor.synthetic_one", exact: true }).selectOption("animal");
  await expect(page.getByRole("combobox", { name: "binary_sensor.synthetic_feature", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: /^Opslaan/ }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("mock:hacasa_nova_dev"))?.home.detectionKinds["binary_sensor.synthetic_one"])).toBe("animal");
  await page.evaluate(() => { window.panel.route = { path: "/", prefix: "" }; });
  await expect(page.locator(".banner.show")).toContainText("Dieren in Living room");
  await expect(page.locator(".banner.show")).not.toContainText("Voertuigen");
});
