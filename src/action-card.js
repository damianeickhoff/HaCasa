import { domain } from "./util.js";

export const ACTION_CARD_PREFIX = "actions:";
export const ACTION_CARD_ICON = "mdi:gesture-tap-button";

const defaultServices = {
  automation: "trigger", script: "turn_on", scene: "turn_on",
  button: "press", input_button: "press", light: "toggle",
  switch: "toggle", input_boolean: "toggle", fan: "toggle",
  media_player: "turn_on",
};

export function defaultActionService(entity) {
  const d = domain(entity || "");
  return Object.hasOwn(defaultServices, d) ? `${d}.${defaultServices[d]}` : "";
}

export function actionCall(button) {
  try {
    const label = button?.label?.trim();
    const entity = button?.entity?.trim();
    const service = button?.service?.trim() || defaultActionService(entity);
    if (!label || !/^\w+\.\w+$/.test(service) || (entity && !/^\w+\.\w+$/.test(entity))) return null;
    const data = button.data?.trim() ? JSON.parse(button.data) : {};
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;
    const [domain, action] = service.split(".");
    if (entity) data.entity_id = entity;
    if (service === "media_player.select_source" && button.source?.trim()) data.source = button.source.trim();
    if (service === "media_player.select_source" && !data.source) return null;
    return { label, domain, action, data };
  } catch {
    return null;
  }
}
