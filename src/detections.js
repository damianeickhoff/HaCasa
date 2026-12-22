export const DETECTION_TYPES = ["motion", "presence", "person", "vehicle", "animal"];
const MOTION = ["motion", "occupancy", "presence"];
const PROTECT = { person_detected: "person", vehicle_detected: "vehicle", animal_detected: "animal", object_detected: "motion", motion: "motion" };
const WORDS = {
  person: ["person", "persons", "people", "human", "humans", "persoon", "personen"],
  vehicle: ["vehicle", "vehicles", "car", "cars", "truck", "trucks", "voertuig", "voertuigen", "auto", "autos"],
  animal: ["animal", "animals", "pet", "pets", "dog", "dogs", "cat", "cats", "dier", "dieren", "hond", "kat"],
};

export function detectionCandidate(entry) {
  return !!entry?.id?.startsWith("binary_sensor.") && !entry.reg?.entity_category && !entry.reg?.disabled && !entry.reg?.hidden;
}

export function detectionType(entry, config = {}) {
  if (!detectionCandidate(entry)) return null;
  const override = config.home?.detectionKinds?.[entry.id];
  if (DETECTION_TYPES.includes(override)) return override;
  const reg = entry.reg || {}, attrs = entry.state?.attributes || {}, kind = config.cards?.[entry.id]?.kind;
  if (kind && kind !== "motion") return null;
  // Known camera metadata is authoritative, even if the entity has been renamed.
  if (reg.platform === "unifiprotect" && reg.translation_key) {
    return Object.hasOwn(PROTECT, reg.translation_key) ? PROTECT[reg.translation_key] : null;
  }
  // Names only refine a sensor which is already classified as a motion/presence sensor.
  if (!MOTION.includes(attrs.device_class) && kind !== "motion") return null;
  if (reg.platform !== "unifiprotect") {
    const metadata = [attrs.object_type, attrs.detection_type, reg.translation_key, entry.id.split(".")[1] + " " + (attrs.friendly_name || "")];
    for (const value of metadata) {
      if (typeof value !== "string") continue;
      const tokens = value.toLowerCase().split(/[^a-z]+/);
      const matches = Object.entries(WORDS).filter(([, words]) => words.some(word => tokens.includes(word)));
      if (matches.length === 1) return matches[0][0];
    }
  }
  return ["occupancy", "presence"].includes(attrs.device_class) && kind !== "motion" ? "presence" : "motion";
}

// Only recognised motion types and explicit assignments belong in the mapping list.
export function detectionMappingEntries(rooms, config = {}) {
  const automatic = { ...config, home: { ...config.home, detectionKinds: {} } };
  const entries = new Map();
  for (const room of rooms) {
    for (const entry of room.ents.all) {
      if (!detectionCandidate(entry) || entries.has(entry.id)) continue;
      const type = detectionType(entry, automatic);
      const override = config.home?.detectionKinds?.[entry.id];
      entries.set(entry.id, { ...entry, room, type, override: DETECTION_TYPES.includes(override) ? override : undefined });
    }
  }
  const sensors = [...entries.values()];
  return { mapped: sensors.filter(entry => entry.type || entry.override), unclassified: sensors.filter(entry => !entry.type && !entry.override) };
}

// Undefined inherits the global preference. False explicitly restores legacy motion presentation.
// An array (including an empty one) opts into separate types.
export function selectedDetectionTypes(config, room) {
  const selected = config.pages?.[room]?.detectionTypes ?? config.home?.detectionTypes;
  return Array.isArray(selected) ? selected : null;
}

export function roomDetections(entries, config = {}, room, ticker = false) {
  const allowed = selectedDetectionTypes(config, room);
  if (!allowed) return null;
  const sensors = config.home?.bannerSensors;
  const skipped = ticker ? config.pages?.[room]?.tickerSkip || [] : [];
  const groups = new Map();
  for (const entry of entries) {
    const type = detectionType(entry, config), state = entry.state;
    const inBanner = !Array.isArray(sensors) || sensors.includes(entry.id);
    if (!allowed.includes(type) || (!ticker && !inBanner) || skipped.includes(entry.id) || !["on", "off"].includes(state?.state)) continue;
    const group = groups.get(type) || { type, active: false, since: null };
    // Banner exclusions must not remove last-motion history from the notification line.
    group.active ||= inBanner && state.state === "on";
    const since = Date.parse(state.last_changed);
    if (Number.isFinite(since) && (!group.since || since > Date.parse(group.since))) group.since = state.last_changed;
    groups.set(type, group);
  }
  return DETECTION_TYPES.filter(type => groups.has(type)).map(type => groups.get(type));
}
