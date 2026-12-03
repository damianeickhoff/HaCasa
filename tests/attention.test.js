import assert from "node:assert/strict";
import { test } from "node:test";
import { attentionNumber, attentionRule, batteryNeedsAttention, attentionVisible, attentionTimed, attentionKind } from "../src/attention.js";

test("battery defaults, inclusive boundary and per-entity overrides", () => {
  assert.equal(batteryNeedsAttention("20", {}, "sensor.battery"), true);
  assert.equal(batteryNeedsAttention("21", {}, "sensor.battery"), false);
  const home = { lowBattery: 30, attention: { "sensor.battery": { batteryBelow: 10 } } };
  assert.equal(batteryNeedsAttention("11", home, "sensor.battery"), false);
  assert.equal(batteryNeedsAttention("10", home, "sensor.battery"), true);
  assert.equal(batteryNeedsAttention("29", home, "sensor.other"), true);
  assert.equal(batteryNeedsAttention("0", { attention: { "sensor.battery": { batteryBelow: 0 } } }, "sensor.battery"), true);
});

test("invalid battery values never become zero and invalid settings fall back", () => {
  for (const value of [null, undefined, "", " ", "unknown", "unavailable", NaN, Infinity, -1, 101, true, [], {}]) assert.equal(batteryNeedsAttention(value, {}, "sensor.battery"), false);
  for (const value of [null, "", -1, 101, Infinity, true]) assert.equal(batteryNeedsAttention("25", { lowBattery: 30, attention: { "sensor.battery": { batteryBelow: value } } }, "sensor.battery"), true);
  assert.equal(attentionNumber("1.5"), 1.5);
  assert.equal(attentionNumber("bad"), null);
});

test("exclusions cover all entity alert types but never notification IDs", () => {
  const home = { attention: { "sensor.battery": { excluded: true } } };
  for (const kind of ["battery", "unavailable", "automation", "update"]) assert.equal(attentionVisible({ kind, id: "sensor.battery" }, home), false);
  assert.equal(batteryNeedsAttention("1", home, "sensor.battery"), false);
  assert.equal(attentionVisible({ kind: "notification", id: "sensor.battery" }, home), true);
  assert.equal(attentionVisible({ kind: "update", id: "update.other" }, home), true);
  assert.deepEqual(attentionRule({}, "constructor"), {});
});

test("unavailability delay respects exact boundary and fails open on missing timestamps", () => {
  const now = Date.parse("2026-01-01T12:00:00Z"), since = new Date(now - 60000).toISOString();
  const home = { attention: { "light.test": { unavailableMinutes: 2 } } };
  for (const kind of ["unavailable", "automation"]) {
    assert.equal(attentionVisible({ kind, id: "light.test", since }, home, now), false);
    assert.equal(attentionVisible({ kind, id: "light.test", since }, home, now + 60000), true);
    for (const value of [undefined, null, "", "bad"]) assert.equal(attentionVisible({ kind, id: "light.test", since: value }, home, now), true);
  }
  assert.equal(attentionVisible({ kind: "unavailable", id: "light.test", since }, { attention: { "light.test": { unavailableMinutes: -1 } } }, now), true);
  assert.equal(attentionVisible({ kind: "update", id: "light.test", since }, home, now), true);
  assert.equal(attentionTimed(home), true);
  assert.equal(attentionTimed({ attention: { "light.test": { excluded: true, unavailableMinutes: 2 } } }), false);
});

test("settings only offer meaningful thresholds for the entity type", () => {
  assert.equal(attentionKind({ entity_id: "sensor.battery", attributes: { device_class: "battery" } }), "battery");
  assert.equal(attentionKind({ entity_id: "binary_sensor.battery", attributes: { device_class: "battery" } }), "other");
  assert.equal(attentionKind({ entity_id: "light.test" }), "unavailable");
  assert.equal(attentionKind({ entity_id: "automation.test" }), "unavailable");
  assert.equal(attentionKind({ entity_id: "sensor.temperature" }), "other");
  assert.equal(attentionKind({ entity_id: "update.test" }), "other");
});
