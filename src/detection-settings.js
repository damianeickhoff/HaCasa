import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { DETECTION_TYPES, detectionMappingEntries } from "./detections.js";
import { field, check } from "./settings.js";

export const detectionName = type => ({ motion: t("Beweging"), presence: t("Aanwezigheid"), person: t("Personen"), vehicle: t("Voertuigen"), animal: t("Dieren") })[type] || t("Beweging");
export const detectionIcon = type => ({ motion: "mdi:motion-sensor", presence: "mdi:home-account", person: "mdi:account", vehicle: "mdi:car", animal: "mdi:paw" })[type] || "mdi:motion-sensor";
export const detectionText = room => t("{types} in {room}", { types: room.bannerDetections.filter(group => group.active).map(group => detectionName(group.type)).join(", "), room: room.name });

export function detectionTypeFields(value, inherited, update, room = false) {
  const selected = value ?? inherited;
  const enabled = Array.isArray(selected);
  const controls = html`
    ${field(t("Afzonderlijke detectietypes"), check(enabled, on => update(on ? [...DETECTION_TYPES] : false)), t("uit = de gewone bewegingsmelding"))}
    ${enabled ? html`<div class="hint">${t("Kies de detectietypes voor de balk en de bewegingsstatus. Een lege selectie verbergt alle types.")}</div>
      <div class="chips">${DETECTION_TYPES.map(type => html`<button aria-pressed=${String(selected.includes(type))} class=${selected.includes(type) ? "on" : ""} @click=${() => update(selected.includes(type) ? selected.filter(item => item !== type) : [...selected, type])}>${detectionName(type)}</button>`)}</div>` : nothing}
    ${room && value !== undefined ? html`<button class="addline" @click=${() => update(undefined)}>${t("Standaard detectietypes herstellen")}</button>` : nothing}`;
  return room ? html`<div class="form">${controls}</div>` : controls;
}

export function detectionSensorFields(panel, config, update) {
  const { mapped, unclassified } = detectionMappingEntries(panel.rooms, config);
  const setType = (id, type) => update({ ...(config.home?.detectionKinds || {}), [id]: type || undefined });
  const label = entry => entry.state?.attributes?.friendly_name || entry.id;
  return html`<details class="detection-mapping">
    <summary class="f"><span>${t("Detectietypes per sensor")} <small>${t("{n} sensoren", { n: mapped.length })}</small></span><ha-icon icon="mdi:chevron-down"></ha-icon></summary>
    <div class="detection-map-rows">
      ${mapped.length ? mapped.map(entry => field(label(entry), html`<select aria-label=${label(entry)} title=${entry.id} @change=${event => setType(entry.id, event.target.value)}>
        <option value="" ?selected=${!entry.override}>${t("Automatisch")}</option>
        ${DETECTION_TYPES.map(type => html`<option value=${type} ?selected=${entry.override === type}>${detectionName(type)}</option>`)}
      </select>`, entry.room.name + " · " + (entry.type ? detectionName(entry.type) : t("Handmatig")))) : html`<div class="hint">${t("Geen bewegingssensoren in de kamers")}</div>`}
      ${unclassified.length ? html`<details class="detection-manual">
        <summary class="f"><span>${t("Bewegingssensor handmatig toevoegen")}</span><ha-icon icon="mdi:chevron-down"></ha-icon></summary>
        ${field(t("Toevoegen als beweging"), html`<select @change=${event => { if (event.target.value) setType(event.target.value, "motion"); event.target.value = ""; }}>
          <option value="">${t("Kies een sensor")}</option>
          ${unclassified.map(entry => html`<option value=${entry.id}>${entry.room.name} · ${label(entry)}</option>`)}
        </select>`, t("kies alleen een sensor die beweging of aanwezigheid detecteert"))}
      </details>` : nothing}
    </div>
  </details>`;
}
