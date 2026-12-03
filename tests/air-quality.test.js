import assert from "node:assert/strict";
import { test } from "node:test";
import { AIR, AIR_CLASSES, airRate, airQualityRule } from "../src/air-quality.js";
import { headerReadings } from "./helpers/header-module.js";

const readings = (deviceClass, value, overrides = {}) => headerReadings({ language: "en", states: { "sensor.air": { state: String(value), attributes: { device_class: deviceClass } } } }, [{ entity: "sensor.air", ...overrides }]);

test("air card ratings retain the original species-specific boundaries", () => {
  const boundaries = {
    carbon_dioxide: [800, 1200], volatile_organic_compounds: [300, 1000],
    volatile_organic_compounds_parts: [220, 660], pm25: [12, 35], pm10: [25, 50],
    pm1: [10, 25], aqi: [50, 100], nitrogen_dioxide: [40, 100], ozone: [60, 120],
  };
  assert.deepEqual(AIR_CLASSES, Object.keys(boundaries));
  for (const [deviceClass, [good, moderate]] of Object.entries(boundaries)) {
    assert.equal(airQualityRule(deviceClass), AIR[deviceClass]);
    for (const [value, expected] of [[0, 0], [good, 0], [good + 0.01, 1], [moderate, 1], [moderate + 0.01, 2]]) {
      assert.equal(airRate(deviceClass, value), expected, `${deviceClass}: ${value}`);
      assert.equal(readings(deviceClass, value).length, expected > 0 ? 1 : 0, `${deviceClass} header: ${value}`);
    }
  }
});

test("humidity follows both sides of the existing good and moderate ranges", () => {
  for (const [value, expected] of [[24.9, 2], [25, 1], [29.9, 1], [30, 0], [60, 0], [60.1, 1], [70, 1], [70.1, 2]]) {
    assert.equal(airRate("humidity", value), expected);
    assert.equal(readings("humidity", value).length, expected > 0 ? 1 : 0);
  }
});

test("legacy manual overrides cannot change automatic air quality visibility", () => {
  for (const overrides of [
    { thresholdBelow: 1000, thresholdAbove: 0 },
    { thresholdAbove: 999999 },
    { thresholdAbove: "bad" },
    { thresholdBelow: 2000 },
  ]) {
    assert.equal(readings("carbon_dioxide", 800, overrides).length, 0);
    assert.equal(readings("carbon_dioxide", 801, overrides).length, 1);
    assert.equal(readings("humidity", 48, overrides).length, 0);
    assert.equal(readings("humidity", 20, overrides).length, 1);
  }
  assert.equal(airQualityRule("temperature"), null);
  assert.equal(airQualityRule(undefined), null);
});
