// Discover camera detections from the device registry, independent of the room's visible cards.
const aliases = {
  motion: ["motion", "movement", "object_detected"],
  person: ["person", "people", "human", "persoon"],
  animal: ["animal", "pet", "dog", "cat", "dier", "huisdier"],
  vehicle: ["vehicle", "car", "truck", "voertuig"],
  license_plate: ["license_plate", "licence_plate", "licenseplate", "licenceplate", "lpr", "kenteken"],
  face: ["face", "facial", "gezicht"],
  package: ["package", "parcel", "pakket"],
  sound: ["sound", "audio", "geluid"],
  fingerprint: ["fingerprint", "vingerafdruk"],
  nfc: ["nfc"],
  presence: ["presence", "occupancy", "aanwezigheid"],
  doorbell: ["doorbell", "ring", "ding", "deurbel"],
};

const soundTypes = {
  smoke_alarm: ["smoke_alarm", "smoke"], co_alarm: ["co_alarm", "co"],
  siren: ["siren"], baby_cry: ["baby_cry"], speaking: ["speaking"],
  bark: ["bark", "dog_bark"], car_alarm: ["car_alarm"], car_horn: ["car_horn"],
  glass_break: ["glass_break"],
};
const normalized = value => String(value || "").replace(/([a-z])([A-Z])/g, "$1_$2").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
function soundSubtype(value) {
  const key = normalized(value);
  for (const [type, words] of Object.entries(soundTypes)) {
    if (words.some(word => ("_" + key + "_").includes("_" + word + "_"))) return type;
  }
  return "";
}

function knownType(value) {
  const key = normalized(value);
  // Match complete words/phrases, including translation keys such as person_detected.
  if (soundSubtype(key)) return "sound";
  for (const [type, words] of Object.entries(aliases)) {
    if (words.includes(key)) return type;
  }
  for (const [type, words] of Object.entries(aliases)) {
    if (words.some(word => ("_" + key + "_").includes("_" + word + "_"))) return type;
  }
  return null;
}

// A registry key describes the entity itself; strip only the detection suffix.
function detectionKey(value, suffix = false) {
  const key = normalized(value).replace(/_(?:detected|detection)$/, "");
  for (const words of Object.values(soundTypes)) {
    if (words.some(word => key === word || suffix && key.endsWith("_" + word))) return "sound";
  }
  for (const [type, words] of Object.entries(aliases)) {
    if (words.some(word => key === word || suffix && key.endsWith("_" + word))) return type;
  }
  return null;
}

function sourceFor(id, state, reg, doorbell = false) {
  const attributes = state.attributes || {};
  const name = reg.translation_key || id.split(".")[1];
  const key = normalized(name);
  const declaredType = detectionKey(attributes.detection_type || attributes.object_type);
  const registryType = detectionKey(reg.translation_key);
  const detectionName = /_(?:detected|detection)$/.test(key);
  const namedType = detectionName ? detectionKey(key, true) : null;
  const detail = soundSubtype(attributes.detection_type || attributes.object_type) || soundSubtype(key);
  if (id.startsWith("binary_sensor.")) {
    if (!doorbell && /(?:_enabled|_supported|_available)$/.test(key)) return null;
    const deviceClass = attributes.device_class;
    const motionClass = ["motion", "occupancy", "presence", "sound"].includes(deviceClass);
    const type = doorbell ? "doorbell" : declaredType || registryType
      || (motionClass ? knownType(key) || detectionKey(deviceClass) : !deviceClass ? namedType : null);
    return type ? { id, event: false, type, types: [type], detail: type === "sound" ? detail : "" } : null;
  }
  if (!id.startsWith("event.")) return null;
  const declared = Array.isArray(attributes.event_types) ? attributes.event_types : [];
  const sound = registryType === "sound" || namedType === "sound" || attributes.device_class === "sound";
  const smart = /(?:^|_)smart_detect(?:ion)?(?:_|$)/.test(key);
  const primary = doorbell ? "doorbell" : sound ? "sound" : declaredType || registryType || namedType;
  const detection = doorbell || smart || primary || declared.some(value => detectionKey(value))
    || detectionName;
  if (!detection) return null;
  const type = primary || (smart || declared.length ? null : key.replace(/_detected$|_detection$/g, ""));
  const source = { id, event: true, type, sound, smart, detail };
  const types = [...new Set([type, ...declared.map(value => eventType(source, value)),
    ...(type === "vehicle" && Object.hasOwn(attributes, "license_plate") ? ["license_plate"] : [])].filter(Boolean))];
  return { ...source, types };
}

function eventType(source, value) {
  const key = normalized(value);
  if (source.type === "doorbell") return "doorbell";
  if (source.sound || soundSubtype(key)) return "sound";
  if (["", "detected", "detection", "triggered"].includes(key)) return source.type;
  return knownType(key) || key;
}

export function cameraEventSources(hass, cameraId, room, bell) {
  const registry = hass.entities || {};
  const device = registry[cameraId]?.device_id;
  const triggers = new Set(bell?.camera === cameraId ? bell.triggers || [] : []);
  const sources = [];
  for (const [id, state] of Object.entries(hass.states || {})) {
    const reg = registry[id] || {};
    const explicit = triggers.has(id);
    if (reg.disabled || (!explicit && (!device || reg.device_id !== device || reg.entity_category))) continue;
    const source = sourceFor(id, state, reg, explicit);
    if (source) sources.push(source);
  }
  // Existing generic room motion sensors still work for cameras without native detections.
  // Never borrow another camera's detections in a room with multiple cameras.
  if (!sources.some(source => source.type !== "doorbell") && room?.ents?.cameras?.length === 1) {
    for (const entry of room.ents.motion || []) {
      if (sources.some(source => source.id === entry.id)) continue;
      const owner = registry[entry.id]?.device_id;
      if (owner && Object.entries(registry).some(([id, reg]) => id.startsWith("camera.") && reg.device_id === owner && id !== cameraId)) continue;
      const state = hass.states[entry.id];
      if (!state) continue;
      const source = sourceFor(entry.id, state, registry[entry.id] || {});
      sources.push(source || { id: entry.id, event: false, type: "motion", types: ["motion"] });
    }
  }
  return sources;
}

function historyTime(row) {
  const stamp = row.lc ?? row.lu;
  return typeof stamp === "number" ? stamp * 1000 : Date.parse(row.last_changed || row.last_updated);
}

export function cameraEventRows(history, sources, from, to = Date.now()) {
  const rows = [];
  for (const source of sources) {
    let previous;
    for (const row of history[source.id] || []) {
      const state = row.s ?? row.state;
      const attrs = row.a || row.attributes || {};
      const time = source.event ? Date.parse(state) : historyTime(row);
      const changed = state !== previous;
      if (source.event || state === "on" || state === "off") previous = state;
      if (!Number.isFinite(time) || time <= from || time > to) continue;
      if (!source.event && (!changed || state !== "on")) continue;
      const type = source.event ? eventType(source, attrs.event_type) : source.type;
      if (!type) continue;
      const plate = typeof attrs.license_plate === "string" && attrs.license_plate.trim();
      const types = plate && type !== "license_plate" ? [type, "license_plate"] : [type];
      rows.push({ id: source.id, type, types, t: new Date(time), s: "on", event: source.event,
        eventId: attrs.event_id, plate: plate || "",
        detail: type === "sound" ? soundSubtype(attrs.event_type) || source.detail || (attrs.event_type && !["detected", "sound", "detection", "triggered"].includes(attrs.event_type) ? normalized(attrs.event_type) : "") : "" });
    }
  }
  // The recorder can expose the same detection as both a binary sensor and an event entity.
  // Prefer the event's richer metadata when both sources fired together.
  const events = rows.filter(row => row.event);
  const unique = new Map();
  for (const row of events) {
    const key = row.eventId ? row.type + ":" + row.detail + ":" + row.eventId : row.id + ":" + row.t.getTime() + ":" + row.type + ":" + row.detail;
    const existing = unique.get(key);
    if (!existing || (!existing.plate && row.plate) || (!existing.detail && row.detail)) unique.set(key, row);
  }
  const matched = new Map();
  const binary = rows.filter(row => {
    if (row.event) return false;
    const candidates = matched.get(row.id) || new Set();
    const event = [...unique.values()].filter(event => !candidates.has(event) && event.types.includes(row.type) && (row.type !== "sound" || !row.detail || !event.detail || row.detail === event.detail) && Math.abs(event.t - row.t) <= 5000)
      .sort((a, b) => Math.abs(a.t - row.t) - Math.abs(b.t - row.t))[0];
    if (!event) return true;
    candidates.add(event);
    matched.set(row.id, candidates);
    return false;
  });
  return [...unique.values(), ...binary].sort((a, b) => b.t - a.t);
}

// The available filters describe recorded detections, rather than a device's advertised capabilities.
export function cameraEventFilterCounts(rows = []) {
  const counts = new Map();
  for (const row of rows) {
    for (const type of row.types) counts.set(type, (counts.get(type) || 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export async function fetchCameraEvents(hass, sources) {
  const to = Date.now(), from = to - 86400000;
  try {
    const history = await hass.callWS({ type: "history/history_during_period",
      start_time: new Date(from).toISOString(), end_time: new Date(to).toISOString(),
      entity_ids: sources.map(source => source.id), minimal_response: false,
      no_attributes: false, significant_changes_only: false });
    return cameraEventRows(history || {}, sources, from, to);
  } catch (error) {
    console.warn("[hacasa-nova] camera history failed", error);
    return null;
  }
}
