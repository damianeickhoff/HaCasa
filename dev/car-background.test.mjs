import test from "node:test";
import assert from "node:assert/strict";
import { roomCarTrackers, carTrackerState } from "../src/car-background.js";

const car = "device_tracker.car_location";
const phone = "device_tracker.phone";
const disabled = "device_tracker.disabled";
const manual = "device_tracker.manual";
const room = { id: "driveway", ents: { all: [] } };
const fixture = () => ({
  entities: {
    [car]: { device_id: "car" },
    [phone]: { device_id: "car", area_id: "hall" },
    [disabled]: { area_id: "driveway", disabled: true },
    [manual]: { area_id: "garage" },
    "sensor.car_battery": { area_id: "driveway" },
  },
  devices: { car: { area_id: "driveway" } },
  states: { [car]: { state: "home" }, [phone]: { state: "home" }, [manual]: { state: "not_home" } },
});

test("discovers an assigned location tracker via its device area and honors explicit entity areas", () => {
  const hass = fixture();
  assert.deepEqual(roomCarTrackers(hass, room), [car]);
  assert.deepEqual(roomCarTrackers(hass, { id: "hall" }), [phone]);
  assert.deepEqual(roomCarTrackers(hass, null), []);
});

test("also supports trackers explicitly added to a HaCasa room", () => {
  const hass = fixture();
  const added = { ...room, ents: { all: [{ id: manual }, { id: disabled }] } };
  assert.deepEqual(roomCarTrackers(hass, added), [car, manual]);
  assert.equal(carTrackerState(hass, added, manual).state, "not_home");
});

test("reads only the selected vehicle's live location and follows changes", () => {
  const hass = fixture();
  assert.equal(carTrackerState(hass, room, car).state, "home");
  hass.states = { ...hass.states, [car]: { state: "not_home" } };
  assert.equal(carTrackerState(hass, room, car).state, "not_home");
  hass.states = { ...hass.states, [car]: { state: "work" } };
  assert.equal(carTrackerState(hass, room, car).state, "work");
  hass.states = { ...hass.states, [car]: { state: "unavailable" } };
  assert.equal(carTrackerState(hass, room, car).state, "unavailable");
  assert.equal(carTrackerState(hass, room, phone), undefined);
  assert.equal(carTrackerState(hass, room, disabled), undefined);
  assert.equal(carTrackerState(hass, room, undefined), undefined);
  hass.devices = { car: { area_id: "garage" } };
  assert.equal(carTrackerState(hass, room, car), undefined);
});

test("an entity assigned directly to an area works before the device registry arrives", () => {
  const hass = { entities: { [car]: { area_id: room.id } }, states: { [car]: { state: "home" } } };
  assert.deepEqual(roomCarTrackers(hass, room), [car]);
  assert.equal(carTrackerState(hass, room, car).state, "home");
  assert.deepEqual(roomCarTrackers({ states: {} }, room), []);
});
