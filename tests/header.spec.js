import { test, expect } from "@playwright/test";

const co2 = { id: "co2", entity: "sensor.living_room_co2" };
const header = page => page.locator(".title .temp");
const co2Text = page => header(page).locator(":scope > span").filter({ hasText: "CO₂" });
const row = page => page.locator(".title .tl > .pills");

test.beforeEach(async ({ page }) => {
  await page.goto("/tests/fork.html");
  await page.waitForFunction(() => window.setHeaderSensors && window.panel.home);
});

test("native air readings update automatically at the card boundary, equality and recovery", async ({ page }) => {
  await page.evaluate(() => window.setState("800"));
  await page.evaluate(config => window.setHeaderSensors([config]), co2);
  await expect(co2Text(page)).toHaveCount(0);
  await page.evaluate(() => window.setState("1201"));
  await expect(co2Text(page)).toHaveText("1201 ppm CO₂");
  await expect(row(page)).not.toContainText("CO₂");
  await expect.poll(() => page.evaluate(() => window.panel.home.headerSensors[0]?.value)).toBe(1201);
  for (const state of ["800", "unknown", "unavailable", ""]) {
    await page.evaluate(value => window.setState(value), state);
    await expect(co2Text(page)).toHaveCount(0);
  }
  await page.evaluate(() => window.setState("1300"));
  await expect(co2Text(page)).toHaveText("1300 ppm CO₂");
  await page.evaluate(() => window.setState("800"));
  await expect(co2Text(page)).toHaveCount(0);
});

test("header uses the same spans, separators and styling as temperature and humidity", async ({ page }) => {
  await page.evaluate(config => window.setHeaderSensors([{ ...config, thresholdAbove: undefined }]), co2);
  await expect(co2Text(page)).toHaveText("940 ppm CO₂");
  await expect(header(page).locator("button,ha-icon,.pills,.header-indicators")).toHaveCount(0);
  const styles = await header(page).evaluate(element => {
    const humidity = [...element.children].find(child => child.tagName === "SPAN" && child.textContent.includes("luchtvochtigheid"));
    const reading = [...element.children].find(child => child.tagName === "SPAN" && child.textContent.includes("CO₂"));
    const css = node => { const style = getComputedStyle(node); return [style.font, style.color, style.letterSpacing, style.textTransform]; };
    return { humidity: css(humidity), reading: css(reading), separator: reading.previousElementSibling.className };
  });
  expect(styles.reading).toEqual(styles.humidity);
  expect(styles.separator).toBe("dt");
});

test("header and ordinary pills are independent", async ({ page }) => {
  await page.evaluate(async config => {
    await window.setHeaderSensors([{ ...config, thresholdAbove: 800 }]);
    await window.setPills([{ id: "normal", entity: config.entity, text: "Gewone pil" }]);
  }, co2);
  await expect(co2Text(page)).toContainText("940 ppm");
  await expect(row(page)).toContainText("Gewone pil");
  await page.evaluate(() => window.setPills([]));
  await expect(co2Text(page)).toContainText("940 ppm");
  await page.evaluate(() => window.setHeaderSensors([]));
  await expect(co2Text(page)).toHaveCount(0);
});

test("legacy pill fields do not migrate into the native header or override ordinary pills", async ({ page }) => {
  await page.evaluate(config => window.setPills([{ ...config, placement: "header", text: "Gewone pil", showValue: true, thresholdAbove: 999999 }]), co2);
  await expect(co2Text(page)).toHaveCount(0);
  await expect(row(page)).toContainText("Gewone pil");
  await expect(row(page)).not.toContainText("940");
  expect(await page.evaluate(() => window.panel.config.home.headerSensors)).toBeUndefined();
});

test("loading native settings leaves stored configuration unchanged", async ({ page }) => {
  const saved = await page.evaluate(async config => {
    const settings = { setupDone: true, kept30: true, hintSeen: true, language: "nl", rooms: ["living_room"], home: { headerSensors: [config] }, pages: {} };
    const serialized = JSON.stringify(settings);
    localStorage.setItem("mock:hacasa_nova_dev", serialized);
    await Object.getPrototypeOf(window.panel).loadUser.call(window.panel);
    await window.panel.updateComplete;
    return { before: serialized, after: localStorage.getItem("mock:hacasa_nova_dev") };
  }, co2);
  await expect(co2Text(page)).toHaveText("940 ppm CO₂");
  expect(saved.after).toBe(saved.before);
});

test("ordinary pill editor no longer offers header-extension controls", async ({ page }) => {
  await page.evaluate(async config => {
    await window.setPills([{ ...config, text: "Gewone pil" }]);
    window.panel.openPopup({ type: "pilledit", key: "home", pill: config.id });
  }, co2);
  await expect(page.locator(".popup")).toBeVisible();
  await expect(page.getByText("Waarde bij tekst", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("spinbutton", { name: /Ondergrens|Bovengrens/ })).toHaveCount(0);
});

test("header formatting follows the panel language rather than the HA language", async ({ page }) => {
  await page.evaluate(async config => {
    window.panel.hass = { ...window.panel.hass, language: "en" };
    await window.setState("1234.56");
    await window.setHeaderSensors([config]);
  }, co2);
  await expect(co2Text(page)).toHaveText("1234,56 ppm CO₂");
});

test("automatic humidity and room model work without weather", async ({ page }) => {
  await page.evaluate(async () => {
    await window.setHeaderSensors([{ id: "humidity", entity: "sensor.living_room_humidity", label: "Vocht", thresholdBelow: 30 }], "living_room");
    window.panel.route = { path: "/living-room", prefix: "" };
    await window.panel.updateComplete;
  });
  await expect(header(page)).not.toContainText("Vocht");
  await page.evaluate(() => window.setState("20", "sensor.living_room_humidity"));
  await expect(header(page)).toContainText("20% Vocht");
  await expect.poll(() => page.evaluate(() => window.panel.room.headerSensors[0]?.value)).toBe(20);
  await page.evaluate(async () => { window.panel.route = { path: "/", prefix: "" }; await window.panel.updateComplete; });
  await expect(header(page)).not.toContainText("Vocht");
});

test("page sensor settings save to home next to temperature and humidity and can be removed", async ({ page }) => {
  await page.evaluate(() => window.panel.openPopup({ type: "page", key: "home" }));
  await page.getByRole("button", { name: "Kopwaarde toevoegen", exact: true }).click();
  const editor = page.locator(".header-sensor");
  await editor.locator("select").selectOption(co2.entity);
  await editor.locator('input[type="text"]').fill("CO₂");
  await editor.locator('input[type="text"]').blur();
  await expect(editor.getByRole("spinbutton")).toHaveCount(0);
  await expect(editor).toContainText("Automatisch volgens de luchtkwaliteitskaart");
  await page.getByRole("button", { name: "Opslaan", exact: true }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("mock:hacasa_nova_dev"))?.home.headerSensors[0])).toMatchObject({ entity: co2.entity, label: "CO₂" });
  await expect(co2Text(page)).toContainText("940 ppm");
  await page.evaluate(() => window.panel.openPopup({ type: "page", key: "home" }));
  await page.locator(".header-sensor").getByRole("button", { name: "Verwijderen", exact: true }).click();
  await page.getByRole("button", { name: "Opslaan", exact: true }).click();
  await expect(co2Text(page)).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("mock:hacasa_nova_dev"))?.home.headerSensors)).toEqual([]);
});

test("manual fields are available only for non-air entities in home and room editors", async ({ page }) => {
  for (const key of ["home", "living_room"]) {
    await page.evaluate(async pageKey => {
      await window.setHeaderSensors([{ id: "co2", entity: "sensor.living_room_co2", thresholdBelow: 2000, thresholdAbove: 0 }], pageKey);
      window.panel.openPopup({ type: "page", key: pageKey });
    }, key);
    const editor = page.locator(".header-sensor");
    await expect(editor.getByRole("spinbutton")).toHaveCount(0);
    await expect(editor.getByRole("alert")).toHaveCount(0);
    await editor.locator("select").selectOption("sensor.living_room_temperature");
    await expect(editor.getByRole("spinbutton")).toHaveCount(2);
    await editor.getByRole("spinbutton", { name: "Ondergrens", exact: true }).fill("0");
    await editor.getByRole("spinbutton", { name: "Ondergrens", exact: true }).blur();
    await page.getByRole("button", { name: "Opslaan", exact: true }).click();
    const saved = await page.evaluate(pageKey => {
      const config = JSON.parse(localStorage.getItem("mock:hacasa_nova_dev"));
      return (pageKey === "home" ? config.home : config.pages[pageKey]).headerSensors[0];
    }, key);
    expect(saved).toMatchObject({ entity: "sensor.living_room_temperature", thresholdBelow: 0 });
    expect(saved.thresholdAbove).toBeUndefined();
  }
});

test("room air card and header agree when CO2 moves between good, moderate and poor", async ({ page }) => {
  await page.evaluate(async config => {
    await window.setHeaderSensors([{ ...config, thresholdAbove: 999999 }], "living_room");
    const panel = window.panel;
    panel.userConfig = { ...panel.userConfig, pages: { ...panel.userConfig.pages, living_room: { ...panel.userConfig.pages.living_room, add: ["air"] } } };
    panel.applyConfig();
    window.panel.route = { path: "/living-room", prefix: "" };
    await window.panel.updateComplete;
  }, co2);
  for (const [value, rating, visible] of [["800", "Goed", false], ["801", "Matig", true], ["1200", "Matig", true], ["1201", "Slecht", true]]) {
    await page.evaluate(state => window.setState(state), value);
    await expect(page.locator(".card.air .rt")).toHaveText(rating);
    await expect(co2Text(page)).toHaveCount(visible ? 1 : 0);
  }
});

test("room page editor stores sensor selection in room settings", async ({ page }) => {
  await page.evaluate(() => window.panel.openPopup({ type: "page", key: "living_room" }));
  await page.getByRole("button", { name: "Kopwaarde toevoegen", exact: true }).click();
  await page.locator(".header-sensor select").selectOption(co2.entity);
  await page.getByRole("button", { name: "Opslaan", exact: true }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("mock:hacasa_nova_dev"))?.pages.living_room.headerSensors[0]?.entity)).toBe(co2.entity);
});

test("home Kop settings expose header sensors beside the native sensor selectors", async ({ page }) => {
  await page.evaluate(async () => {
    window.panel.route = { path: "/-/settings", prefix: "" };
    window.panel.stab = "startpagina";
    await window.panel.updateComplete;
  });
  await page.getByRole("button", { name: "Kopwaarde toevoegen", exact: true }).click();
  await page.locator(".header-sensor select").selectOption(co2.entity);
  await page.getByRole("button", { name: /^Opslaan/ }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("mock:hacasa_nova_dev"))?.home.headerSensors[0]?.entity)).toBe(co2.entity);
});

test("each native value flows inline with humidity on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(config => window.setHeaderSensors([{ ...config, thresholdAbove: 800 }]), co2);
  const boxes = await header(page).evaluate(element => {
    const spans = [...element.querySelectorAll(":scope > span")];
    const humidity = spans.find(child => child.textContent.includes("luchtvochtigheid"));
    const reading = spans.find(child => child.textContent.includes("CO₂"));
    return { humidity: humidity.getBoundingClientRect().toJSON(), reading: reading.getBoundingClientRect().toJSON() };
  });
  expect(Math.abs(boxes.humidity.y - boxes.reading.y)).toBeLessThan(2);
  expect(boxes.reading.left).toBeGreaterThan(boxes.humidity.right);
});

for (const width of [320, 390, 900, 1280]) {
  test(`native header fits at ${width}px with multiple sensors and long labels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(async config => { await window.setState("300", "sensor.living_room_voc"); await window.setHeaderSensors([
      { ...config, thresholdAbove: 800 },
      { id: "voc", entity: "sensor.living_room_voc" },
      { ...config, id: "long", label: "Eenheelerglangeluchtkwaliteitsindicatorzonderwoordafbreking".repeat(2), thresholdAbove: undefined },
    ]); }, co2);
    await expect(header(page).locator(":scope > span")).toHaveCount(6);
    const bounds = await header(page).locator(":scope > span").evaluateAll(elements => elements.map(element => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, right: rect.right, scroll: element.scrollWidth, width: element.clientWidth };
    }));
    for (const reading of bounds) {
      expect(reading.left).toBeGreaterThanOrEqual(0);
      expect(reading.right).toBeLessThanOrEqual(width);
      expect(reading.scroll).toBeLessThanOrEqual(reading.width + 1);
    }
  });
}
