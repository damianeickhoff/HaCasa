// Choosing the energy sensors (home.energy): in the energy card's own settings, also while adding it,
// and all of them under Settings → Connections → Energy.
import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { select, check, ofDomains } from "./settings.js";

const unit = (...l) => s => l.includes(s.attributes.unit_of_measurement);
const W = unit("W"), WK = unit("W", "kW"), KWH = unit("kWh"), PCT = unit("%"), M3 = unit("m³");

/** en: the choices so far, set(key, value), field(label, control, note); card: "energy" in the card's settings, or nothing on the settings page */
export function energyFields(p, en, set, field, card = "") {
  const hass = p.hass;
  const pick = (key, label, filter, note, empty = t("geen")) => field(label, !en[key] && !ofDomains(hass, "sensor").some(filter) ? html`<small>${t("Geen geschikte sensoren gevonden")}</small>` : select(hass, "sensor", en[key], v => set(key, v), { empty, filter }), note);
  const power = () => pick("power", t("Vermogen nu"), W, card ? t("de energiekaart verschijnt zodra Vermogen nu of Zonvermogen nu is gekozen") : "W", card ? t("kies sensor") : undefined);
  const sun = () => html`${pick("solar", t("Zonvermogen nu"), WK, t("samen met Vermogen nu: of je stroom koopt of over hebt, op de energiekaart en in de energie-popup"))}${pick("solarToday", t("Zon vandaag"), KWH, "kWh")}`;
  const use = () => html`${pick("today", t("Verbruik vandaag"), KWH, "kWh")}${pick("returned", t("Teruggeleverd"), KWH, "kWh")}
    ${field(t("Prijs per kWh"), html`<input type="number" step="0.01" min="0" .value=${String(en.price ?? "")} placeholder="0.30" @change=${e => set("price", e.target.value === "" ? undefined : +e.target.value)}>`, t("voor de kostenregel op stekkerkaarten"))}
    ${pick("gas", t("Gas"), M3, "m³")}`;
  const battery = () => html`${pick("battery", t("Thuisaccu"), PCT, "%")}${pick("batteryPower", t("Accuvermogen"), WK, t("positief = laden"))}
    ${!card || en.batteryPower ? field(t("Accu omgekeerd"), check(!!en.batteryInverted, v => set("batteryInverted", v || undefined)), t("als de sensor positief is bij ontladen")) : nothing}`;
  const meter = () => card && !en.power ? nothing : field(t("Vermogen-sensor meet"), html`<div class="seg">${[["grid", t("het net (slimme meter)")], ["house", t("het hele huis")]].map(([v, l]) => html`<button class=${(en.powerIs || "grid") === v ? "on" : ""} @click=${() => set("powerIs", v === "grid" ? undefined : v)}>${l}</button>`)}</div>`, card ? t("de sensor bij Vermogen nu") : t("de sensor Vermogen nu hierboven"));
  return card ? html`${power()}${meter()}${sun()}${battery()}${use()}` : html`${power()}${use()}${sun()}${battery()}${meter()}`;
}
