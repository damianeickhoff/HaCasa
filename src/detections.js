export const DETECTION_TYPES = ["motion", "presence", "person", "vehicle", "animal"];
const WORDS = {
  person: ["person", "persons", "people", "human", "humans", "persoon", "personen", "mens", "mensen"],
  vehicle: ["vehicle", "vehicles", "car", "cars", "truck", "trucks", "bicycle", "bike", "motorcycle", "voertuig", "voertuigen", "auto", "autos"],
  animal: ["animal", "animals", "pet", "pets", "dog", "dogs", "cat", "cats", "bird", "birds", "deer", "fox", "horse", "dier", "dieren", "hond", "kat"],
};

export function detectionType(entry, config = {}) {
  if (!entry?.id?.startsWith("binary_sensor.")) return null;
  const registry = entry.reg || {};
  if (registry.entity_category || registry.disabled || registry.hidden) return null;
  const kind = config.cards?.[entry.id]?.kind;
  if (kind && kind !== "motion") return null;
  const protect = { person_detected: "person", vehicle_detected: "vehicle", animal_detected: "animal", object_detected: "motion", motion: "motion" };
  if (registry.platform === "unifiprotect" && registry.translation_key && !Object.hasOwn(protect, registry.translation_key)) return null;
  const override = config.home?.detectionKinds?.[entry.id];
  if (DETECTION_TYPES.includes(override)) return override;
  const attributes = entry.state?.attributes || {};
  if (registry.platform === "unifiprotect") return protect[registry.translation_key] || (attributes.device_class === "motion" ? "motion" : null);
  const metadata = [attributes.object_type, attributes.detection_type, registry.translation_key];
  for (const value of [...metadata, entry.id.split(".")[1] + " " + (attributes.friendly_name || "")]) {
    if (typeof value !== "string") continue;
    const tokens = value.toLowerCase().split(/[^a-z]+/);
    const matches = Object.entries(WORDS).filter(([, words]) => words.some(word => tokens.includes(word))).map(([type]) => type);
    if (matches.length === 1) return matches[0];
  }
  if (["occupancy", "presence"].includes(attributes.device_class)) return "presence";
  return kind === "motion" || attributes.device_class === "motion" ? "motion" : null;
}

export function roomDetections(entries, config = {}, room, ticker = false) {
  const selected = config.pages?.[room]?.detectionTypes ?? config.home?.detectionTypes;
  const allowed = Array.isArray(selected) ? selected : DETECTION_TYPES;
  const sensors = config.home?.bannerSensors;
  const skipped = ticker ? config.pages?.[room]?.tickerSkip || [] : [];
  const groups = new Map();
  for (const entry of entries) {
    const type = detectionType(entry, config), state = entry.state;
    if (!allowed.includes(type) || (Array.isArray(sensors) && !sensors.includes(entry.id)) || skipped.includes(entry.id) || !["on", "off"].includes(state?.state)) continue;
    const group = groups.get(type) || { type, active: false, since: null, ids: [] };
    group.active ||= state.state === "on";
    group.ids.push(entry.id);
    const since = Date.parse(state.last_changed);
    if (Number.isFinite(since) && (!group.since || since > Date.parse(group.since))) group.since = state.last_changed;
    groups.set(type, group);
  }
  return DETECTION_TYPES.filter(type => groups.has(type)).map(type => groups.get(type));
}
