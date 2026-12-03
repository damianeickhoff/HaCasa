import assert from "node:assert/strict";
import { test } from "node:test";
import { detectionType, roomDetections } from "../src/detections.js";

const entry = (id, state = "on", attributes = {}, reg = {}) => ({ id: "binary_sensor." + id, state: { state, attributes, last_changed: "2026-01-01T10:00:00Z" }, reg });
test("recognizes dedicated object sensors and preserves generic movement/presence", () => {
  for (const [name, type] of [["camera_person_occupancy", "person"], ["camera_car", "vehicle"], ["camera_pet_detected", "animal"], ["camera_dog_motion", "animal"]]) assert.equal(detectionType(entry(name)), type);
  assert.equal(detectionType(entry("hall", "on", { device_class: "motion" })), "motion");
  assert.equal(detectionType(entry("hall", "on", { device_class: "occupancy" })), "presence");
  assert.equal(detectionType(entry("carpet")), null);
  assert.equal(detectionType(entry("front", "on", {}, { translation_key: "person_detected" })), "person");
  assert.equal(detectionType(entry("front", "on", { object_type: "vehicle" })), "vehicle");
  assert.equal(detectionType({ id: "sensor.car_count", state: { state: "2" } }), null);
});
test("manual type overrides recognition but not existing explicit door/card kinds", () => {
  const sensor = entry("unusual");
  assert.equal(detectionType(sensor, { home: { detectionKinds: { [sensor.id]: "animal" } } }), "animal");
  assert.equal(detectionType(sensor, { cards: { [sensor.id]: { kind: "door" } }, home: { detectionKinds: { [sensor.id]: "person" } } }), null);
});
test("UniFi Protect uses registered detection keys, not camera names or enabled-feature switches", () => {
  for (const [key, type] of [["person_detected", "person"], ["vehicle_detected", "vehicle"], ["animal_detected", "animal"], ["object_detected", "motion"]]) assert.equal(detectionType(entry("renamed_camera", "on", {}, { platform: "unifiprotect", translation_key: key })), type);
  assert.equal(detectionType(entry("car_person_motion", "on", { device_class: "motion" }, { platform: "unifiprotect" })), "motion");
  for (const key of ["detections_person", "detections_vehicle", "detections_animal", "detections_motion", "tracking_person", "car_alarm_detected"]) assert.equal(detectionType(entry("person", "on", {}, { platform: "unifiprotect", translation_key: key })), null);
  assert.equal(detectionType(entry("person_detected", "on", {}, { entity_category: "diagnostic" })), null);
});
test("groups types without duplicate alerts and rejects unavailable or unknown states", () => {
  const result = roomDetections([entry("one_person"), entry("two_person"), entry("car", "off"), entry("dog", "unavailable"), entry("motion", "unknown", { device_class: "motion" })]);
  assert.equal(result.length, 2);
  assert.equal(result[0].type, "person");
  assert.equal(result[0].ids.length, 2);
  assert.equal(result[0].active, true);
  assert.equal(result[1].active, false);
});
test("room filters override global types including none, while sensor and ticker exclusions remain respected", () => {
  const sensors = [entry("person"), entry("car")];
  const config = { home: { detectionTypes: ["person"] }, pages: { yard: { detectionTypes: ["vehicle"] } } };
  assert.deepEqual(roomDetections(sensors, config, "hall").map(group => group.type), ["person"]);
  assert.deepEqual(roomDetections(sensors, config, "yard").map(group => group.type), ["vehicle"]);
  config.pages.yard.detectionTypes = [];
  assert.deepEqual(roomDetections(sensors, config, "yard"), []);
  assert.deepEqual(roomDetections(sensors, { home: { bannerSensors: [] } }), []);
  assert.equal(roomDetections(sensors, { pages: { hall: { tickerSkip: [sensors[0].id] } } }, "hall", true).length, 1);
  assert.equal(roomDetections(sensors, { pages: { hall: { tickerSkip: [sensors[0].id] } } }, "hall", false).length, 2);
});
