import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { field, select, text } from "./settings.js";
import { sensorThreshold } from "./sensor-threshold.js";
import { airQualityRule } from "./air-quality.js";

export function headerSensorFields(p, sensors = [], update) {
  const patch = (index, changes) => update(sensors.map((sensor, position) => position === index ? { ...sensor, ...changes } : sensor));
  return html`<div class="header-sensor-settings">
    <div class="sh">${t("Extra kopwaarden")}</div>
    <div class="header-sensor-help">${t("Sensorwaarden naast temperatuur en luchtvochtigheid. Luchtkwaliteit wordt automatisch beoordeeld zoals op de luchtkwaliteitskaart.")}</div>
    ${sensors.map((sensor, index) => { const automatic = !!airQualityRule(p.hass.states[sensor.entity]?.attributes.device_class);
      return html`<div class="header-sensor form">
      ${field(t("Entiteit"), select(p.hass, "sensor,input_number", sensor.entity, entity => patch(index, { entity, thresholdBelow: undefined, thresholdAbove: undefined }), { empty: t("kies") }))}
      ${field(t("Naam"), text(sensor.label, label => patch(index, { label: label || undefined })), t("leeg = de naam van de meting"))}
      ${automatic ? html`<div class="header-sensor-help">${t("Automatisch volgens de luchtkwaliteitskaart: alleen zichtbaar bij Matig of Slecht.")}</div>` : html`
      ${[ ["thresholdBelow", t("Ondergrens")], ["thresholdAbove", t("Bovengrens")] ].map(([key, label]) => field(label, html`<input type="number" step="any" aria-label=${label} .value=${String(sensor[key] ?? "")} @change=${event => patch(index, { [key]: event.target.value === "" ? undefined : Number(event.target.value) })}>`))}
      <div class="header-sensor-help">${t("toon onder de ondergrens OF boven de bovengrens, in de eenheid van de sensor")}</div>
      ${!sensorThreshold(sensor, p.hass.states).valid ? html`<div role="alert">${t("Gebruik geldige getallen en een ondergrens kleiner dan de bovengrens.")}</div>` : nothing}`}
      ${field(t("Tonen"), html`<input type="checkbox" .checked=${!sensor.hidden} @change=${event => patch(index, { hidden: !event.target.checked || undefined })}>`)}
      <div class="header-sensor-actions"><button class="header-sensor-remove" @click=${() => update(sensors.filter((_, position) => position !== index))}>${t("Verwijderen")}</button></div>
    </div>`; })}
    <button class="header-sensor-add" @click=${() => update([...sensors, { id: "h" + Date.now().toString(36), entity: "" }])}>${t("Kopwaarde toevoegen")}</button>
  </div>`;
}

export const headerSettingsStyles = `
  .header-sensor-settings{display:flex;flex-direction:column;gap:10px;min-width:0;margin:18px 0}
  .header-sensor-settings .sh{margin:0 2px;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:var(--fg-2)}
  .header-sensor-settings .header-sensor-help{margin:0 2px;font-size:12px;font-weight:500;line-height:1.5;color:var(--fg-3)}
  .header-sensor-settings .header-sensor{margin:0;min-width:0}
  .header-sensor-settings .header-sensor+.header-sensor{padding-top:14px;border-top:1px solid var(--line)}
  .header-sensor-settings .header-sensor-actions{display:flex;justify-content:flex-end;margin:10px 0 0}
  .header-sensor-settings .header-sensor-remove,.header-sensor-settings .header-sensor-add{appearance:none;min-height:40px;max-width:100%;padding:10px 14px;border:1px solid var(--line);border-radius:var(--r-sm);background:rgba(255,255,255,.08);color:var(--fg-2);font:inherit;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;line-height:1.4;cursor:pointer}
  .header-sensor-settings .header-sensor-add{width:100%;border-style:dashed;border-color:var(--line-on);background:none}
  .header-sensor-settings .header-sensor-remove:hover,.header-sensor-settings .header-sensor-add:hover{background:rgba(255,255,255,.14);color:var(--fg)}
  .header-sensor-settings button:focus-visible{outline:2px solid var(--fg);outline-offset:3px}
`;
