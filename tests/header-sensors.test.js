import assert from "node:assert/strict";
import { test } from "node:test";
import { headerReadings, migrateHeaderSensors } from "../src/header-sensors.js";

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

test("simple legacy header sensors migrate once into home and room model settings", () => {
  const original = {
    home: { temperature: "sensor.temp", humidity: "sensor.hum" },
    pages: {
      home: { pills: [{ id: "co2", placement: "header", entity: "sensor.co2", text: "CO₂", thresholdAbove: 1000 }, { id: "lights" }] },
      bedroom: { temperature: "sensor.bedroom_temp", pills: [{ id: "air", placement: "both", entity: "sensor.air", text: "Lucht", showValue: true, thresholdBelow: 0 }] },
    },
  };
  const before = structuredClone(original);
  const migrated = migrateHeaderSensors(original);
  assert.deepEqual(original, before);
  assert.equal(migrated.home.temperature, "sensor.temp");
  assert.equal(migrated.home.humidity, "sensor.hum");
  assert.equal(migrated.home.headerSensors[0].entity, "sensor.co2");
  assert.equal(migrated.home.headerSensors[0].thresholdAbove, 1000);
  assert.deepEqual(migrated.pages.home.pills, [{ id: "lights" }]);
  assert.equal(migrated.pages.bedroom.headerSensors[0].thresholdBelow, 0);
  assert.equal(migrated.pages.bedroom.pills[0].placement, undefined);
  assert.equal(migrated.pages.bedroom.pills[0].showValue, true);
  assert.equal(migrateHeaderSensors(migrated), migrated);
});

test("ordinary pills and advanced legacy templates or conditions are not silently converted", () => {
  const original = { pages: { home: { pills: [
    { id: "ordinary", entity: "sensor.co2" },
    { id: "template", placement: "header", entity: "sensor.co2", text: "{{ states('sensor.co2') }}" },
    { id: "condition", placement: "header", entity: "sensor.co2", visEntity: "binary_sensor.test" },
  ] } } };
  assert.equal(migrateHeaderSensors(original), original);
  assert.equal(migrateHeaderSensors(undefined), undefined);
  assert.equal(migrateHeaderSensors({ home: {} }).home.headerSensors, undefined);
});
