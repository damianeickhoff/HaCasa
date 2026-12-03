import assert from "node:assert/strict";
import { test } from "node:test";
import { headerReadings, setLang } from "./helpers/header-module.js";

const hass = (state, deviceClass = "carbon_dioxide", unit = "ppm") => ({ language: "nl", states: { "sensor.co2": { state, attributes: { device_class: deviceClass, unit_of_measurement: unit } } } });

test("native header readings derive numeric state, unit and label without pill configuration", () => {
  assert.deepEqual(headerReadings(hass("1350"), [{ entity: "sensor.co2", thresholdAbove: 1000 }]), [
    { entity: "sensor.co2", value: 1350, label: "CO₂", unit: "ppm", text: "1350 ppm CO₂" },
  ]);
  assert.equal(headerReadings(hass("1234.56"), [{ entity: "sensor.co2", label: "Slaapkamer" }])[0].text, "1234,56 ppm Slaapkamer");
  assert.equal(headerReadings(hass("1234.56"), [{ entity: "sensor.co2" }])[0].text, "1234,56 ppm CO₂");
});

test("missing and invalid readings are hidden even when no bounds are configured", () => {
  for (const state of [undefined, null, "", " ", "unknown", "unavailable", "1350ppm", "Infinity"]) {
    assert.deepEqual(headerReadings(hass(state), [{ entity: "sensor.co2" }]), []);
  }
  assert.deepEqual(headerReadings(hass("1350"), [{ entity: "sensor.missing" }]), []);
  assert.deepEqual(headerReadings(hass("1350"), [{ entity: "sensor.co2", hidden: true }]), []);
});

test("non-air readings retain manual bounds and raw units", () => {
  const sensors = [{ entity: "sensor.co2", thresholdBelow: 30, thresholdAbove: 60 }];
  for (const [state, count] of [["29", 1], ["30", 0], ["45", 0], ["60", 0], ["61", 1]]) {
    assert.equal(headerReadings(hass(state, "temperature", "°C"), sensors).length, count);
  }
  assert.deepEqual(headerReadings(hass("1300", "temperature", "°C"), [{ entity: "sensor.co2", thresholdBelow: 1000, thresholdAbove: 500 }]), []);
});

test("header measurements follow the panel locale rather than the HA profile", () => {
  setLang("en");
  assert.equal(headerReadings(hass("1234.56"), [{ entity: "sensor.co2" }])[0].text, "1234.56 ppm CO₂");
  setLang("nl");
  assert.equal(headerReadings({ ...hass("1234.56"), language: "en" }, [{ entity: "sensor.co2" }])[0].text, "1234,56 ppm CO₂");
});
