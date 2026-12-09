import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { attentionKind, attentionNumber } from "./attention.js";
import { field } from "./settings.js";
import { options, entityIds } from "./lists.js";

export function attentionSettings(panel, home, update, setBattery) {
  const rules = home?.attention && typeof home.attention === "object" ? home.attention : {};
  const patch = (entity, value) => update({ ...rules, [entity]: { ...rules[entity], ...value } });
  const input = (value, label, maximum, change) => html`<input type="number" min="0" max=${maximum ?? nothing} step="any" aria-label=${label} .value=${String(value ?? "")} @change=${event => {
    const raw = event.target.value;
    if (event.target.validity.badInput || (raw !== "" && attentionNumber(raw, maximum) === null)) { event.target.setCustomValidity(t("Vul een geldig getal binnen de aangegeven grenzen in.")); event.target.reportValidity(); return; }
    event.target.setCustomValidity(""); change(raw === "" ? undefined : Number(raw));
  }} @input=${event => event.target.setCustomValidity("")}>`;
  return html`<div class="attention-settings">
    <div class="hint">${t("Deze regels gelden voor de aandachtkaart, aandachtpil en aandachtmeldingen. Andere kaarten blijven ongewijzigd.")}</div>
    ${field(t("Batterij-grens"), input(home?.lowBattery ?? 20, t("Batterij-grens"), 100, setBattery), t("Een batterij op of onder dit percentage vraagt aandacht."))}
    ${Object.entries(rules).map(([entity, rule]) => {
      const state = panel.hass.states[entity], registry = panel.hass.entities?.[entity];
      const kind = attentionKind(state, { ...registry, entity_id: entity });
      return html`<fieldset style="min-width:0;margin:12px 0;padding:12px;border:1px solid var(--line);border-radius:var(--r-sm)">
        <legend style="max-width:100%;overflow-wrap:anywhere">${state?.attributes?.friendly_name || entity}</legend>
        <div class="hint" style="overflow-wrap:anywhere">${entity}</div>
        ${field(t("Uitsluiten van aandacht"), html`<input type="checkbox" aria-label=${t("Uitsluiten van aandacht")} .checked=${rule?.excluded === true} @change=${event => patch(entity, { excluded: event.target.checked || undefined })}>`)}
        ${kind === "battery" ? field(t("Batterijgrens voor deze sensor (%)"), input(rule?.batteryBelow, t("Batterijgrens voor deze sensor (%)"), 100, batteryBelow => patch(entity, { batteryBelow })), t("Leeg = algemene batterijgrens. Een waarde gelijk aan de grens telt ook mee.")) : kind === "unavailable" ? field(t("Onbereikbaar na (minuten)"), input(rule?.unavailableMinutes, t("Onbereikbaar na (minuten)"), undefined, unavailableMinutes => patch(entity, { unavailableMinutes })), t("Leeg of 0 = direct melden. Geldt alleen voor bestaande onbereikbaarheidsmeldingen.")) : html`<div class="hint">${t("Voor dit type kun je bestaande aandachtmeldingen uitsluiten; er is geen numerieke drempel.")}</div>`}
        <button @click=${() => { const next = { ...rules }; delete next[entity]; update(Object.keys(next).length ? next : undefined); }}>${t("Herstel")}</button>
      </fieldset>`;
    })}
    ${field(t("Aandachtregel toevoegen"), html`<input type="text" list="hcn-att-entities" placeholder=${t("Kies een entiteit")} aria-label=${t("Aandachtregel toevoegen")} @change=${event => {
      const entity = event.target.value.trim(); event.target.value = "";
      if (panel.hass.states[entity] && !Object.hasOwn(rules, entity)) patch(entity, {});
    }}><datalist id="hcn-att-entities">${options(entityIds(panel.hass))}</datalist>`)}
  </div>`;
}
