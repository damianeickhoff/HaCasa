export function attentionNumber(value, maximum = Infinity) {
  if ((typeof value !== "number" && typeof value !== "string") || String(value).trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= maximum ? parsed : null;
}

export function attentionRule(home, entity) {
  const rules = home?.attention;
  const rule = rules && Object.hasOwn(rules, entity) ? rules[entity] : null;
  return rule && typeof rule === "object" && !Array.isArray(rule) ? rule : {};
}

export function batteryNeedsAttention(state, home, entity) {
  const rule = attentionRule(home, entity);
  const value = attentionNumber(state, 100);
  const threshold = attentionNumber(rule.batteryBelow, 100) ?? attentionNumber(home?.lowBattery, 100) ?? 20;
  return rule.excluded !== true && value !== null && value <= threshold;
}

export function attentionVisible(item, home, now = Date.now()) {
  if (item.kind === "notification") return true;
  const rule = attentionRule(home, item.id);
  if (rule.excluded === true) return false;
  if (item.kind !== "unavailable" && item.kind !== "automation") return true;
  const minutes = attentionNumber(rule.unavailableMinutes) ?? 0;
  if (!minutes) return true;
  const since = typeof item.since === "string" && item.since.trim() ? Date.parse(item.since) : NaN;
  return !Number.isFinite(since) || now - since >= minutes * 60000;
}

export const attentionTimed = home => Object.values(home?.attention || {}).some(rule => rule?.excluded !== true && (attentionNumber(rule?.unavailableMinutes) ?? 0) > 0);

export function attentionKind(state, registry = {}) {
  const entity = state?.entity_id || registry.entity_id || "";
  if (entity.startsWith("sensor.") && state?.attributes?.device_class === "battery") return "battery";
  const domain = entity.split(".")[0];
  if (domain === "automation" || (domain && !["sensor", "binary_sensor", "update"].includes(domain) && !registry.entity_category)) return "unavailable";
  return "other";
}
