import { labelWasteEntities } from "./waste-label.js";

export const CAN_STORE_WASTE = 64;

// Use the source ID so a renamed waste label or a different dashboard language can reuse the same helper.
const helperName = entity => "HaCasa afval " + entity.slice("sensor.".length);

export async function provisionWasteHelpers(hass, rows, reserved = [], onProgress = () => {}) {
  const available = await hass.callWS({ type: "input_text/list" });
  const selected = new Set(reserved);
  const helpers = new Map(), failed = [];
  for (const [index, w] of rows.entries()) {
    if (w.statusHelper) continue;
    onProgress(w, index);
    try {
      const name = helperName(w.entity);
      const existing = available.find(item => item.name === name && item.max >= CAN_STORE_WASTE
        && !item.min && !item.pattern && item.mode !== "password");
      const item = existing || await hass.callWS({ type: "input_text/create", name, icon: "mdi:trash-can-outline",
        min: 0, max: 255, mode: "text" });
      helpers.set(w.entity, item.id);
    } catch (error) {
      console.warn("[hacasa-nova] waste status helper", w.entity, error);
      failed.push(w.entity);
    }
  }

  if (!helpers.size) return { links: new Map(), failed };
  onProgress(null);
  const registry = await hass.callWS({ type: "config/entity_registry/list" });
  const byId = new Map(registry.filter(e => e.platform === "input_text" && e.entity_id.startsWith("input_text.")
    && !e.disabled_by).map(e => [e.unique_id, e]));
  const links = new Map(), labeled = [];
  for (const [source, id] of helpers) {
    const entry = byId.get(id), entity = entry?.entity_id;
    if (!entity || selected.has(entity)) {
      failed.push(source);
      continue;
    }
    selected.add(entity);
    links.set(source, entity);
    labeled.push(entry);
  }
  await labelWasteEntities(hass, labeled);
  return { links, failed };
}
