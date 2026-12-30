// Home Assistant represents a car's location as a device_tracker entity.
// A room can contain several trackers, so the user chooses which one represents the car.
const byRegistry = new WeakMap();

function trackersByArea(hass) {
  const registry = hass.entities;
  if (!registry) return new Map();
  const cached = byRegistry.get(registry);
  if (cached && cached.devices === hass.devices) return cached.areas;
  const areas = new Map();
  for (const [id, entry] of Object.entries(registry)) {
    if (!id.startsWith("device_tracker.") || entry.disabled) continue;
    const area = entry.area_id || hass.devices?.[entry.device_id]?.area_id;
    if (!area) continue;
    if (!areas.has(area)) areas.set(area, []);
    areas.get(area).push(id);
  }
  byRegistry.set(registry, { devices: hass.devices, areas });
  return areas;
}

export function roomCarTrackers(hass, room) {
  if (!room) return [];
  const registry = hass.entities || {};
  const assigned = new Set(trackersByArea(hass).get(room.id) || []);
  for (const entry of room.ents?.all || []) {
    if (entry.id.startsWith("device_tracker.") && !registry[entry.id]?.disabled) assigned.add(entry.id);
  }
  return [...assigned];
}

export function carTrackerState(hass, room, tracker) {
  return tracker && roomCarTrackers(hass, room).includes(tracker) ? hass.states?.[tracker] : undefined;
}
