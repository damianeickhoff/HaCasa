import { kleenexSources } from "./kleenex-pollen.js";

const GROUPS = ["trees", "grass", "weeds"];
const GROUP_NAMES = {
  nl: { trees: "Bomen", grass: "Grassen", weeds: "Kruiden" },
  en: { trees: "Trees", grass: "Grasses", weeds: "Weeds" },
};
const number = value => value == null || value === "" || typeof value === "boolean" || ![1, 2, 3].includes(Number(value)) ? null : Number(value);

export function pollenSources(states, entities = {}, preferred) {
  return kleenexSources(states, entities, preferred);
}

export function pollenLabel(state, language = "en") {
  const attributes = state.attributes || {};
  const labels = GROUP_NAMES[language.split(/[-_]/)[0]] || GROUP_NAMES.en;
  if (attributes.pollen_kind === "total") return labels[attributes.pollen_group] || "";
  const species = String(attributes.pollen_species || "").trim();
  return species.charAt(0).toUpperCase() + species.slice(1);
}

export function pollenCards(states, language = "en") {
  const labels = GROUP_NAMES[language.split(/[-_]/)[0]] || GROUP_NAMES.en;
  const totals = new Map(), details = [];
  for (const state of states) {
    const attributes = state?.attributes || {}, group = attributes.pollen_group;
    if (attributes.pollen_provider !== "kleenex_pollenradar" || !GROUPS.includes(group)) continue;
    const available = !["unknown", "unavailable"].includes(state.state);
    const row = { name: pollenLabel(state, language), group, today: available ? number(state.state) : null, tomorrow: available || attributes.pollen_forecast_available === true ? number(attributes.state_tomorrow) : null, details: [] };
    if (attributes.pollen_kind === "total") totals.set(group, row);
    else if (attributes.pollen_kind === "detail" && row.name && (row.today >= 2 || row.tomorrow >= 2)) details.push(row);
  }
  details.sort((left, right) => Math.max(right.today ?? 0, right.tomorrow ?? 0) - Math.max(left.today ?? 0, left.tomorrow ?? 0) || left.name.localeCompare(right.name, language));
  for (const row of details) {
    if (!totals.has(row.group)) totals.set(row.group, { name: labels[row.group], group: row.group, today: null, tomorrow: null, details: [] });
    totals.get(row.group).details.push(row);
  }
  return GROUPS.filter(group => totals.has(group)).map(group => totals.get(group));
}
