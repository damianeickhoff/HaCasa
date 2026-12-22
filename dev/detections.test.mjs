import test from "node:test";
import assert from "node:assert/strict";
import { detectionType, detectionMappingEntries, roomDetections, selectedDetectionTypes } from "../src/detections.js";

const time = "2026-12-22T10:00:00Z";
const later = "2026-12-22T10:01:00Z";
const sensor = (name, device_class, metadata = {}, state = "on", last_changed = time) => ({
  id: "binary_sensor." + name,
  reg: metadata,
  state: { state, last_changed, attributes: { device_class } },
});

test("names alone cannot turn unrelated binary sensors into detections", () => {
  for (const [name, deviceClass] of [["car_charging", "battery_charging"], ["auto_lock", "lock"], ["cat_litter_box_full", "problem"]]) {
    const entry = sensor(name, deviceClass);
    assert.equal(detectionType(entry), null);
    assert.equal(detectionType(entry, { home: { detectionKinds: { [entry.id]: "animal" } } }), "animal");
  }
  assert.equal(detectionType(sensor("driveway_person", "motion")), "person");
  assert.equal(detectionType(sensor("office", "occupancy")), "presence");
  assert.equal(detectionType(sensor("hall", "motion")), "motion");
});

test("known Protect keys work after renaming, and capability sensors are ignored", () => {
  assert.equal(detectionType(sensor("front", undefined, { platform: "unifiprotect", translation_key: "vehicle_detected" })), "vehicle");
  assert.equal(detectionType(sensor("front_animal_enabled", "motion", { platform: "unifiprotect", translation_key: "animal_enabled" })), null);
  assert.equal(detectionType(sensor("person", "motion", { disabled: true })), null);
  assert.equal(detectionType(sensor("person", "motion", { entity_category: "diagnostic" })), null);
});

test("typed detections are opt-in and room settings can override or inherit", () => {
  const entries = [sensor("motion", "motion")];
  assert.equal(roomDetections(entries, {}, "hall"), null);
  const config = { home: { detectionTypes: ["motion"] }, pages: { bedroom: { detectionTypes: false }, garage: { detectionTypes: [] } } };
  assert.deepEqual(selectedDetectionTypes(config, "hall"), ["motion"]);
  assert.equal(roomDetections(entries, config, "bedroom"), null);
  assert.deepEqual(roomDetections(entries, config, "garage"), []);
});

test("banner exclusions preserve the last detection while ticker exclusions are independent", () => {
  const motion = sensor("hall_motion", "motion");
  const person = sensor("hall_person", "motion", {}, "on", later);
  const config = { home: { detectionTypes: ["motion", "person"], bannerSensors: [motion.id] }, pages: { hall: { tickerSkip: [motion.id] } } };
  assert.deepEqual(roomDetections([motion, person], config, "hall"), [{ type: "motion", active: true, since: time }]);
  assert.deepEqual(roomDetections([motion, person], config, "hall", true), [{ type: "person", active: false, since: later }]);
});

test("groups multiple sensors and ignores unavailable states", () => {
  const entries = [sensor("motion_1", "motion", {}, "on"), sensor("motion_2", "motion", {}, "off", later), sensor("motion_3", "motion", {}, "unavailable", "2026-12-22T10:02:00Z")];
  assert.deepEqual(roomDetections(entries, { home: { detectionTypes: ["motion"] } }, "hall"), [{ type: "motion", active: true, since: later }]);
});

test("mapping lists only motion detections and intentionally assigned binary sensors", () => {
  const motion = sensor("doorbell_motion", "motion");
  const person = sensor("doorbell_person", undefined, { platform: "unifiprotect", translation_key: "person_detected" });
  const animal = sensor("shed_animal", undefined, { platform: "unifiprotect", translation_key: "animal_detected" });
  const occupancy = sensor("office_occupancy", "occupancy");
  const unknown = sensor("custom_presence_sensor", undefined);
  const unrelated = [
    sensor("shed_bark", "sound", { platform: "unifiprotect", translation_key: "bark_detected" }),
    sensor("doorbell_smoke_alarm", "motion", { platform: "unifiprotect", translation_key: "smoke_alarm_detected" }),
    sensor("camera_is_dark", "light"),
    sensor("printer_cartridge_problem", "problem"),
    sensor("door_tamper", "tamper"),
    sensor("apple_tv_keyboard_focus", undefined),
    sensor("car_charging", "battery_charging"),
    unknown
  ];
  const rooms = [
    { id: "driveway", ents: { all: [motion, person, ...unrelated] } },
    { id: "garage", ents: { all: [animal, motion] } },
    { id: "office", ents: { all: [occupancy] } },
  ];
  const automatic = detectionMappingEntries(rooms);
  assert.deepEqual(automatic.mapped.map(entry => entry.id), [motion.id, person.id, animal.id, occupancy.id]);
  assert.deepEqual(automatic.unclassified.map(entry => entry.id), unrelated.map(entry => entry.id));
  const explicit = detectionMappingEntries(rooms, { home: { detectionKinds: { [unknown.id]: "presence" } } });
  assert.equal(explicit.mapped.find(entry => entry.id === unknown.id).override, "presence");
  assert.ok(!explicit.unclassified.some(entry => entry.id === unknown.id));
  assert.deepEqual(detectionMappingEntries(rooms, { home: { detectionKinds: { [unknown.id]: undefined } } }).mapped.map(entry => entry.id), automatic.mapped.map(entry => entry.id));
});
