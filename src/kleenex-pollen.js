const GROUPS = ["trees", "grass", "weeds"];
const LEVELS = { low: 1, moderate: 2, high: 3, "very-high": 3 };
const available = state => state && !["unknown", "unavailable"].includes(state.state);
const groupOf = entry => entry?.platform === "kleenex_pollenradar" && GROUPS.find(group => [group, `${group}_level`].includes(entry.translation_key));
const level = value => typeof value === "string" && Object.hasOwn(LEVELS, value) ? LEVELS[value] : null;

export function kleenexSources(states, entities = {}, preferred) {
  if (preferred && entities[preferred] && !groupOf(entities[preferred])) return [];
  const entries = Object.values(entities).filter(entry => groupOf(entry) && states[entry.entity_id] && !entry.disabled_by);
  if (preferred && !entries.some(entry => entry.entity_id === preferred)) return [preferred];
  const device = preferred ? entities[preferred]?.device_id : entries.map(entry => entry.device_id || "").sort()[0];
  const candidates = entries.filter(entry => (entry.device_id || "") === (device || ""));
  return GROUPS.map(group => candidates.find(entry => entry.translation_key === group)
    || candidates.find(entry => entry.translation_key === `${group}_level`)).filter(Boolean).map(entry => entry.entity_id);
}

export function kleenexStates(selected, states, entities = {}, now = new Date(), timeZone) {
  const parts = new Intl.DateTimeFormat("en", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = type => parts.find(item => item.type === type).value;
  const today = `${part("year")}-${part("month")}-${part("day")}`;
  const tomorrow = new Date(Date.UTC(Number(part("year")), Number(part("month")) - 1, Number(part("day")) + 1)).toISOString().slice(0, 10);
  return selected.flatMap(state => {
    if (!state) return [];
    const entry = entities[state.entity_id], group = groupOf(entry);
    if (!group) return [];
    const attributes = state.attributes || {};
    const dateEntry = Object.values(entities).find(candidate => candidate.platform === "kleenex_pollenradar" && candidate.device_id === entry.device_id && candidate.translation_key === "date");
    const current = available(state) && (!dateEntry || states[dateEntry.entity_id]?.state === today);
    const forecasts = available(state) && Array.isArray(attributes.forecast) ? attributes.forecast : [];
    const forecast = forecasts.find(day => day?.date === tomorrow);
    const todayLevel = current ? level(entry.translation_key === group ? attributes.level : state.state) : null;
    const tomorrowLevel = level(forecast?.level);
    const make = (species, todayValue, tomorrowValue, kind) => ({
      entity_id: state.entity_id,
      state: todayValue == null ? "unknown" : String(todayValue),
      attributes: {
        pollen_provider: "kleenex_pollenradar", pollen_species: species,
        pollen_group: group, pollen_kind: kind, state_tomorrow: tomorrowValue,
        pollen_forecast_available: tomorrowValue != null,
      },
    });
    const currentDetails = current && Array.isArray(attributes.details) ? attributes.details : [];
    const futureDetails = Array.isArray(forecast?.details) ? forecast.details : [];
    const species = [...new Set([...currentDetails, ...futureDetails].filter(item => typeof item?.name === "string" && item.name.trim()).map(item => item.name))];
    return [make(group, todayLevel, tomorrowLevel, "total"), ...species.map(name => make(name,
      level(currentDetails.find(item => item?.name === name)?.level),
      level(futureDetails.find(item => item?.name === name)?.level), "detail"))];
  });
}
