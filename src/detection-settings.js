import { html } from "lit";
import { t } from "./i18n.js";
import { DETECTION_TYPES, detectionType } from "./detections.js";
import { field } from "./settings.js";

export const detectionName = type => ({ motion: t("Beweging"), presence: t("Aanwezigheid"), person: t("Personen"), vehicle: t("Voertuigen"), animal: t("Dieren") })[type] || t("Beweging");
export const detectionIcon = type => ({ motion: "mdi:motion-sensor", presence: "mdi:home-account", person: "mdi:account", vehicle: "mdi:car", animal: "mdi:paw" })[type] || "mdi:motion-sensor";
export const detectionText = room => t("{types} in {room}", { types: room.detections.filter(group => group.active).map(group => detectionName(group.type)).join(", "), room: room.name });

export function detectionTypeFields(value, inherited, update) {
  const selected = Array.isArray(value) ? value : Array.isArray(inherited) ? inherited : DETECTION_TYPES;
  return html`<div class="detection-types">
    <div class="hint">${t("Kies de detectietypes voor de balk en de bewegingsstatus. Een lege selectie verbergt alle types.")}</div>
    <div class="chips">${DETECTION_TYPES.map(type => html`<button aria-pressed=${selected.includes(type)} class=${selected.includes(type) ? "on" : ""} @click=${() => update(selected.includes(type) ? selected.filter(item => item !== type) : [...selected, type])}>${detectionName(type)}</button>`)}</div>
    <button @click=${() => update(undefined)}>${t("Standaard detectietypes herstellen")}</button>
  </div>`;
}

export function detectionSensorFields(panel, home, update) {
  const sensors = panel.rooms.flatMap(room => room.ents.all.filter(entry => entry.id.startsWith("binary_sensor.") && !entry.reg?.entity_category && (entry.reg?.platform !== "unifiprotect" || detectionType(entry, panel.config)) && !["door", "window", "garage_door", "opening", "garage"].includes(entry.state?.attributes?.device_class) && (!panel.config.cards?.[entry.id]?.kind || panel.config.cards[entry.id].kind === "motion")).map(entry => ({ ...entry, room })));
  return html`<div class="hint">${t("Automatische herkenning gebruikt sensormetadata en losse woorden in de sensornaam. Corrigeer het type hieronder als jouw camera andere namen gebruikt.")}</div>
    ${sensors.map(entry => field(entry.state?.attributes?.friendly_name || entry.id, html`<select aria-label=${entry.id} @change=${event => update({ ...(home?.detectionKinds || {}), [entry.id]: event.target.value || undefined })}>
      <option value="" ?selected=${!home?.detectionKinds?.[entry.id]}>${t("Automatisch")} · ${detectionType(entry, { ...panel.config, home: { ...panel.config.home, detectionKinds: {} } }) ? detectionName(detectionType(entry, { ...panel.config, home: { ...panel.config.home, detectionKinds: {} } })) : t("Geen detectietype")}</option>
      ${DETECTION_TYPES.map(type => html`<option value=${type} ?selected=${home?.detectionKinds?.[entry.id] === type}>${detectionName(type)}</option>`)}
    </select>`, entry.room.name + " · " + entry.id))}`;
}
