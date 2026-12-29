// Waste pickups: the dates behind the waste card. The sensors are the chosen ones (home.waste: [{ entity, label }]), or
// without a choice the ones found here: sensors from a waste integration, or named like one, that hold a pickup date.
// Without such a sensor a waste calendar gives its next pickup. Helpers like "today", "tomorrow" and "first upcoming" repeat
// what the sensor per type already says, so they are left out.
import { domain, num, daysUntil } from "./util.js";
import { isWasteCalendar, WASTE_PLATFORMS } from "./extras2.js";

const NAMED = /abfall|afval|waste|m(ü|ue)ll|garbage|recycl|refuse|poubelle|ordures|odpady|śmieci|residuos|basura|垃圾|\b(gft|pmd|pbd|restafval|oud ?papier|biomüll|gelber sack)\b/i;
const HELPER = /(^|[_\s])(today|tomorrow|day[_\s]after[_\s]tomorrow|vandaag|morgen|overmorgen|heute|first[_\s]upcoming|upcoming|next|volgende|eerst\w*|last[_\s]update)($|[_\s])/i;
const iso = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); };

/** pickup date of a waste sensor as YYYY-MM-DD. Afvalwijzer reports state "Tomorrow, 08-10-2026" with Sort_date 20261008;
    others give an ISO date in the state or a date attribute, or (Waste Collection Schedule) the days to go */
export function wasteDate(s) {
  const a = s.attributes || {}, sd = String(a.Sort_date ?? "");
  if (/^\d{8}$/.test(sd)) return iso(+sd.slice(0, 4), +sd.slice(4, 6), +sd.slice(6, 8));
  for (const v of [a.Sorted_date, a.date, a.next_date, s.state]) {
    if (!v) continue;
    const m = String(v).match(/(\d{1,2})[-./](\d{1,2})[-./](\d{4})/); if (m) return iso(+m[3], +m[2], +m[1]);
    if (/\d{4}/.test(String(v)) && !isNaN(new Date(v))) return String(v).slice(0, 10);   // a bare "3" or "12" is a number of days, not a date
  }
  const days = num(a.daysTo ?? a.days_to);
  return days != null && days >= 0 ? addDays(days) : null;
}
/** a date a pickup can have: from yesterday up to a year ahead */
const soon = d => { const n = d ? daysUntil(d) : null; return n != null && n >= -1 && n <= 370; };
/** Waste Collection Schedule without a sensor per type: one sensor with "2026-12-17": "Bio, Paper" per date in its attributes */
const listed = s => Object.entries(s.attributes || {}).filter(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === "string" && soon(k));

/* which entities can hold waste dates only changes with the registry, so the names are not matched again on every state change */
let memo = { ents: null, n: -1, ids: [] };
function candidates(hass) {
  const n = Object.keys(hass.states).length;
  if (memo.ents !== hass.entities || memo.n !== n) memo = { ents: hass.entities, n, ids: Object.keys(hass.states).filter(id => {
    const d = domain(id), reg = hass.entities?.[id]; if (reg?.hidden || reg?.disabled || reg?.entity_category) return false;
    if (d === "calendar") return isWasteCalendar(hass, id);
    return d === "sensor" && (WASTE_PLATFORMS.has(reg?.platform) || NAMED.test(`${id.replace(/_/g, " ")} ${hass.states[id].attributes?.friendly_name || ""}`)); }) };
  return memo.ids;
}

/** "Afvalbeheer Avri GFT", "Afvalbeheer Avri PMD" → "GFT", "PMD": the words every name starts with say nothing about the type */
export function shortLabels(names) {
  const w = names.map(n => String(n).trim().split(/\s+/)); let k = 0;
  if (w.length > 1) while (w.every(x => x.length > k + 1 && x[k].toLowerCase() === w[0][k].toLowerCase())) k++;
  return w.map(x => x.slice(k).join(" ")).map(x => x.charAt(0).toUpperCase() + x.slice(1));
}

/** the waste sensors found by themselves: [{ entity, label }], nearest pickup first */
export function findWaste(hass) {
  const ids = candidates(hass), out = [];
  for (const id of ids) {
    const s = hass.states[id]; if (!s || domain(id) !== "sensor" || s.state === "unavailable") continue;
    if (listed(s).length) { out.push({ entity: id, name: s.attributes.friendly_name || id, at: listed(s).map(x => x[0]).sort()[0], many: true }); continue; }
    if (HELPER.test(id.split(".")[1]) || "Upcoming_day" in (s.attributes || {})) continue;
    const at = wasteDate(s); if (soon(at)) out.push({ entity: id, name: s.attributes.friendly_name || id, at });
  }
  const single = out.filter(x => !x.many), labels = shortLabels(single.map(x => x.name));
  // a sensor per type says more than one that lists them all
  return (single.length ? single.map((x, i) => ({ entity: x.entity, label: labels[i], at: x.at })) : out).sort((a, b) => a.at.localeCompare(b.at)).map(({ entity, label }) => ({ entity, label }));
}
/** are the sensors the found ones (true) or chosen by hand? */
export const wasteAuto = home => !(home?.waste || []).some(w => w.entity);

// A combined schedule is split into labels at runtime. A single helper cannot represent those separate streams.
const combinedSchedule = (dates, label) => dates.length > 1 || (dates.length > 0 && !label);
export const supportsWasteHelper = (hass, row) => !!row.entity
  && !combinedSchedule(listed(hass.states[row.entity] || {}), row.label);

/** the pickups for the card, soonest first: [{ label, state, date, days, entity }]. None of the chosen sensors left (another integration since): the found ones */
export function wasteList(hass, home) {
  const auto = wasteAuto(home) || !home.waste.some(w => hass.states[w.entity]), pick = auto ? findWaste(hass) : home.waste, out = [];
  for (const w of pick) {
    const s = hass.states[w.entity]; if (!s) continue;
    const statusHelper = w.statusHelper?.startsWith("input_text.")
      && pick.filter(x => x.statusHelper === w.statusHelper).length === 1 ? w.statusHelper : null;
    const many = listed(s);
    if (combinedSchedule(many, w.label)) {   // one sensor with every type: its next date per type
      const seen = new Set(), seenPickup = new Set();
      for (const [date, types] of many.sort((a, b) => a[0].localeCompare(b[0]))) {
        const days = daysUntil(date);
        if (days < 0) continue;
        for (const label of types.split(/\s*,\s*/)) {
          const stream = JSON.stringify([w.entity, label]), pickup = JSON.stringify([stream, date]);
          if (!label || seenPickup.has(pickup) || (days > 1 && seen.has(stream))) continue;
          seenPickup.add(pickup);
          seen.add(stream);
          out.push({ label, state: s.state, date, days, entity: w.entity, stream });
        }
      }
      continue;
    }
    const date = wasteDate(s), days = date ? daysUntil(date) : (num(s.attributes?.Days_until) ?? null);
    out.push({ label: w.label || s.attributes.friendly_name, state: s.state, date, days, entity: w.entity, stream: w.entity, color: w.color, statusHelper });
  }
  // only a calendar: Home Assistant keeps its next event in the attributes
  if (!out.length && auto) for (const id of candidates(hass)) {
    const s = hass.states[id], date = domain(id) === "calendar" ? String(s?.attributes?.start_time || "").slice(0, 10) : "";
    if (date && soon(date) && s.attributes.message) out.push({ label: s.attributes.message, state: date, date, days: daysUntil(date), entity: id, stream: JSON.stringify([id, s.attributes.message]) });
  }
  return out.sort((a, b) => (a.days ?? 99) - (b.days ?? 99));
}

/** A helper reassignment only changes the waste card's source for confirmations. */
export function wasteHelpersOnly(before, after) {
  const sameExcept = (a, b, skip) => {
    if (!a || !b) return false;
    const keys = Object.keys(a).filter(k => k !== skip);
    return keys.length === Object.keys(b).filter(k => k !== skip).length
      && keys.every(k => Object.prototype.hasOwnProperty.call(b, k) && a[k] === b[k]);
  };
  if (!sameExcept(before, after, "home") || !sameExcept(before.home, after.home, "waste")) return false;
  const old = before.home?.waste, rows = after.home?.waste;
  return Array.isArray(old) && Array.isArray(rows) && old !== rows && old.length === rows.length
    && rows.every((row, i) => row === old[i] || sameExcept(old[i], row, "statusHelper"));
}
