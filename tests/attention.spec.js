import { test, expect } from "@playwright/test";

const battery = "sensor.synthetic_battery";
async function setup(page) {
  await page.goto("/tests/attention.html?attention");
  await page.waitForFunction(() => window.panel?.home);
  await page.evaluate(entity => {
    const panel = window.panel;
    panel.notifications = [];
    const entities = {
      [entity]: { entity_id: entity, area_id: "living_room", entity_category: "diagnostic" },
      "light.synthetic_lamp": { entity_id: "light.synthetic_lamp", area_id: "living_room" },
    };
    const states = {
      [entity]: { entity_id: entity, state: "15", attributes: { friendly_name: "Synthetic battery", device_class: "battery", unit_of_measurement: "%" } },
      "light.synthetic_lamp": { entity_id: "light.synthetic_lamp", state: "on", attributes: { friendly_name: "Synthetic lamp" }, last_changed: new Date().toISOString() },
    };
    panel.hass = { ...panel.hass, entities, states };
    panel.userConfig = { ...panel.userConfig, rooms: ["living_room"], home: { lowBattery: 20 } };
    panel.applyConfig();
  }, battery);
  await expect.poll(() => page.evaluate(() => window.panel.home.attention.length)).toBe(1);
}

const card = page => page.locator(".strip .card").filter({ has: page.locator(".n", { hasText: /^Aandacht$/ }) });
const pill = page => page.locator(".title .pills button").filter({ hasText: /melding/ });

for (const width of [390, 1280]) {
  test(`attention settings persist, reset and keep card and pill consistent at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await setup(page);
    await expect(card(page).locator(".c")).toHaveText("1 melding");
    await expect(pill(page)).toHaveText("1 melding");
    await page.evaluate(() => { window.panel.route = { path: "/-/settings", prefix: "" }; window.panel.stab = "startpagina"; });
    await page.locator(".attention-settings select").selectOption(battery);
    const threshold = page.getByRole("spinbutton", { name: "Batterijgrens voor deze sensor (%)", exact: true });
    await threshold.fill("10");
    await threshold.blur();
    await expect(threshold).toHaveValue("10");
    await page.locator(".attention-settings").screenshot({ path: testInfo.outputPath(`attention-settings-${width}.png`) });
    await page.getByRole("button", { name: /^Opslaan/ }).click();
    await expect.poll(() => page.evaluate(entity => JSON.parse(localStorage.getItem("mock:hacasa_nova_dev"))?.home.attention[entity].batteryBelow, battery)).toBe(10);
    await page.evaluate(() => { window.panel.route = { path: "/", prefix: "" }; });
    await expect(card(page).locator(".c")).toHaveText("Alles in orde");
    await expect(pill(page)).toHaveCount(0);
    await page.evaluate(() => window.panel.openPopup({ type: "attention" }));
    await expect(page.locator(".popup")).not.toContainText("Synthetic battery");
    await page.evaluate(() => { window.panel.popup = null; window.panel.route = { path: "/-/settings", prefix: "" }; });
    await page.getByRole("checkbox", { name: "Uitsluiten van aandacht" }).check();
    await page.getByRole("button", { name: /^Opslaan/ }).click();
    await expect.poll(() => page.evaluate(entity => JSON.parse(localStorage.getItem("mock:hacasa_nova_dev"))?.home.attention[entity].excluded, battery)).toBe(true);
    await page.evaluate(entity => window.setState("5", entity), battery);
    await expect.poll(() => page.evaluate(() => window.panel.home.attention.length)).toBe(0);
    await page.locator(".attention-settings fieldset").getByRole("button", { name: "Herstel", exact: true }).click();
    await page.getByRole("button", { name: /^Opslaan/ }).click();
    await expect.poll(() => page.evaluate(() => window.panel.home.attention.length)).toBe(1);
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("mock:hacasa_nova_dev"))?.home.attention)).toBeUndefined();
    const bounds = await page.locator(".attention-settings").evaluate(element => ({ width: element.scrollWidth, visible: element.clientWidth }));
    expect(bounds.width).toBeLessThanOrEqual(bounds.visible + 1);
  });
}

test("delayed unavailability appears on the clock without a source update and clears on recovery", async ({ page }) => {
  await page.clock.install();
  await setup(page);
  await page.evaluate(() => {
    const panel = window.panel, id = "light.synthetic_lamp";
    panel.hass = { ...panel.hass, states: { ...panel.hass.states, [id]: { ...panel.hass.states[id], state: "unavailable", last_changed: new Date().toISOString() } } };
    panel.userConfig = { ...panel.userConfig, home: { lowBattery: 0, attention: { [id]: { unavailableMinutes: 1 } } } };
    panel.applyConfig();
  });
  await expect(pill(page)).toHaveCount(0);
  await page.clock.runFor(45000);
  await expect(pill(page)).toHaveCount(0);
  await page.clock.runFor(30000);
  await expect(pill(page)).toHaveText("1 melding");
  await expect(card(page).locator(".c")).toHaveText("1 melding");
  await page.evaluate(() => window.setState("on", "light.synthetic_lamp"));
  await expect(pill(page)).toHaveCount(0);
});

test("type-specific controls and validation do not store invalid thresholds", async ({ page }) => {
  await setup(page);
  await page.evaluate(() => { window.panel.route = { path: "/-/settings", prefix: "" }; window.panel.stab = "startpagina"; });
  await page.locator(".attention-settings select").selectOption(battery);
  const threshold = page.getByRole("spinbutton", { name: "Batterijgrens voor deze sensor (%)", exact: true });
  await threshold.fill("101");
  await threshold.blur();
  await expect.poll(() => page.evaluate(entity => window.panel.draft.home.attention[entity].batteryBelow, battery)).toBeUndefined();
  await threshold.fill("0");
  await threshold.blur();
  await expect.poll(() => page.evaluate(entity => window.panel.draft.home.attention[entity].batteryBelow, battery)).toBe(0);
  await page.locator(".attention-settings select").selectOption("light.synthetic_lamp");
  await expect(page.getByRole("spinbutton", { name: "Onbereikbaar na (minuten)", exact: true })).toHaveCount(1);
  await expect(threshold).toHaveCount(1);
});
