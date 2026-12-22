import test from "node:test";
import assert from "node:assert/strict";
import { cameraEventSources, cameraEventRows, cameraEventFilterCounts, fetchCameraEvents } from "../src/camera-events.js";

const camera = "camera.front";
const other = "camera.back";
const motion = "binary_sensor.front_motion";
const person = "binary_sensor.front_person";
const animal = "binary_sensor.front_animal";
const smart = "event.front_smart_detection";
const sound = "event.front_sound_detection";
const vehicle = "event.front_vehicle";
const bell = "event.bell";
const foreign = "binary_sensor.back_motion";
function fixture() {
  const hass = { states: {}, entities: {} };
  const add = (id, device, key, attributes = {}, extra = {}) => {
    hass.entities[id] = { device_id: device, translation_key: key, ...extra };
    hass.states[id] = { state: "off", attributes };
  };
  add(camera, "front");
  add(other, "back");
  add(motion, "front", "motion", { device_class: "motion" });
  add(person, "front", "person_detected", { device_class: "motion" });
  add(animal, "front", undefined, { device_class: "motion" });
  add(smart, "front", "smart_detection", { event_types: ["person", "pet", "package", "license_plate", "line_crossing"] });
  add(sound, "front", "sound_detection", { event_types: ["bark", "baby_cry"] });
  add(vehicle, "front", "vehicle", { event_types: ["detected"] });
  add(bell, "entry", "doorbell", { event_types: ["ring"] });
  add(foreign, "back", "motion", { device_class: "motion" });
  add("binary_sensor.front_motion_disabled", "front", "motion", {}, { disabled: true });
  add("binary_sensor.front_online", "front", "online", { device_class: "connectivity" });
  return hass;
}

test("discovers all camera detection types, including dedicated event entities, and scopes them to the camera", () => {
  const hass = fixture();
  const sources = cameraEventSources(hass, camera, null, { camera, triggers: [bell] });
  assert.deepEqual(sources.map(s => s.id), [motion, person, animal, smart, sound, vehicle, bell]);
  assert.deepEqual(sources.find(s => s.id === animal).types, ["animal"]);
  assert.deepEqual(sources.find(s => s.id === smart).types, ["person", "animal", "package", "license_plate", "line_crossing"]);
  assert.deepEqual(sources.find(s => s.id === sound).types, ["sound"]);
  assert.deepEqual(sources.find(s => s.id === bell).types, ["doorbell"]);
});

test("keeps single-camera room motion fallback but excludes other cameras and ambiguous rooms", () => {
  const hass = fixture();
  hass.entities[camera].device_id = null;
  const room = { ents: { cameras: [{id: camera}], motion: [{id: motion}, {id: foreign}] } };
  // The sensors belonging to another camera must not be used by the fallback.
  assert.deepEqual(cameraEventSources(hass, camera, room).map(s => s.id), [motion]);
  room.ents.cameras.push({id: other});
  assert.deepEqual(cameraEventSources(hass, camera, room), []);
});

test("normalizes timestamp events and binary transitions, preserves plates, deduplicates overlapping representations", () => {
  const hass = fixture(), sources = cameraEventSources(hass, camera, null, { camera, triggers: [bell] });
  const from = Date.parse("2026-12-19T00:00:00Z");
  const to = from + 3600000;
  const binary = (seconds, state) => ({ s: state, lc: from / 1000 + seconds });
  const event = (seconds, event_type, event_id, extra = {}) => ({
    s: new Date(from + seconds * 1000).toISOString(),
    a: { event_type, event_id, ...extra }
  });
  const history = {
    [motion]: [binary(-10, "on"), binary(20, "on"), binary(21, "off"), binary(30, "on"), binary(31, "on")],
    [person]: [binary(119, "on"), binary(121, "off"), binary(140, "on")],
    [smart]: [event(-5, "person", "old"), event(120, "person", "p"), event(160, "package", "pkg"), event(170, "line_crossing", "line")],
    [sound]: [event(180, "bark", "audio")],
    [vehicle]: [event(200, "detected", "v"), event(201, "detected", "v", { license_plate: "ABC123" })],
    [bell]: [event(220, "ring", "ding")],
  };
  const rows = cameraEventRows(history, sources, from, to);
  assert.deepEqual(rows.map(row => row.type), ["doorbell", "vehicle", "sound", "line_crossing", "package", "person", "person", "motion"]);
  assert.equal(rows.find(row => row.type === "vehicle").plate, "ABC123");
  assert.deepEqual(rows.find(row => row.type === "vehicle").types, ["vehicle", "license_plate"]);
  assert.equal(rows.find(row => row.type === "sound").detail, "bark");
  assert.equal(rows.filter(row => row.event && row.type === "person").length, 1);
});

test("fetches history with attributes, for every available source", async () => {
  const hass = fixture(), sources = cameraEventSources(hass, camera);
  hass.callWS = async request => {
    assert.equal(request.type, "history/history_during_period");
    assert.equal(request.no_attributes, false);
    assert.deepEqual(request.entity_ids, sources.map(s => s.id));
    return {};
  };
  assert.deepEqual(await fetchCameraEvents(hass, sources), []);
});

test("filters include only recorded types and combine overlapping speaking detections", () => {
  const hass = fixture();
  const speaking = "binary_sensor.front_speaking_detected";
  hass.entities[speaking] = { device_id: "front", translation_key: "speaking_detected" };
  hass.states[speaking] = { state: "off", attributes: {} };
  const sources = cameraEventSources(hass, camera);
  assert.equal(sources.find(source => source.id === speaking).type, "sound");
  const from = Date.parse("2026-12-19T00:00:00Z");
  const timestamp = new Date(from + 10000).toISOString();
  const rows = cameraEventRows({
    [speaking]: [{ s: "on", lc: from / 1000 + 9 }],
    [sound]: [
      { s: timestamp, a: { event_type: "speaking", event_id: "1" } },
      { s: timestamp, a: { event_type: "bark", event_id: "1" } },
    ],
    [motion]: [{ s: "on", lc: from / 1000 + 20 }],
  }, sources, from, from + 60000);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.filter(row => row.type === "sound").map(row => row.detail), ["speaking", "bark"]);
  assert.deepEqual(cameraEventFilterCounts(rows), [["sound", 2], ["motion", 1]]);
  assert.deepEqual(cameraEventFilterCounts([]), []);
});


test("unrelated device entities named after a car, pet or doorbell do not become detections", () => {
  const hass = fixture();
  for (const [id, device_class] of [
    ["binary_sensor.car_camera_online", "connectivity"],
    ["binary_sensor.cat_camera_charging", "battery_charging"],
    ["binary_sensor.car_charging_detected", "battery_charging"],
    ["binary_sensor.doorbell_tamper", "tamper"],
    ["event.car_camera_restarted", undefined],
  ]) {
    hass.entities[id] = { device_id: "front" };
    hass.states[id] = { state: "on", attributes: { device_class } };
  }
  const sources = cameraEventSources(hass, camera);
  assert.deepEqual(sources.map(source => source.id), [motion, person, animal, smart, sound, vehicle]);
});
